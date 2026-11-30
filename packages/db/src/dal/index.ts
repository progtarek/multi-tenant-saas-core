import { and, asc, count, desc, eq, gt, sql } from 'drizzle-orm';
import { db } from '../client';
import { invitation, member, organization, user } from '../schema/auth';
import { auditLog, orgCreationRequest, organizationSettings } from '../schema/app';
import { billingEvent, subscription } from '../schema/billing';

export interface TenantContext {
  organizationId: string;
  userId: string | null;
}

export interface AuditInput {
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
}

export type TwoFactorEnforcement = 'off' | 'optional' | 'required';

/**
 * Tenant-scoped data access. Every operation runs inside a transaction that sets
 * a transaction-local GUC (`app.current_org_id`) via `set_config(..., true)` — safe
 * with PgBouncer transaction-mode pooling. Postgres RLS policies key on that GUC, so
 * the DB itself rejects cross-tenant reads/writes (defense-in-depth behind the
 * app-layer `organization_id` filter). This module is the ONLY raw-db importer for
 * these tables.
 */
/**
 * The user's earliest organization membership — used to default a session's active
 * org at login (the `member` table is auth-owned and not RLS'd, so no GUC needed).
 */
export async function firstOrganizationIdForUser(userId: string): Promise<string | null> {
  const rows = await db
    .select({ organizationId: member.organizationId })
    .from(member)
    .where(eq(member.userId, userId))
    .orderBy(asc(member.createdAt))
    .limit(1);
  return rows[0]?.organizationId ?? null;
}

/** Seats in use = members + unexpired pending invitations (auth tables, no RLS). */
export async function seatsUsed(organizationId: string): Promise<number> {
  const [members] = await db
    .select({ n: count() })
    .from(member)
    .where(eq(member.organizationId, organizationId));
  const [pending] = await db
    .select({ n: count() })
    .from(invitation)
    .where(
      and(
        eq(invitation.organizationId, organizationId),
        eq(invitation.status, 'pending'),
        gt(invitation.expiresAt, new Date()),
      ),
    );
  return Number(members?.n ?? 0) + Number(pending?.n ?? 0);
}

/** Queue an org-creation request (invite-only-approval onboarding). Not org-scoped. */
export async function requestOrganization(userId: string, requestedName: string): Promise<void> {
  await db.insert(orgCreationRequest).values({ userId, requestedName });
}

export function tenant(ctx: TenantContext) {
  const orgId = ctx.organizationId;
  return {
    /** Append an audit entry (append-only; UPDATE/DELETE are denied by RLS). */
    async recordAudit(input: AuditInput) {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.current_org_id', ${orgId}, true)`);
        const [row] = await tx
          .insert(auditLog)
          .values({
            organizationId: orgId,
            actorUserId: ctx.userId,
            action: input.action,
            resourceType: input.resourceType,
            resourceId: input.resourceId,
            metadata: input.metadata ?? null,
          })
          .returning();
        return row;
      });
    },

    async listAudit(limit = 50) {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.current_org_id', ${orgId}, true)`);
        return tx
          .select()
          .from(auditLog)
          .where(eq(auditLog.organizationId, orgId))
          .orderBy(desc(auditLog.createdAt))
          .limit(limit);
      });
    },

    /** Org-scoped lookup by id — returns null for rows of other orgs (app + RLS). */
    async getAuditById(id: string) {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.current_org_id', ${orgId}, true)`);
        const rows = await tx
          .select()
          .from(auditLog)
          .where(and(eq(auditLog.id, id), eq(auditLog.organizationId, orgId)))
          .limit(1);
        return rows[0] ?? null;
      });
    },

    async getSettings() {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.current_org_id', ${orgId}, true)`);
        const rows = await tx
          .select()
          .from(organizationSettings)
          .where(eq(organizationSettings.organizationId, orgId))
          .limit(1);
        return rows[0] ?? null;
      });
    },

    async setTwoFactorEnforcement(value: TwoFactorEnforcement | null) {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.current_org_id', ${orgId}, true)`);
        await tx
          .insert(organizationSettings)
          .values({ organizationId: orgId, twoFactorEnforcement: value })
          .onConflictDoUpdate({
            target: organizationSettings.organizationId,
            set: { twoFactorEnforcement: value, updatedAt: new Date() },
          });
      });
    },

    /** Org subscription row (null = implicitly the free tier). */
    async getSubscription() {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.current_org_id', ${orgId}, true)`);
        const rows = await tx
          .select()
          .from(subscription)
          .where(eq(subscription.organizationId, orgId))
          .limit(1);
        return rows[0] ?? null;
      });
    },

    /** Upsert the org's plan tier. Called by billing webhooks / admin comps (Phase 11). */
    async setSubscriptionTier(input: {
      tier: string;
      status?: string;
      provider?: string | null;
      providerSubscriptionId?: string | null;
      currentPeriodEnd?: Date | null;
    }) {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.current_org_id', ${orgId}, true)`);
        await tx
          .insert(subscription)
          .values({
            organizationId: orgId,
            tier: input.tier,
            status: input.status ?? 'active',
            provider: input.provider ?? null,
            providerSubscriptionId: input.providerSubscriptionId ?? null,
            currentPeriodEnd: input.currentPeriodEnd ?? null,
          })
          .onConflictDoUpdate({
            target: subscription.organizationId,
            set: {
              tier: input.tier,
              status: input.status ?? 'active',
              provider: input.provider ?? null,
              providerSubscriptionId: input.providerSubscriptionId ?? null,
              currentPeriodEnd: input.currentPeriodEnd ?? null,
              updatedAt: new Date(),
            },
          });
      });
    },

    /**
     * Apply a billing webhook event idempotently. The event id is inserted into
     * `billing_event` with ON CONFLICT DO NOTHING inside the same transaction that
     * upserts the subscription — a re-delivered webhook inserts nothing and returns
     * `{ applied: false }` without touching the subscription. When `tier` is omitted
     * (e.g. payment failed / canceled) only the status is updated; the tier is kept.
     */
    async applyBillingEvent(input: {
      eventId: string;
      type: string;
      status: string;
      tier?: string;
      provider?: string;
      providerSubscriptionId?: string | null;
      currentPeriodEnd?: Date | null;
    }): Promise<{ applied: boolean }> {
      return db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.current_org_id', ${orgId}, true)`);
        const inserted = await tx
          .insert(billingEvent)
          .values({ id: input.eventId, organizationId: orgId, type: input.type })
          .onConflictDoNothing({ target: billingEvent.id })
          .returning({ id: billingEvent.id });
        if (inserted.length === 0) return { applied: false };

        const common = {
          status: input.status,
          provider: input.provider ?? null,
          providerSubscriptionId: input.providerSubscriptionId ?? null,
          currentPeriodEnd: input.currentPeriodEnd ?? null,
          updatedAt: new Date(),
        };
        if (input.tier) {
          await tx
            .insert(subscription)
            .values({ organizationId: orgId, tier: input.tier, ...common })
            .onConflictDoUpdate({
              target: subscription.organizationId,
              set: { tier: input.tier, ...common },
            });
        } else {
          // Status-only change: keep the existing tier and paid period (free if no row yet).
          await tx
            .insert(subscription)
            .values({ organizationId: orgId, tier: 'free', ...common })
            .onConflictDoUpdate({
              target: subscription.organizationId,
              set: { status: common.status, updatedAt: common.updatedAt },
            });
        }
        return { applied: true };
      });
    },

    /** Org name + owner contact, for billing receipts. Auth tables (no RLS) → plain join. */
    async getBillingContact() {
      const rows = await db
        .select({ orgName: organization.name, ownerEmail: user.email, ownerName: user.name })
        .from(organization)
        .leftJoin(
          member,
          and(eq(member.organizationId, organization.id), eq(member.role, 'owner')),
        )
        .leftJoin(user, eq(user.id, member.userId))
        .where(eq(organization.id, orgId))
        .limit(1);
      return rows[0] ?? null;
    },
  };
}

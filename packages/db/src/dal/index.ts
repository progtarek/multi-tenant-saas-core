import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from '../client';
import { auditLog, organizationSettings } from '../schema/app';
import { subscription } from '../schema/billing';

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
  };
}

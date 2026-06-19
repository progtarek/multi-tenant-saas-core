import { and, desc, eq } from 'drizzle-orm';
import { db } from '../client';
import { auditLog, organizationSettings } from '../schema/app';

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
 * Tenant-scoped data access. Every query is constrained to `ctx.organizationId`,
 * so a caller scoped to org X can never read or write org Y's rows — this is the
 * primary tenancy boundary. This module is the ONLY place that imports the raw db
 * client for these tables (enforce via review/lint; RLS backs it in Phase 6).
 */
export function tenant(ctx: TenantContext) {
  const orgId = ctx.organizationId;
  return {
    /** Append an audit entry (append-only). */
    async recordAudit(input: AuditInput) {
      const [row] = await db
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
    },

    async listAudit(limit = 50) {
      return db
        .select()
        .from(auditLog)
        .where(eq(auditLog.organizationId, orgId))
        .orderBy(desc(auditLog.createdAt))
        .limit(limit);
    },

    /** Org-scoped lookup by id — returns null for rows belonging to other orgs. */
    async getAuditById(id: string) {
      const rows = await db
        .select()
        .from(auditLog)
        .where(and(eq(auditLog.id, id), eq(auditLog.organizationId, orgId)))
        .limit(1);
      return rows[0] ?? null;
    },

    async getSettings() {
      const rows = await db
        .select()
        .from(organizationSettings)
        .where(eq(organizationSettings.organizationId, orgId))
        .limit(1);
      return rows[0] ?? null;
    },

    async setTwoFactorEnforcement(value: TwoFactorEnforcement | null) {
      await db
        .insert(organizationSettings)
        .values({ organizationId: orgId, twoFactorEnforcement: value })
        .onConflictDoUpdate({
          target: organizationSettings.organizationId,
          set: { twoFactorEnforcement: value, updatedAt: new Date() },
        });
    },
  };
}

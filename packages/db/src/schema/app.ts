import { sql } from 'drizzle-orm';
import { boolean, index, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { organization, user } from './auth';

/**
 * Append-only audit log (core cross-cutting concern). Org-scoped.
 * Written exclusively through the data-access layer (packages/db/dal).
 * Immutability + isolation are enforced by RLS (Phase 6).
 */
export const auditLog = pgTable(
  'audit_log',
  {
    id: text('id')
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    actorUserId: text('actor_user_id').references(() => user.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    resourceType: text('resource_type').notNull(),
    resourceId: text('resource_id'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('audit_log_org_created_idx').on(t.organizationId, t.createdAt)],
);

/** Per-organization settings (2FA enforcement override + suspension status). */
export const organizationSettings = pgTable('organization_settings', {
  organizationId: text('organization_id')
    .primaryKey()
    .references(() => organization.id, { onDelete: 'cascade' }),
  // null = use the deployment default (TWO_FACTOR_ENFORCEMENT)
  twoFactorEnforcement: text('two_factor_enforcement'),
  // suspended orgs block all member access (set by the super-admin app)
  suspended: boolean('suspended').notNull().default(false),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

/** Pending org-creation requests for the invite-only-with-approval onboarding mode. */
export const orgCreationRequest = pgTable('org_creation_request', {
  id: text('id')
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  requestedName: text('requested_name').notNull(),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

/**
 * Platform-level audit (super-admin actions: suspend/reactivate, impersonation,
 * approvals). NOT org-scoped and NOT RLS'd — the admin app reads/writes it as the
 * owner role. Append-only by convention.
 */
export const adminAuditLog = pgTable(
  'admin_audit_log',
  {
    id: text('id')
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    actorUserId: text('actor_user_id').references(() => user.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    targetType: text('target_type'),
    targetId: text('target_id'),
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [index('admin_audit_log_created_idx').on(t.createdAt)],
);

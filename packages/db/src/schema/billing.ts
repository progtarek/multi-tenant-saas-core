import { sql } from 'drizzle-orm';
import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { organization } from './auth';

/**
 * One subscription per organization (flat/tiered per-org model). Org-scoped + RLS'd.
 * `tier` is the seat-count source of truth (its member cap). `provider`/`providerSubscriptionId`
 * are filled once a real gateway (MyFatoorah, Phase 11) is wired.
 */
export const subscription = pgTable('subscription', {
  id: text('id')
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  organizationId: text('organization_id')
    .notNull()
    .unique()
    .references(() => organization.id, { onDelete: 'cascade' }),
  tier: text('tier').notNull().default('free'),
  status: text('status').notNull().default('active'), // active | canceled | past_due
  provider: text('provider'),
  providerSubscriptionId: text('provider_subscription_id'),
  currentPeriodEnd: timestamp('current_period_end'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

/**
 * Processed billing webhook events — the idempotency ledger. `id` is the provider's
 * own event/invoice key, so re-delivered webhooks collide on the primary key and are
 * skipped (insert-on-conflict-do-nothing inside the same tx that mutates the
 * subscription). Org-scoped + RLS'd.
 */
export const billingEvent = pgTable('billing_event', {
  id: text('id').primaryKey(),
  organizationId: text('organization_id')
    .notNull()
    .references(() => organization.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

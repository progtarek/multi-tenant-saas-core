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

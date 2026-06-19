CREATE TABLE "subscription" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"organization_id" text NOT NULL,
	"tier" text DEFAULT 'free' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"provider" text,
	"provider_subscription_id" text,
	"current_period_end" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "subscription_organization_id_unique" UNIQUE("organization_id")
);
--> statement-breakpoint
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Phase 10: org-scoped RLS on subscription (same model as audit_log/organization_settings).
-- The app connects as the table owner at runtime → FORCE RLS so policies apply. The DAL sets
-- a transaction-local GUC (app.current_org_id); policies key on it. Deny-by-default when unset.
ALTER TABLE "subscription" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "subscription" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "subscription_select" ON "subscription"
  FOR SELECT USING ("organization_id" = current_setting('app.current_org_id', true));
--> statement-breakpoint
CREATE POLICY "subscription_insert" ON "subscription"
  FOR INSERT WITH CHECK ("organization_id" = current_setting('app.current_org_id', true));
--> statement-breakpoint
CREATE POLICY "subscription_update" ON "subscription"
  FOR UPDATE USING ("organization_id" = current_setting('app.current_org_id', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org_id', true));
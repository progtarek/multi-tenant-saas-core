CREATE TABLE "billing_event" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"type" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "billing_event" ADD CONSTRAINT "billing_event_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Phase 11: org-scoped, append-only RLS on the billing idempotency ledger
-- (SELECT + INSERT only; no UPDATE/DELETE policy ⇒ rows are immutable). FORCE so the
-- table-owning app role is also constrained; policies key on app.current_org_id.
ALTER TABLE "billing_event" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "billing_event" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "billing_event_select" ON "billing_event"
  FOR SELECT USING ("organization_id" = current_setting('app.current_org_id', true));
--> statement-breakpoint
CREATE POLICY "billing_event_insert" ON "billing_event"
  FOR INSERT WITH CHECK ("organization_id" = current_setting('app.current_org_id', true));
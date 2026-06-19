-- Phase 6: defense-in-depth Row-Level Security on the org-scoped app tables.
--
-- The app connects as the table owner, so FORCE ROW LEVEL SECURITY is required for
-- policies to apply to it. The DAL sets a transaction-local GUC `app.current_org_id`
-- (via set_config(..., true)); policies key on it. current_setting(..., true) returns
-- NULL when unset, so a query without the GUC matches no rows (deny by default).
--
-- FK ON DELETE CASCADE bypasses row security (referential actions run with RLS off),
-- so deleting an organization still cleans up its audit_log rows.

-- audit_log: org-scoped, APPEND-ONLY (SELECT + INSERT only; no UPDATE/DELETE policy
-- => updates/deletes are denied).
ALTER TABLE "audit_log" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_log" FORCE ROW LEVEL SECURITY;

CREATE POLICY "audit_log_select" ON "audit_log"
  FOR SELECT USING ("organization_id" = current_setting('app.current_org_id', true));

CREATE POLICY "audit_log_insert" ON "audit_log"
  FOR INSERT WITH CHECK ("organization_id" = current_setting('app.current_org_id', true));

-- organization_settings: org-scoped read/write (upsert => INSERT + UPDATE).
ALTER TABLE "organization_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "organization_settings" FORCE ROW LEVEL SECURITY;

CREATE POLICY "org_settings_select" ON "organization_settings"
  FOR SELECT USING ("organization_id" = current_setting('app.current_org_id', true));

CREATE POLICY "org_settings_insert" ON "organization_settings"
  FOR INSERT WITH CHECK ("organization_id" = current_setting('app.current_org_id', true));

CREATE POLICY "org_settings_update" ON "organization_settings"
  FOR UPDATE USING ("organization_id" = current_setting('app.current_org_id', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org_id', true));

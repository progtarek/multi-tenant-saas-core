-- Phase 6: create the RLS-subject application role.
--
-- Run as the database OWNER (neondb_owner) over the DIRECT connection.
-- The app connects as `app_user` at runtime (DATABASE_URL, pooled) so RLS applies;
-- migrations keep using the owner (DIRECT_DATABASE_URL), which bypasses RLS.
--
-- Create the role with a strong password (kept only in env), then run the grants:
--   CREATE ROLE app_user WITH LOGIN PASSWORD '<strong-password>';
-- (Rotate later with: ALTER ROLE app_user WITH LOGIN PASSWORD '<new>';)

GRANT USAGE ON SCHEMA public TO app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;

-- Future tables/sequences created by the owner (migrations) are granted automatically.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO app_user;

-- RLS still constrains app_user on the policy-protected tables (audit_log,
-- organization_settings, subscription, billing_event); the broad grants above are
-- the ceiling, RLS the floor.

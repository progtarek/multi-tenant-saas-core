# 0003 — RLS enforcement via a dedicated app role

Date: 2026-06-19

## Context
Phase 6 adds Postgres RLS as a tenancy backstop on `audit_log` + `organization_settings`. But Neon's default role `neondb_owner` has `rolbypassrls = true`, so RLS (even `FORCE`) does not apply to it — and it isn't a superuser, so it can't drop its own `BYPASSRLS`. RLS therefore can't be enforced while the app connects as the owner.

## Decision
Two-role setup:
- **`app_user`** — `LOGIN`, `NOBYPASSRLS`. The app connects as this at runtime (`DATABASE_URL`, pooled endpoint) → subject to RLS. Granted SELECT/INSERT/UPDATE/DELETE on all public tables + default privileges for future tables (`packages/db/scripts/setup-app-role.sql`).
- **`neondb_owner`** — owner, `BYPASSRLS`. Used for migrations and admin/maintenance (`DIRECT_DATABASE_URL`); bypasses RLS so migrations and (Phase 8) cross-org admin aren't blocked.

The DAL sets a transaction-local GUC `app.current_org_id` via `set_config(..., true)`; policies key on it. Append-only on `audit_log` = SELECT+INSERT policies only (no UPDATE/DELETE). FK `ON DELETE CASCADE` bypasses RLS, so org deletion still cleans up audit rows.

## Consequences / Status
- Verified (tests + live): raw query without the GUC → 0 rows; UPDATE on `audit_log` blocked; DAL scoping holds; the full app runs as `app_user`; cascade cleanup works. Production `DATABASE_URL` = `app_user`.
- `app_user`'s password is a secret (gitignored `.env` + Vercel env). Rotate with `ALTER ROLE app_user ...`.
- Phase 8 super-admin cross-org reads use the owner/bypass path (or a per-request elevation).

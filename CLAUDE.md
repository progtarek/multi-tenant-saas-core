# Sword — Multi-Tenant B2B SaaS Core

Reusable, **domain-agnostic** multi-tenant SaaS core. No product/domain features — this is the platform.

## Source of truth
- **Roadmap & phases:** `saas-roadmap.md` — locked decisions, do not re-litigate.
- **Phase status:** `docs/PROGRESS.md` — update when a phase advances.
- **Decisions (ADRs):** `docs/decisions/` — add one when a non-obvious call is made (`/log-decision`).
- Continue the build with `/next-phase`.

## Stack (locked)
- **Monorepo:** Turborepo + pnpm workspaces. Node ≥20 (`.nvmrc` = 22), pnpm 9.15 via corepack.
- **Framework:** Next.js 16 App Router, **TypeScript strict** (`noUncheckedIndexedAccess` on).
- **UI:** Tailwind CSS **v4** (CSS-first) + Shadcn UI. ⚠️ Deviation from roadmap text: v4 has no JS preset, so the shared theme lives in `packages/ui/src/theme.css` (apps import it via relative `@import` + `@source`). See `docs/decisions/0001`.
- **Auth:** **Better Auth** (self-hosted, free) — organization + admin + twoFactor plugins. **Not Clerk/next-auth.** (Phase 2.)
- **DB/ORM:** Neon (Postgres) + Drizzle; migrations via `@better-auth/cli` + drizzle-kit. (Phase 2.)
- **i18n/RTL:** next-intl, AR + EN, full RTL. (Phase 3.)
- **Email:** React Email + Resend. **Payments:** MyFatoorah behind a `PaymentProvider` seam (deferred); seat model = flat/tiered per-org.

## Layout & naming
```
apps/web      apps/admin
packages/config   (tsconfig base/nextjs, eslint base + eslint-next, T3 env fragments)
packages/ui       (Shadcn components, shared Tailwind v4 theme)
```
- Package scope `@sword/*`. Internal packages ship as **source** (no build step); apps transpile them via `transpilePackages`.

## Conventions (honor everywhere)
- Type-safe env via T3 Env (`apps/*/src/env.ts`, shared fragments in `@sword/config/env`).
- **Tenancy:** every tenant query goes through the data-access layer (DAL); the DAL is the **only** module importing the raw DB client. Resolve active org + permissions **server-side** from the session — never trust client input (IDOR). (Phase 5.)
- **Money:** always integer **fils** (KWD, 3 decimals) + explicit currency. Never floats.
- **Audit:** append-only who/what/when, wired at the DAL. (Phase 5.)
- **Configurable policies (not hard-coded):** 2FA enforcement (`off`/`optional`/`required`) and onboarding mode (`self-serve` vs `invite-only-with-approval`).
- Every user-facing string **bilingual (AR/EN)** and **RTL-correct**: CSS logical properties + Tailwind `rtl:`/`ltr:`; no physical `ml-/mr-/left-/right-` in shared UI.
- Planning task tags: `[plugin]` / `[config]` / `[build]`.
- **Neon / RLS:** runtime connects as **`app_user`** (NOBYPASSRLS, pooled `DATABASE_URL`) → subject to RLS; migrations use the **owner** (`DIRECT_DATABASE_URL`). The DAL sets a transaction-local GUC (`app.current_org_id`); RLS policies on `audit_log`/`organization_settings` back the app-layer scoping. (Phase 6; `docs/decisions/0003`.)

## Commands
`pnpm dev | build | lint | typecheck | test` (turbo). The full gate before declaring a phase done:
`pnpm typecheck && pnpm lint && pnpm test && pnpm build` (add `--force` after shared-config edits). CI: `.github/workflows/ci.yml`. The per-app `/api/health` route test is the smoke test.

## Working agreements
- Session transcripts auto-save to `docs/history/` (Stop + SessionEnd hook in `.claude/`). Everything stays local.
- Build in roadmap phase order; don't jump ahead.
- Any Ixartz boilerplate reference app (Clerk) lives in the parent `sword/` workspace, **outside this repo** — reference only, never part of this monorepo.

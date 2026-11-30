# Multi-Tenant B2B SaaS Core

A reusable, **domain-agnostic** multi-tenant B2B SaaS foundation — the platform layer (auth, tenancy, billing, i18n) with **no product features baked in**. Built fresh per [`saas-roadmap.md`](saas-roadmap.md); all 11 phases complete.

## Live

- **web** (tenant-facing) → https://saas-core-web.vercel.app
- **admin** (super-admin) → https://saas-core-admin.vercel.app

Each app is its own Vercel project (Root Directory = the app); deploys build from the monorepo root.

## Stack

- **Monorepo** — Turborepo + pnpm workspaces, Node 22, `@core/*` scope. Internal packages ship as source and are transpiled by each app.
- **Framework** — Next.js 16 (App Router, Turbopack), React 19, **TypeScript strict** (`noUncheckedIndexedAccess`).
- **Auth** — [Better Auth](https://better-auth.com) (self-hosted): organization + admin + twoFactor plugins, Dynamic Access Control.
- **DB/ORM** — Postgres + Drizzle (provider-agnostic `pg` driver; Neon today). Migrations via drizzle-kit + `@better-auth/cli`.
- **UI** — Tailwind CSS v4 (CSS-first, shared theme in `packages/ui`) + Shadcn UI.
- **i18n/RTL** — next-intl, English + Arabic, full RTL via CSS logical properties.
- **Email** — React Email + Resend (swappable `EmailSender`).
- **Payments** — MyFatoorah (KNET + cards, KWD) behind a `PaymentProvider` seam.

## What's included

- **Multi-tenancy** — organizations, members, invitations; active org + permissions resolved **server-side** from the session (IDOR-safe).
- **Defense-in-depth isolation** — every tenant query goes through a data-access layer (the only raw-DB importer) that sets a transaction-local GUC; **Postgres Row-Level Security** backs it on the core's own org-scoped tables (`audit_log`, `organization_settings`, `subscription`, `billing_event`). Better Auth's tables (members, invitations, roles) are guarded by its permission checks, not RLS. Two-role DB setup: runtime connects as a `NOBYPASSRLS` app role, migrations as the owner. An **automated cross-tenant isolation test** runs in CI against a Postgres service, as that app role.
- **RBAC + Dynamic Access Control** — built-in owner/admin/member roles plus runtime custom roles (permission matrix).
- **Configurable policies** — 2FA policy (`off`/`optional`/`required`, per deployment + per-org override), enforced in `apps/web`: users enrol in TOTP under Settings → Security, sign-in asks for the code (or a backup code), and under `required` the app pages, the org/billing server actions and the organization API (`/api/auth/organization/*`, so direct calls cannot skip it) stay blocked until the user has enrolled. Onboarding mode (`self-serve` / `invite-only-with-approval`). Not built yet: the screen that approves queued org requests.
- **Append-only audit log** — who/what/when, wired at the DAL.
- **Super-admin app** — platform metrics, org list, suspend/reactivate, admin-action audit.
- **Billing** — flat/tiered per-org plans, money as integer **fils** (KWD, 3 decimals — never floats), seat caps and org suspension enforced in the auth layer (direct API calls cannot skip them), **idempotent webhooks** verified with MyFatoorah's Webhook V1 signature, receipt emails. Invoices are one-off: each payment buys 30 days, then the org falls back to free until it pays again. Enabled by env; inert stub until `MYFATOORAH_*` keys are set.
- **Marketing** — bilingual DB-backed blog (rich-text authoring in the admin app, HTML sanitised on save), pricing page, SEO (`sitemap`/`robots`).

## Layout

```
apps/
  web/         # tenant-facing app (org dashboard, members, roles, settings, billing, blog)
  admin/       # super-admin dashboard
packages/
  auth/        # Better Auth config, access control, policies, onboarding
  db/          # Drizzle schema, migrations, tenant DAL (RLS), cross-tenant admin queries
  billing/     # PaymentProvider seam, MyFatoorah, plans/tiers, fils money model
  email/       # React Email templates + Resend sender
  i18n/        # next-intl messages (en/ar) + routing
  ui/          # shared Tailwind v4 theme + base components (Button, Input)
  config/      # shared tsconfig, eslint, T3 Env fragments
```

## Develop

```bash
pnpm install
cp .env.example .env        # fill in (DB, Better Auth, Resend, optional MyFatoorah)
pnpm --filter @core/db db:migrate
pnpm dev                    # all apps
```

Full gate (run before declaring work done):

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

## Docs

- Roadmap: [`saas-roadmap.md`](saas-roadmap.md) · Phase status: [`docs/PROGRESS.md`](docs/PROGRESS.md)
- Conventions: [`CLAUDE.md`](CLAUDE.md) · Decisions (ADRs): [`docs/decisions/`](docs/decisions/)

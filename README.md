# Sword — Multi-Tenant B2B SaaS Core

A reusable, **domain-agnostic** multi-tenant B2B SaaS foundation — the platform layer (auth, tenancy, billing, i18n) with **no product features baked in**. Built fresh per [`saas-roadmap.md`](saas-roadmap.md); all 11 phases complete.

## Live

- **web** (tenant-facing) → https://sword-web.vercel.app
- **admin** (super-admin) → https://sword-admin-seven.vercel.app

Each app is its own Vercel project (Root Directory = the app); deploys build from the monorepo root.

## Stack

- **Monorepo** — Turborepo + pnpm workspaces, Node 22, `@sword/*` scope. Internal packages ship as source and are transpiled by each app.
- **Framework** — Next.js 16 (App Router, Turbopack), React 19, **TypeScript strict** (`noUncheckedIndexedAccess`).
- **Auth** — [Better Auth](https://better-auth.com) (self-hosted): organization + admin + twoFactor plugins, Dynamic Access Control.
- **DB/ORM** — Postgres + Drizzle (provider-agnostic `pg` driver; Neon today). Migrations via drizzle-kit + `@better-auth/cli`.
- **UI** — Tailwind CSS v4 (CSS-first, shared theme in `packages/ui`) + Shadcn UI.
- **i18n/RTL** — next-intl, English + Arabic, full RTL via CSS logical properties.
- **Email** — React Email + Resend (swappable `EmailSender`).
- **Payments** — MyFatoorah (KNET + cards, KWD) behind a `PaymentProvider` seam.

## What's included

- **Multi-tenancy** — organizations, members, invitations; active org + permissions resolved **server-side** from the session (IDOR-safe).
- **Defense-in-depth isolation** — every tenant query goes through a data-access layer (the only raw-DB importer) that sets a transaction-local GUC; **Postgres Row-Level Security** backs it. Two-role DB setup: runtime connects as a `NOBYPASSRLS` app role, migrations as the owner. An **automated cross-tenant isolation test** runs in CI.
- **RBAC + Dynamic Access Control** — built-in owner/admin/member roles plus runtime custom roles (permission matrix).
- **Configurable policies** — 2FA enforcement (`off`/`optional`/`required`) and onboarding mode (`self-serve` / `invite-only-with-approval`), per deployment + per-org override.
- **Append-only audit log** — who/what/when, wired at the DAL.
- **Super-admin app** — platform metrics, org list, suspend/reactivate, admin-action audit.
- **Billing** — flat/tiered per-org plans, money as integer **fils** (KWD, 3 decimals — never floats), tier-limit seat metering, **idempotent webhooks**, receipt emails. Enabled by env; inert stub until `MYFATOORAH_*` keys are set.
- **Marketing** — bilingual MDX blog, pricing page, SEO (`sitemap`/`robots`).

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
  ui/          # Shadcn components + shared Tailwind v4 theme
  config/      # shared tsconfig, eslint, T3 Env fragments
```

## Develop

```bash
pnpm install
cp .env.example .env        # fill in (DB, Better Auth, Resend, optional MyFatoorah)
pnpm --filter @sword/db db:migrate
pnpm dev                    # all apps
```

Full gate (run before declaring work done):

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

## Docs

- Roadmap: [`saas-roadmap.md`](saas-roadmap.md) · Phase status: [`docs/PROGRESS.md`](docs/PROGRESS.md)
- Conventions: [`CLAUDE.md`](CLAUDE.md) · Decisions (ADRs): [`docs/decisions/`](docs/decisions/)

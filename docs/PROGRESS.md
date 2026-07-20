# Build Progress

Tracks roadmap phase status. Roadmap: [`../saas-roadmap.md`](../saas-roadmap.md).

Legend: ✅ done · 🚧 in progress · ⬜ not started

## Phase 1 — Monorepo + tooling foundation ✅
Completed 2026-06-19. Verified green (forced, no cache): `pnpm install` + `turbo typecheck lint test build` → typecheck 3/3, lint 3/3, test 2/2, build 2/2.

Delivered:
- Turborepo + pnpm workspaces — `turbo.json` (with `globalDependencies` for shared-config cache correctness), `pnpm-workspace.yaml`, `.nvmrc`=22, `.npmrc`, root scripts, `packageManager: pnpm@9.15.0`.
- `packages/config` — shared `tsconfig.base`/`tsconfig.nextjs`, flat ESLint base + Next layer (`eslint`/`eslint-next`), T3 Env shared fragments.
- `packages/ui` — Shadcn baseline (new-york/neutral), shared **Tailwind v4** theme (`src/theme.css`), `Button`, `cn`.
- `apps/web` + `apps/admin` — Next 16 App Router, TS strict, Tailwind v4 wired (relative `@import`/`@source` of shared theme), `/api/health` + vitest smoke test, `turbopack.root` pinned.
- CI — `.github/workflows/ci.yml` (pnpm + Node 22; typecheck/lint/test/build).

Deviations / notes (see `decisions/0001`):
- Tailwind v4 (CSS-first) → shared theme in `packages/ui`, not a JS preset in `packages/config`.
- Shared env composition is minimal (defaults only); DB/auth env arrives in Phase 2.

Shipped (2026-06-19):
- GitHub: https://github.com/progtarek/multi-tenant-saas-core (private, `main`).
- Vercel (each app = its own project, Root Directory = the app, deployed from monorepo root):
  - web → https://saas-core-web.vercel.app
  - admin → https://saas-core-admin.vercel.app (the `saas-core-admin` auto-alias was globally taken, so Vercel assigned `-seven`).
- Both verified live: `GET /` → 200, `GET /api/health` → `{"status":"ok",...}`.

## Phase 2 — DB + Better Auth core (incl. configurable 2FA) ✅
Completed 2026-06-19. Verified green: typecheck 5/5, lint 3/3, test 2/2, build 2/2; migration applied to Neon; live sign-up + sign-in smoke against Neon (then cleaned up).

Delivered:
- `packages/db` — portable Drizzle layer on the vanilla `pg` driver (provider-agnostic — swap providers via env). Pooled `DATABASE_URL` at runtime, `DIRECT_DATABASE_URL` for migrations. Connectivity verified (Neon, Postgres 18.4).
- `packages/auth` — Better Auth server: organization + admin + twoFactor plugins, Drizzle adapter, email+password (verification deferred to Phase 4). `getSession` helper. **2FA enforcement policy seam** (`off`/`optional`/`required`, env-configurable; per-org override binds in Phase 5).
- Schema via `@better-auth/cli` → `packages/db/src/schema/auth.ts` (8 tables: user, session, account, verification, organization, member, invitation, two_factor) + migration `0000_*` applied to Neon.
- `apps/web` — Better Auth handler at `/api/auth/[...all]`, React `authClient`, root-`.env` loading in `next.config`.
- Secrets: gitignored `.env` (+ `.env.example`); `BETTER_AUTH_SECRET` generated locally.

Notes:
- Dev/preview DB = Neon free tier; production DB = a different provider (set its `DATABASE_URL` in prod env). Code is provider-agnostic.
- Pending: set DB/auth env vars on Vercel + redeploy (deployed apps still on Phase 1); GitHub↔Vercel auto-deploy not connected.

## Phase 3 — i18n/RTL foundation + app shell ✅
Completed 2026-06-19. Verified: typecheck 5/5, lint 3/3, test 2/2, build 2/2; runtime — `/`→307→`/en`, `/en` `dir=ltr`, `/ar` `dir=rtl` with Arabic, `/ar/sign-in` Arabic title, `/api/*` not locale-redirected.

Delivered:
- `packages/i18n` — next-intl routing (en/ar, locale-prefixed `always`), navigation APIs (Link/useRouter/usePathname), RTL `getDirection`, AR/EN catalogs (`messages/{en,ar}.json`), `getMessages`.
- `apps/web` restructured to `app/[locale]/…`; `middleware.ts` (next-intl; auth guards compose here in Phase 5); `i18n/request.ts`; `next.config` wrapped with the next-intl plugin.
- `[locale]/layout.tsx` sets `<html lang dir>` + `NextIntlClientProvider`; localized home; localized **sign-in / sign-up** on the Phase 2 `authClient`; `LocaleSwitcher` (preserves route). Logical utilities (`start/end`) for RTL.
- `packages/ui` — added `Input`.

Notes:
- Scope = `apps/web` (admin gets i18n in Phase 8). Remaining auth screens (verify, forgot-password, 2FA enroll/challenge) land with their phases (Phase 4 email, Phase 5 2FA). Full RTL component audit is Phase 9.

## Phase 4 — Email foundation (React Email + Resend) ✅
Completed 2026-06-19. Verified: typecheck 6/6, lint 3/3, test 2/2, build 2/2; bilingual render (en `dir=ltr`, ar `dir=rtl` Arabic); live Resend send (en + ar) returned message ids.

Delivered:
- `packages/email` — `EmailSender` interface + Resend impl (lazy init; swap the module to change provider). Bilingual (en/ar, RTL-correct) React Email templates: verification + invitation. `sendVerificationEmail` / `sendInvitationEmail`. `email:test` dev script.
- Wired into Better Auth: `emailVerification.sendOnSignUp` → verification email; `organization.sendInvitationEmail` → invitation email. `requireEmailVerification` env-configurable (`EMAIL_VERIFICATION_REQUIRED`, default false).
- Env: `RESEND_API_KEY`, `EMAIL_FROM`, `TEST_EMAIL_TO` (gitignored `.env` + `.env.example`).

Notes:
- Dev sends from Resend's `onboarding@resend.dev` (test sender → only delivers to the account owner's email). **Verify a sending domain (DNS) in Resend for production** and set a domain `EMAIL_FROM`.
- Email locale defaults to `en` (per-user locale binds when stored — later). Accept-invitation page lands in Phase 5/7.

## Phase 5 — Orgs, RBAC + DAL (+ audit, onboarding, isolation test) ✅ ⭐ earliest demo reached
Completed 2026-06-19. Verified: typecheck 6/6, lint 3/3, test 3/3 (incl. isolation 2/2), build 2/2; runtime — auth gate redirects, permission gate DENIES without `audit:read` and ALLOWS owner, org create + set-active.

Delivered:
- Access control (`packages/auth/permissions.ts`): statement = org defaults + `audit:read` + `settings:manage`; roles owner/admin/member; **Dynamic Access Control enabled** (runtime custom roles → `organization_role` table).
- DAL (`packages/db/dal`): tenant context, org-scoped audit read/write + settings — the **sole raw-db importer** for these tables.
- Tables (migrated to Neon): `audit_log` (append-only, org-scoped), `organization_settings` (per-org 2FA override), `org_creation_request` (onboarding approval).
- `hasPermission` + `getActiveOrganizationId` helpers (server-side; IDOR-safe).
- Pluggable onboarding (`ONBOARDING_MODE`: self-serve vs invite-only-approval) + create-org server action (records audit) / request flow.
- UI (`apps/web (app)`): authed layout (org switcher + sign-out), dashboard + onboarding, **role-gated audit page**, localized en/ar.
- **Automated cross-tenant isolation test** (`packages/db/__tests__`) — org X can't read org Y by crafted id; runs in the suite (skips only without DATABASE_URL).
- `trustedOrigins` configured.

Folds into later phases (per roadmap): full member-management + custom-role-management UI + per-org 2FA toggle → Phase 7; invitation/approval-queue UI + impersonation audit → Phase 8; DB grants/RLS for the append-only audit → Phase 6.

## Phase 6 — RLS hardening (defense-in-depth) ✅
Completed 2026-06-19. Verified (tests + live): raw query without the org GUC → 0 rows; UPDATE on `audit_log` blocked (append-only); DAL org-scoping; full app runs under RLS; org-delete cascade still cleans audit.

Delivered:
- **Two-role DB setup** (decisions/0003): app connects as `app_user` (NOBYPASSRLS) at runtime (`DATABASE_URL`, pooled) → subject to RLS; `neondb_owner` (BYPASSRLS owner) for migrations (`DIRECT_DATABASE_URL`). Needed because Neon's owner bypasses RLS. Grants: `packages/db/scripts/setup-app-role.sql`.
- DAL sets transaction-local GUC `app.current_org_id` (`set_config(.,true)`) — safe with PgBouncer transaction pooling.
- Migration `0002`: FORCE RLS + org-scoped policies on `audit_log` (append-only: SELECT+INSERT) and `organization_settings` (SELECT+INSERT+UPDATE).
- Isolation test extended with RLS backstop assertions; prod `DATABASE_URL` switched to `app_user` + redeployed.

## Phase 7 — Member management UI ✅
Completed 2026-06-19. Verified: typecheck 6/6, lint 3/3, test 3/3 (RLS 4/4), build 2/2; runtime — owner sees mgmt UI, invite creates a pending invitation, all pages gate on permissions; live on Vercel.

Delivered (`apps/web (app)`):
- **Members** (`/members`): team list, change role, remove, invite by email+role, pending invitations + cancel.
- **Roles** (`/roles`): built-in + custom roles; create a custom role via a permission matrix (Dynamic Access Control) + delete.
- **Security** (`/settings/security`): per-org 2FA enforcement toggle (off/optional/required/inherit) → `organization_settings` via the DAL.
- Server actions (`lib/org-admin-actions.ts`) — permission-enforced (org plugin + `hasPermission`), audit-recorded via the DAL. (app) nav + bilingual en/ar + loading/error states.

## Phase 8 — Super Admin app (`apps/admin`) ✅
Completed 2026-06-19. Verified: typecheck 6/6, lint 3/3, test 3/3, build 2/2; runtime — admin dashboard renders, non-admin blocked, suspending an org blocks its members on web; live (https://saas-core-admin.vercel.app).

Delivered:
- `apps/admin` — Better Auth + **admin-role gate** (non-admins → "Not authorized"); connects as the **owner** role (cross-tenant, bypasses RLS) via `ADMIN_DATABASE_URL`/`ADMIN_BETTER_AUTH_URL` overrides.
- Dashboard — platform metrics (orgs/users/members), **org list**, **suspend/reactivate**, recent admin-actions viewer.
- `packages/db/admin.ts` — cross-tenant queries (admin-only); `admin_audit_log` table (platform-scoped); `suspended` flag on `organization_settings`.
- `apps/web` — **suspended-org enforcement** (members of a suspended org are blocked app-wide).

Deferred (thin, per roadmap): impersonation UI (admin-plugin primitive available), onboarding approval-queue UI, billing/seat oversight (stub until billing). Admin app is English-only (internal tool).

## Phase 9 — Blog (DB-backed) + marketing + RTL polish ✅
Completed 2026-06-19. Verified: typecheck/lint/test/build green; runtime — blog renders en + ar (RTL), pricing (KWD tiers), sitemap lists localized URLs; live.

**Rebuilt 2026-06-19** from file-based MDX to a full DB-backed, admin-authored blog (replaces `next-mdx-remote`/`content/blog/*`). Verified end-to-end: created a bilingual post via the admin Tiptap editor → published → appeared on the public web grid (ISR) → detail page rendered body + SEO + RTL AR translation with localized slug/date.

Delivered:
- **DB-backed blog** (Neon + Drizzle, migration `0006`): `blog_post` + `blog_post_translation` (per-locale title/slug/excerpt/bodyHtml/meta; platform-global, no RLS). `packages/db/src/blog.ts` (`blogDb`) — public read (`listPublishedPosts`/`getPublishedPost`/`allPublishedSlugs`) + admin CRUD.
- **Public blog** (`apps/web`): `/[locale]/blog` responsive grid + `/[locale]/blog/[slug]` detail (ISR `revalidate=60`, `generateStaticParams`, sanitized HTML via `prose`), language switcher, **SEO** — canonical, hreflang (en/ar/x-default), JSON-LD Article, OpenGraph/Twitter; `sitemap.ts` async (published only).
- **Admin authoring** (`apps/admin`): `/blog` list + `/blog/new` + `/blog/[id]` edit, EN/العربية tab form with **Tiptap** rich-text editor (B/I/H2/H3/lists/quote/code/link/image, RTL-aware), auto-slug, cover URL, status, SEO meta; server actions sanitize HTML (`sanitize-html`) and gate on a Better Auth admin `blog` permission (`packages/auth/src/admin-permissions.ts`, `hasBlogPermission`).
- **Pricing/marketing**: `/[locale]/pricing` (flat per-org tiers in KWD), home links.
- **SEO**: `robots.ts` (app routes disallowed).
- **Full RTL audit**: no physical-direction classes in source (logical utilities throughout).

## Phase 10 — Payments seam (flat/tiered per-org) ✅
Completed 2026-06-19. Verified: typecheck 7/7, lint 3/3, test (billing money/tier unit suite + db isolation 4/4), build 2/2; subscription table + RLS verified directly (app_user SELECT under RLS, deny-by-default insert); billing route loads at runtime (en/ar).

Delivered:
- **`@core/billing` package** — the provider-agnostic seam:
  - `money.ts`: integer **fils** model (KWD, 3 decimals) — `formatFils`/`formatKwd`/`kwdToFils`, never floats.
  - `plans.ts`: flat per-org tiers (free/team/business) priced in fils, member caps, `canAddMember` tier-limit fn.
  - `provider.ts`: `PaymentProvider` interface (`createCheckout`/`cancelSubscription`/`handleWebhook`) + no-op `stubPaymentProvider` + `getPaymentProvider()`. MyFatoorah implements this in Phase 11.
- **Billing data model**: `subscription` table (one per org, org-scoped, **RLS** SELECT/INSERT/UPDATE keyed on `app.current_org_id`, FORCE RLS) — migration `0004`. DAL `getSubscription`/`setSubscriptionTier` (GUC-scoped).
- **Tier-limit seam wired**: `lib/billing.ts` `assertSeatAvailable` (members + pending invites vs cap, fails open) called in `inviteMemberAction`.
- **Billing settings page** `/[locale]/settings/billing` (current plan + seat usage + tiers in KWD; checkout disabled — stub); nav link; `billing` i18n namespace (en/ar).

## Phase 11 — Billing implementation (MyFatoorah) ✅
Completed 2026-06-19. The roadmap's final phase. Implemented behind env-gating: with no `MYFATOORAH_*` keys the provider stays the inert stub (production ships that way until credentials are added); set all three keys to go live. Verified: typecheck 7/7, lint 3/3, test 15 billing (9 MyFatoorah + 6 money/tier) + 4 db isolation, build 2/2; **end-to-end webhook integration smoke** (real provider via test env) — signed SUCCESS → `applied:true` (subscription tier=team/active), replay → `applied:false` (idempotent, 1 ledger row), bad signature → 400, CANCELED → status canceled with tier kept.

Delivered:
- **MyFatoorah behind `PaymentProvider`** (`packages/billing/src/myfatoorah.ts`): `createCheckout` (SendPayment; fils→KWD `InvoiceValue`), `handleWebhook` (HMAC-SHA256 signature verify over raw body + parse + status→event map), `cancelSubscription`; `getPaymentProvider()` returns it only when `MYFATOORAH_API_KEY`/`BASE_URL`/`WEBHOOK_SECRET` all set, else the stub.
- **Idempotent webhooks**: `POST /api/webhooks/myfatoorah` (node runtime, signature-gated — no Better Auth CSRF). `billing_event` table (provider event id = PK, org-scoped append-only RLS, migration `0005`) + DAL `applyBillingEvent` — insert-on-conflict-do-nothing + subscription upsert in one tx (re-delivery ⇒ no-op).
- **Tier-limit metering tied to billing status**: `entitledTier` (canceled ⇒ free) drives `assertSeatAvailable`; `getOrgPlan` exposes nominal + entitled tier.
- **Receipts email**: bilingual `BillingReceipt` (React Email) + `sendReceiptEmail`, sent best-effort on a successful payment (owner looked up via DAL `getBillingContact`).
- **UI**: billing page wires live `UpgradeForm` (checkout redirect) + `CancelSubscriptionForm` + `?checkout=success|cancel` banner when the provider is live; falls back to the stub "coming soon" otherwise. New `billing` i18n keys (en/ar). Env documented in `.env.example`; optional `MYFATOORAH_*` in the shared T3 schema.

**Roadmap complete — all 11 phases ✅.** Deferred by the roadmap itself (not blockers): passkeys, full Playwright suite, proration on mid-cycle tier change. Going live needs MyFatoorah merchant credentials + the webhook URL registered in the MyFatoorah dashboard.

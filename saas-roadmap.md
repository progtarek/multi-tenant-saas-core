# Implementation Roadmap — Multi-Tenant B2B SaaS (reusable, domain-agnostic core)

> Produced from `saas-roadmap-prompt-final.md`. Phased, file-aware, no implementation code.
> This is a **reusable multi-tenant SaaS core** — no product/domain features.
> Task tags: **[plugin]** (library does the work — configure) · **[config]** (wiring/tooling/env/CI/deploy) · **[build]** (custom code we own).

## Revision log (core-hardening pass)

1. **2FA in core auth (Phase 2).** Added Better Auth `twoFactor` plugin. Enforcement level (`off` | `optional` | `required`) is a **configurable policy** — deployment-level default with a per-org override (override bound in Phase 5, toggle UI in Phase 7). Not hard-coded.
2. **Audit logging as a core cross-cutting concern, wired at the DAL (Phase 5).** Append-only who/what/when over data access, exports, role changes, member changes, and admin impersonation (Phase 8). Added to Cross-cutting Concerns + phase tasks.
3. **Pluggable onboarding mode (Phase 5).** `self-serve` org creation **and** `invite-only-with-approval`, configurable in the core (neither hard-coded). Thin approval-queue UI in `apps/admin` (Phase 8).
4. **Cross-tenant isolation test promoted to an automated CI test (Phase 5).** No longer in the deferred suite; it guards the #1 stated risk. The manual probe is retained alongside it.
5. **Seat model locked: flat/tiered per-org.** Phases 10–11 updated; removed from Open Questions.

Preserved unchanged: money-as-integer-fils + KWD, the RLS approach, the DAL-as-sole-DB-importer boundary, the Neon direct/pooled URL split, and the sequencing rationale.

## What I changed vs. the suggested sequence (and why)

The prompt's 10-step sequence is sound; I validated it and made **two deliberate reorderings**, both to avoid expensive retrofits:

1. **i18n/RTL *foundation* pulled forward to Phase 3** (was Phase 5). Locale-prefixed routing rewrites the entire URL tree (`app/[locale]/…`) and `dir`/logical-CSS conventions touch every component. Establishing this *before* building auth UI, member management, and admin screens is far cheaper than bolting it on after. I split i18n into **foundation (early)** and **AR translation + RTL component audit (later, Phase 9-adjacent polish)**.
2. **Email foundation pulled forward to Phase 4** (was Phase 7). Invitations (Phase 5) and email verification depend on a working sender. Standing up `packages/email` + Resend before the org/invitation phase removes a backward dependency.

Everything else follows the suggested order. RLS is adopted per the prompt's default (lightweight, sensitive tables only) as its own Phase 6.

---

## Phase 1 — Monorepo + tooling foundation

**Goal:** A green-on-CI Turborepo skeleton with shared config, strict TS, Tailwind/Shadcn, typed env, and Vercel+Neon wired — nothing app-specific yet.

**Ordered tasks**
1. [config] Initialize Turborepo + **pnpm workspaces**; pin Node version (`.nvmrc`/`engines`), set up `turbo.json` task pipeline (`build`, `lint`, `typecheck`, `test`) with caching.
2. [config] Create `packages/config`: shared `tsconfig` (strict, `noUncheckedIndexedAccess`), ESLint flat config, Prettier, **Tailwind preset**, and **T3 Env** (`@t3-oss/env-nextjs` + zod) base schema + per-app env composition.
3. [config] Scaffold `apps/web` and `apps/admin` (Next.js App Router, TS strict); set `transpilePackages` for internal packages.
4. [config] Initialize `packages/ui`: Shadcn baseline, theme tokens, shared Tailwind config consuming the preset. Decide Shadcn lives in `packages/ui` (single source) consumed by both apps.
5. [config] Vercel: two projects (web, admin) pointing at the monorepo with correct root dirs. Neon: project + a **direct** (migrations) and **pooled** (runtime) connection string. Enable **Neon ↔ Vercel integration** for per-PR preview branch DBs.
6. [config] **Minimal CI smoke test**: GitHub Actions running `turbo run lint typecheck build` + one boot/healthcheck test per app. Wire Turborepo remote cache. Structure the `test` task so the **Phase 5 automated cross-tenant isolation test** plugs straight into this pipeline.

**Files/dirs:** `turbo.json`, `pnpm-workspace.yaml`, `package.json` (root), `packages/config/*`, `packages/ui/*`, `apps/web/`, `apps/admin/`, `.github/workflows/ci.yml`, `vercel.json` (per app).

**Dependencies:** none (greenfield).

**Risks & edge cases:**
- Tailwind must scan both app source *and* `packages/ui` source — misconfigured `content` globs silently drop styles.
- Shadcn-in-a-package: components reference the consuming app's CSS-var theme; verify tokens resolve in both apps.
- Neon migrations need the **direct** (non-pooled) URL; runtime uses **pooled**. Mixing them breaks migrations or exhausts connections.

**Verification:** Fresh clone → `pnpm i && turbo run build lint typecheck` green. CI passes on a throwaway PR and Neon creates a preview branch.

---

## Phase 2 — Database + Better Auth core (incl. 2FA)

**Goal:** Drizzle + Neon wired, Better Auth running with `organization` + `admin` + `twoFactor` plugins, auth tables migrated, basic email/password sign-up/sign-in plus a configurable 2FA policy.

**Ordered tasks**
1. [config] `packages/db`: Drizzle client (pooled URL at runtime, direct URL for migrations), `drizzle.config.ts`, migration scripts. Establish convention: **auth tables are generated by Better Auth; app tables are hand-authored** in `packages/db/schema`.
2. [plugin] `packages/auth`: Better Auth server config with the **Drizzle adapter** and the **`organization`**, **`admin`**, and **`twoFactor`** plugins enabled.
3. [plugin] Run `@better-auth/cli generate` → Drizzle schema for auth/org/admin/**2FA** tables; `@better-auth/cli migrate` against Neon. Commit generated schema.
4. [build] **2FA enforcement policy seam**: enforcement level (`off` | `optional` | `required`) is **resolved from config, not hard-coded** — a deployment-level default via T3 Env, structured so a **per-tenant (per-org) override** can bind once org context exists (Phase 5) and surface as a toggle in org settings (Phase 7). Include recovery-code handling.
5. [build] Mount Better Auth route handler in `apps/web` (`app/api/auth/[...all]`) and a typed `authClient`. Decide email-verification posture for dev (log transport / auto-verify) until Phase 4 lands real email.
6. [build] Session plumbing: server-side `getSession` helper in `packages/auth`; confirm `session.activeOrganizationId` is part of the session shape (drives tenancy later).

**Files/dirs:** `packages/db/{client.ts,schema/,drizzle.config.ts}`, `packages/auth/{auth.ts,client.ts,permissions.ts,policy.ts}`, `apps/web/app/api/auth/[...all]/route.ts`.

**Dependencies:** Phase 1.

**Risks & edge cases:**
- **Schema drift**: generated auth tables vs. hand-authored app tables — keep them in clearly separated files and never hand-edit generated ones. `twoFactor` adds tables — regenerate the schema.
- **Runtime choice**: confirm where the auth handler + middleware session read run (Node vs. Edge); Better Auth + Drizzle/Neon generally want Node runtime for the handler.
- **2FA enforcement** at `required` must gate session establishment **without locking out existing users mid-rollout** (grace path to enroll); recovery codes must be issued and storable; the per-org override resolution is deferred to Phase 5 (deployment default applies until then). TOTP needs no email; email-OTP 2FA, if ever enabled, would depend on Phase 4.
- Migration idempotency on preview branches; the CLI must target the **direct** URL.
- Multi-org-per-user means there is no single "the org" — everything downstream keys off **active org on the session**, set at Phase 5.

**Verification:** Sign up + sign in; session persists across reload; enroll 2FA (TOTP) and complete a 2FA challenge at sign-in; flipping the deployment policy to `required` forces enrollment while `optional` does not; `better-auth migrate` re-run is a no-op; auth + 2FA tables present in Neon.

---

## Phase 3 — i18n/RTL foundation + app shell

**Goal:** Locale-prefixed routing, RTL-correct base layout, and the first real localized screens (auth UI) — establishing the bilingual/RTL discipline before feature UI exists.

**Ordered tasks**
1. [config] `packages/i18n`: **next-intl** config, locale list (`en`, `ar`), default-locale + negotiation strategy, message-catalog structure (namespaced).
2. [config] Restructure `apps/web` routes under `app/[locale]/…`; add next-intl middleware and compose it with Better Auth's session check (single middleware, correct matcher).
3. [build] Root layout sets `<html lang dir>` from locale (`dir="rtl"` for AR). Adopt **CSS logical properties** + Tailwind `rtl:`/`ltr:` conventions; add a lint convention discouraging physical `ml-/mr-/left-/right-` in shared UI.
4. [build] Localized **auth UI** (sign-in/up, verify, forgot-password, **2FA challenge/enrollment**) in `app/[locale]/(auth)/…` using `packages/ui`, all strings from catalogs.
5. [build] Locale switcher + base app shell (nav, layout) in `packages/ui`.

**Files/dirs:** `packages/i18n/*`, `apps/web/middleware.ts`, `apps/web/app/[locale]/layout.tsx`, `apps/web/app/[locale]/(auth)/*`, `messages/{en,ar}.json` (or per-namespace).

**Dependencies:** Phase 2.

**Risks & edge cases:**
- **Middleware composition**: next-intl redirect + auth gate can fight over matchers and cause redirect loops; order and matcher scope matter.
- Shadcn primitives with hard-coded physical directions/icon chevrons break in RTL — first audit pass here, full audit later.
- Catalog key drift between `en`/`ar`; add a check that keys match.

**Verification:** `/en/sign-in` LTR and `/ar/sign-in` RTL render correctly; switching locale preserves the current route + query; no untranslated keys in either catalog.

---

## Phase 4 — Email foundation (React Email + Resend)

**Goal:** A bilingual, themeable email pipeline ready for invitations and verification — pulled ahead of orgs because both depend on it.

**Ordered tasks**
1. [config] `packages/email`: **React Email** templates + **Resend** sender; Resend domain/DNS verification (use Resend's onboarding domain in dev while DNS propagates).
2. [build] Bilingual templates: **email verification** and **org invitation** (locale passed into render; RTL-correct email markup).
3. [config] Wire Better Auth's email hooks (verification + invitation send) to the `packages/email` sender. [plugin+build]
4. [build] Enable Better Auth email verification in `apps/web` now that a real sender exists.

**Files/dirs:** `packages/email/{templates/,send.ts}`, `packages/auth/auth.ts` (hook wiring).

**Dependencies:** Phases 2–3 (locale available for template language).

**Risks & edge cases:**
- Resend domain verification has DNS lead time — don't block the phase on production DNS; gate prod behind a verified domain.
- Email RTL/i18n differs from web (inline styles, no logical-prop support in many clients) — test AR rendering in a real client.
- Invitation links must carry locale + a single-use token; expiry handling.

**Verification:** Trigger a verification email and a test invitation email to a real inbox in both `en` and `ar`; links resolve to the correct localized route.

---

## Phase 5 — Organizations, invitations, RBAC + DAL (+ audit, pluggable onboarding, automated isolation test)  ⭐ Earliest demoable milestone

**Goal:** Orgs as first-class entities (create/switch), invitations, **dynamic per-org roles**, `hasPermission` guards, a tenancy-enforcing data-access layer with **append-only audit logging**, a **pluggable onboarding mode**, and an **automated cross-tenant isolation test** — the first end-to-end multi-tenant slice.

**Ordered tasks**
1. [plugin] Org lifecycle via the organization plugin: create org, list user's orgs, **set active org** (writes `session.activeOrganizationId`), switch org.
2. [plugin] Invitations: invite by email, accept/decline, revoke, resend (emails via Phase 4).
3. [build] **Pluggable onboarding mode** (configurable, not hard-coded): support `self-serve` (user creates an org directly) **and** `invite-only-with-approval` (org-creation requests land in a **pending** state until approved). Includes the zero-org landing path and the pending-request data model. Mode resolved from config (deployment-level default; per-deployment). Approval-queue UI is built in Phase 8.
4. [plugin+build] **Dynamic Access Control**: define the permission **statement** (resources × actions) in `packages/auth/permissions.ts`; seed default roles (owner/admin/member); expose runtime `createRole`/`updateRole`/`deleteRole` for per-org custom roles. Build the thin service layer + validation around the plugin's DAC APIs.
5. [build] **Tenancy data-access layer (DAL)** in `packages/db`: the *only* module that imports the raw Drizzle client. Every tenant-scoped query is auto-scoped to active org; enforce via module boundary + lint rule (no raw `db` import outside the DAL). The **audit-logging hook lives here** (task 6).
6. [build] **Audit log (core, append-only)**: append-only audit table (tenant-scoped + platform-scoped) plus DAL-level recording of who/what/when for **data access, exports, role changes, and member changes**. Append-only is enforced (no `UPDATE`/`DELETE` — via grants, backed by RLS in Phase 6). Admin-impersonation auditing lands in Phase 8.
7. [build] **`hasPermission` guards**: coarse route-level checks in middleware; fine-grained checks in every server action — active org and permissions are re-derived **server-side from the session**, never trusted from client input (IDOR defense).
8. [build] **Per-org 2FA enforcement override**: bind the Phase 2 policy seam to a per-org setting (resolver: deployment default ← org override). Toggle UI surfaces in Phase 7.
9. [build] Onboarding path for users with **zero orgs** (mode-aware) + a demo **role-gated page** (e.g., a settings panel visible only to a permission) to prove the slice.
10. [build] **Automated cross-tenant isolation test** (runs in CI via the Phase 1 pipeline): asserts a member of org X cannot read org Y rows via crafted IDs through the real DAL/server-action path. This guards the #1 risk and is **not** deferred to the backlog suite.

**Files/dirs:** `packages/auth/{permissions.ts,policy.ts}`, `packages/db/dal/*`, `packages/db/dal/audit.ts`, `packages/db/schema/{audit.ts,onboarding.ts}`, `apps/web/app/[locale]/(app)/orgs/*`, `apps/web/app/[locale]/(app)/settings/*`, server actions under feature routes, `apps/web/middleware.ts` (guard), `packages/db/__tests__/tenant-isolation.test.ts`.

**Dependencies:** Phases 2–4.

**Risks & edge cases:**
- **Dynamic Access Control is a relatively new Better Auth feature** — confirm it's available in the pinned version and how custom-role permissions persist/cache; pin the version. (Flagged risk, not a blocker.)
- **DAL bypass = cross-tenant leak.** A single raw Drizzle query outside the DAL defeats tenancy. Enforce mechanically (lint/boundary), not by convention. The Phase 5 automated test exists precisely to catch regressions here.
- **IDOR**: server actions must resolve active org + membership from the session and re-check `hasPermission` server-side; never accept `organizationId` from the client as authority.
- **Audit**: append-only must be enforced (revoke `UPDATE`/`DELETE`); minimize PII in audit payloads; an audit write must never be silently dropped (decide sync vs. async, but guarantee delivery).
- **Onboarding mode**: switching mode mid-flight; the default mode; what happens to users awaiting approval; preventing org creation in approval mode until approved.
- **2FA override** resolution order (deployment default vs. org override) must be unambiguous.
- The isolation test must exercise the **real** DAL/action path (not a mock) to be meaningful.
- Edge cases: last-owner-leaves, inviting an existing member, accepting an invite while signed into a different account, switching active org mid-session, deleting a member who owns resources.

**Verification (this is the milestone):** Log in → (mode-dependent) create org or land in the approval queue → invite a second user → second user accepts → assign a custom role → a permission-gated page is visible to one role and 403 to another. **Cross-tenant probe — now also an automated CI test:** as a member of org X, attempt to read org Y rows via crafted IDs → denied. Plus: role/member changes write **immutable** audit rows (mutation attempts fail); the onboarding mode toggles behavior (self-serve creates directly; approval mode queues a pending request); the per-org 2FA override resolves over the deployment default. This phase first yields *working multi-tenant login + org + role-gated page*.

---

## Phase 6 — RLS hardening (defense-in-depth, sensitive tables)

**Goal:** Postgres RLS as a backstop on the most sensitive tenant tables, with app-layer scoping remaining the primary control (per the prompt's default).

**Ordered tasks**
1. [build] Identify the highest-sensitivity tenant tables; author RLS policies keyed on a per-request GUC (e.g., `app.current_org_id`).
2. [build] Set the GUC per request **inside a transaction** in the DAL (`SET LOCAL`), compatible with pooled (PgBouncer transaction-mode) connections.
3. [config] Migration role strategy so migrations/admin paths can bypass RLS safely without locking the app out.
4. [build] Back the **append-only audit table's** no-`UPDATE`/`DELETE` guarantee with table grants (and RLS where applicable), so immutability is enforced at the database, not just the app.

**Files/dirs:** `packages/db/migrations/*` (policies), `packages/db/dal/*` (GUC wiring).

**Dependencies:** Phase 5 (DAL + audit table exist).

**Risks & edge cases:**
- **Pooling + GUC**: with transaction-mode pooling, `SET LOCAL` must live in the same transaction as the query, or scoping silently won't apply.
- Don't enable RLS on Better Auth's own tables without a bypass role — risk of locking the app out.
- Performance overhead and policy-correctness; verify "no GUC → zero rows."

**Verification:** With RLS on, a query without the GUC returns **zero rows**; with the wrong org GUC returns **zero rows**; correct org returns expected rows; an `UPDATE`/`DELETE` against the audit table is rejected. (May be descoped to backlog if time-pressured, but recommended for sensitive tables in v1.)

---

## Phase 7 — Member management UI (`apps/web`)

**Goal:** Full self-serve org administration: members, invitations, custom-role management, and org security settings — driven entirely by the dynamic role list and permission checks.

**Ordered tasks**
1. [build] Members list: view, change role, remove member (permission-gated).
2. [build] Invitations UI: send, list pending, resend, revoke.
3. [build] **Custom-role management UI**: create/edit/delete roles by toggling the permission statement matrix; assign roles to members.
4. [build] **Org security settings**: surface the **per-org 2FA enforcement toggle** (`off`/`optional`/`required`) wired to the Phase 5 override (which layers over the Phase 2 deployment default).
5. [build] Empty/loading/error states; all strings bilingual + RTL.

**Files/dirs:** `apps/web/app/[locale]/(app)/members/*`, `apps/web/app/[locale]/(app)/roles/*`, `apps/web/app/[locale]/(app)/settings/security/*`, server actions colocated.

**Dependencies:** Phases 5 (+4 for invitation emails, +2 for the 2FA policy seam).

**Risks & edge cases:**
- Optimistic UI vs. server permission rejections — reconcile gracefully.
- Editing a role that members currently hold (effective-permission changes mid-session).
- Prevent removing/downgrading the **last owner**.
- Tightening org 2FA to `required` should not lock out current members without an enrollment grace path.

**Verification:** Manual: an admin manages members and roles end-to-end and toggles org 2FA enforcement; a non-permitted user cannot see or invoke these actions (UI hidden *and* server rejects); every member/role change produces an audit entry.

---

## Phase 8 — Super Admin app (`apps/admin`)

**Goal:** Cross-tenant operations dashboard: list orgs, suspend/reactivate, onboarding approvals, impersonation auditing, platform metrics, billing/seat oversight (stubbed until billing).

**Ordered tasks**
1. [plugin] Platform super-admin via Better Auth **admin plugin** (admin role, user listing/ban/**impersonate** primitives).
2. [build] Cross-tenant org list + detail. This is the **one sanctioned place that bypasses org-scoping** — gate it behind admin auth on a separately deployed app with its own cookie scope.
3. [build] **Suspend/reactivate org** — not built-in: add an org `status` column + enforcement (suspended org blocks member access at session check + DAL guard). Emits audit entries.
4. [build] **Onboarding approval queue** (thin, built on Phase 5): list/approve/reject **pending org-creation requests** — active only when the deployment runs in `invite-only-with-approval` mode.
5. [build] **Impersonation + admin-action auditing**: every admin impersonation and every org suspend/reactivate writes an **append-only audit entry**; include an optional read-only audit viewer.
6. [build] Platform metrics (org count, members, activity); **seat/billing oversight stubbed** until Phase 10/11.

**Files/dirs:** `apps/admin/app/*`, `packages/db/schema` (org `status`), `packages/db/dal/audit.ts` (admin events), `packages/auth` (admin checks), DAL guard for suspended orgs.

**Dependencies:** Phases 2, 5.

**Risks & edge cases:**
- Cross-tenant queries are deliberate scoping bypasses — they must be unreachable without admin auth; keep them out of the tenant DAL path.
- **Impersonation is high-risk**: it must *always* be audited, clearly time-bounded, and visibly attributed.
- The approval queue is only meaningful in approval mode; guard for the self-serve case.
- Separate app = separate session/cookie domain; ensure no privilege bleed from `apps/web`.
- Suspended-org enforcement must be airtight (member sessions immediately lose access).

**Verification:** Super admin lists all orgs, suspends one → that org's members are blocked app-wide; impersonating a user writes an audit entry; approving a queued org-creation request lets that org proceed (rejecting blocks it); a non-admin cannot reach `apps/admin` at all.

---

## Phase 9 — Blog (MDX) + marketing surface + RTL polish

**Goal:** In-repo MDX blog and marketing pages in `apps/web`, bilingual, plus the full RTL/Shadcn audit pass.

**Ordered tasks**
1. [build] MDX pipeline in `apps/web` (content collection, App Router/RSC rendering), localized AR/EN content, RTL-correct article body.
2. [build] Marketing pages (landing/pricing placeholder) — bilingual.
3. [build] **Full RTL + Shadcn component audit**: sweep every shared component for physical-direction bugs, icon mirroring, and AR typography. SEO: per-locale metadata, sitemap, `hreflang`.

**Files/dirs:** `apps/web/app/[locale]/(marketing)/*`, `apps/web/content/blog/{en,ar}/*`, `packages/ui` fixes.

**Dependencies:** Phase 3 (i18n foundation).

**Risks & edge cases:** MDX + RSC pitfalls; localized content fallback when a post exists in only one language; `hreflang` correctness.

**Verification:** Blog renders in both locales with correct RTL; Lighthouse/SEO metadata present; manual RTL audit checklist signed off.

---

## Phase 10 — Payments seam (no gateway) — flat/tiered per-org model

**Goal:** A `PaymentProvider` interface + billing-readiness data model so adding MyFatoorah later is additive, not a rewrite. **Seat model is locked: flat/tiered per-org plan.** Currency modeled correctly from day one.

**Ordered tasks**
1. [build] `PaymentProvider` interface (create-subscription, cancel, webhook-handle, etc.) with a **no-op/stub implementation**.
2. [build] Billing data model: `plan`/**tier** + `subscription`, modeling a **flat/tiered per-org plan**. The "seat-count source of truth" is the **org's plan tier and its limits** (e.g., a member cap per tier) — not per-seat metering. Org-scoped.
3. [build] **Money modeling**: store as **integer minor units (fils)**, explicit `currency` column (KWD), 3-decimal formatting helpers; never floats. Small shared money util.
4. [build] **Tier-limit enforcement seam**: a single place to check tier limits (e.g., block inviting past a tier's member cap). Wired now; the enforcement itself can be a no-op until billing lands.

**Files/dirs:** `packages/payments/{provider.ts,stub.ts}` (or `packages/billing`), `packages/db/schema/billing.ts`, shared money helper.

**Dependencies:** Phases 2, 5.

**Risks & edge cases:**
- Modeling tier limits (member cap per tier) and where they're enforced (invite/seat-add paths).
- Proration behavior on tier up/downgrade (resolve when billing lands).
- Currency rounding/formatting bugs if anyone uses 2-decimal assumptions.

**Verification:** Type-check passes; a unit test asserts fils↔display formatting; the stub provider returns "not implemented" cleanly; a subscription row referencing a tier is creatable and org-scoped, and the tier carries its limits.

---

## Phase 11 — [Deferred backlog] Billing implementation (flat/tiered per-org)

**Goal:** Real billing for the **locked flat/tiered per-org model**.

**Ordered tasks (deferred):** Implement **MyFatoorah** (KNET + cards, KWD) behind `PaymentProvider` → **webhooks** (idempotent) → **tier-limit enforcement** (e.g., enforce the per-tier member cap; handle up/downgrade + proration) → **receipts email** (Phase 4 pipeline). Also deferred: Passkeys (Better Auth passkey plugin), full Vitest/Playwright suite (the cross-tenant isolation test is already automated in Phase 5 and stays in CI).

**Dependencies:** Phase 10.

**Risks & edge cases:** webhook idempotency/replay, KNET-specific flows, **proration on tier change**, currency correctness end-to-end.

**Verification:** Sandbox payment completes; webhook updates the subscription idempotently; receipt email sent; tier limits enforced (e.g., member cap blocks over-provisioning).

---

## Earliest demoable milestone

**Phase 5** is the first working **multi-tenant login + org + role-gated page**: a user signs in (with configurable 2FA), creates an org (or enters the approval queue, per onboarding mode), invites a teammate, assigns a custom role, and a permission-gated page is visible to one role and 403 to another — with a cross-tenant probe **(now an automated CI test)** proving isolation and audit rows recording the changes. Phases 1–4 are necessary scaffolding (repo, DB/auth+2FA, localized shell, email) that converge here.

---

## Cross-cutting concerns

- **Tenancy enforcement.** Single DAL is the *only* raw-DB importer; auto-scopes every query to `session.activeOrganizationId`. Active org + permissions resolved server-side from the session, never from client input (IDOR defense). The DAL is also the **audit hook point**. Optional RLS (Phase 6) is a backstop, not the primary control. The *only* sanctioned scope-bypass is the super-admin app (Phase 8), tightly gated. The Phase 5 **automated isolation test** runs in CI to catch DAL-bypass regressions.
- **Audit logging.** Append-only, who/what/when, wired at the DAL: covers **data access, exports, role changes, member changes, and admin impersonation** (Phase 8). Tenant-scoped audit for org events + platform-scoped audit for admin events. Immutability enforced via grants (backed by RLS in Phase 6); PII minimized; writes never silently dropped.
- **Configurable policies (no hard-coding).** **2FA enforcement** (`off`/`optional`/`required`) and **onboarding mode** (`self-serve` vs. `invite-only-with-approval`) are resolved from config — deployment-level defaults with per-org overrides where applicable — keeping the core domain-agnostic and re-deployable across products.
- **i18n/RTL.** next-intl locale-prefixed routing established before feature UI; `dir`/`lang` per locale; CSS logical properties + Tailwind RTL variants; catalog-key parity check; full Shadcn RTL audit in Phase 9. Every user-facing string bilingual.
- **Payments seam.** Everything behind `PaymentProvider` (one-module swap). Seat model locked to **flat/tiered per-org**; seat-count source of truth is the org's plan tier. Money always integer fils + explicit KWD currency, 3-decimal formatting — modeled from Phase 10 even though the gateway is deferred.
- **Security.** Better Auth sessions; configurable 2FA; coarse middleware gate + fine-grained server-action `hasPermission`; RBAC re-checked server-side every action; optional RLS; append-only audit; separate admin app cookie scope; suspended-org enforcement at session + DAL.
- **CI / preview DBs.** Minimal CI = `lint + typecheck + build + smoke test` per app **plus the automated cross-tenant isolation test** (Phase 5) — the full Vitest/Playwright suite stays deferred, but isolation is not. Neon↔Vercel branch DB per PR; migrations on the direct URL, runtime on the pooled URL.

---

## Sequencing rationale

Foundation before features: tooling (1) → DB/auth backend incl. **2FA** (2) must exist before any UI. **i18n/RTL (3) precedes feature UI** because locale routing rewrites the URL tree and `dir`/logical-CSS touches every component — retrofitting later is the costliest mistake here. **Email (4) precedes orgs (5)** because invitations and verification need a sender. The **org/RBAC/DAL slice (5)** is the architectural core and the first demo, and it now absorbs the cross-cutting **audit log**, the **pluggable onboarding mode**, the **per-org 2FA override**, and the **automated isolation test** because all four bind to the DAL/org context created here. **RLS (6)** hardens the tenancy and the audit immutability that (5) established. **Member UI (7)** is pure consumption of (5), plus the org 2FA toggle. **Admin (8)** needs orgs to exist to manage them, and is where impersonation auditing and the onboarding approval queue land. **Blog/RTL-polish (9)** is independent and parallelizable. **Payments seam (10)** is deliberately late and additive; with the seat model **locked to flat/tiered per-org**, **billing (11)** is gated only on implementation, not an open decision.

---

## Open questions

1. **RLS scope for v1.** Adopted the prompt's default: **lightweight RLS on the most sensitive tables (Phase 6), app-layer scoping everywhere.** Confirm whether to expand RLS coverage or defer Phase 6 entirely to backlog. *(The seat model is now resolved — flat/tiered per-org — and removed from this list.)*

---

## Critical path (one paragraph)

The critical path runs **monorepo/tooling → DB + Better Auth core (incl. configurable 2FA) → i18n/RTL foundation → email pipeline → the org/invitation/RBAC/DAL slice**, which is where multi-tenancy becomes real and the product first demos (Phase 5). That slice is now hardened in-phase with **append-only audit logging at the DAL**, a **pluggable onboarding mode**, a **per-org 2FA enforcement override**, and — critically — an **automated cross-tenant isolation test that runs in CI** to guard the #1 risk. Everything before Phase 5 is enabling scaffolding sequenced to avoid retrofits (especially pulling i18n and email earlier); everything after it — RLS hardening, member UI, super admin (impersonation auditing + onboarding approvals), blog — consumes or hardens that core and can partly parallelize. Payments stay behind a `PaymentProvider` seam with a currency-correct, **flat/tiered per-org** billing model (seat model now locked), so full billing is gated only on implementation. The single largest risk remains a **tenancy leak via DAL bypass**, so the DAL-as-sole-DB-importer boundary and server-side permission re-checks are enforced mechanically *and* regression-guarded by the Phase 5 automated test.

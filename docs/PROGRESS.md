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
- GitHub: https://github.com/progtarek/sword (private, `main`).
- Vercel (each app = its own project, Root Directory = the app, deployed from monorepo root):
  - web → https://sword-web.vercel.app
  - admin → https://sword-admin-seven.vercel.app (the `sword-admin` auto-alias was globally taken, so Vercel assigned `-seven`).
- Both verified live: `GET /` → 200, `GET /api/health` → `{"status":"ok",...}`.

## Phase 2 — DB + Better Auth core (incl. configurable 2FA) ⬜ ← NEXT
## Phase 3 — i18n/RTL foundation + app shell ⬜
## Phase 4 — Email foundation (React Email + Resend) ⬜
## Phase 5 — Orgs, invitations, RBAC + DAL (+ audit, onboarding, automated isolation test) ⬜ ⭐ earliest demo
## Phase 6 — RLS hardening ⬜
## Phase 7 — Member management UI ⬜
## Phase 8 — Super Admin app ⬜
## Phase 9 — Blog (MDX) + marketing + RTL polish ⬜
## Phase 10 — Payments seam (flat/tiered per-org) ⬜
## Phase 11 — Billing implementation (deferred) ⬜

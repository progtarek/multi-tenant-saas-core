# 0001 — Foundation decisions (build base, auth, tooling)

Date: 2026-06-19

## Context
The repo already contained `__portal/` — the Ixartz SaaS Boilerplate (Next 16 + Clerk, with an uncommitted next-auth migration WIP). This conflicted with the locked roadmap (build from scratch, Better Auth, Turborepo monorepo) on three counts: boilerplate-vs-scratch, Clerk/next-auth-vs-Better-Auth, single-app-vs-monorepo. The conflict was surfaced and the user chose the direction.

## Decisions
1. **Build base = fresh per roadmap.** New Turborepo from scratch at the repo root; `__portal/` kept as reference only (gitignored, never modified). _[user-confirmed]_
2. **Auth = Better Auth** (self-hosted, free; organization + admin + twoFactor). Not Clerk, not next-auth. _[user-confirmed]_
3. **Tailwind v4 (CSS-first)** to match the machine ecosystem (versions mined from `__portal`). Shared theme lives in `packages/ui/src/theme.css`; no JS preset in `packages/config`. Supersedes the roadmap's "tailwind preset in packages/config" wording.
4. **Tooling:** pnpm 9.15 via corepack (root `packageManager` field — required because a parent `~/package.json` pins yarn); turbo 2; package scope `@sword/*`; Node 22 (`.nvmrc`). Internal packages ship as source (transpiled by apps), no build step.

## Consequences / Status
- Phase 1 implemented and verified green (typecheck/lint/test/build).
- Future phases follow `saas-roadmap.md` order; conventions captured in `CLAUDE.md`.

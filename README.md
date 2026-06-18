# Sword — Multi-Tenant B2B SaaS Core

Reusable, domain-agnostic multi-tenant SaaS core. Built fresh per [`saas-roadmap.md`](saas-roadmap.md).

- **Repo:** Turborepo + pnpm workspaces
- **Framework:** Next.js (App Router), TypeScript strict
- **UI:** Tailwind CSS v4 + Shadcn UI (shared theme in `packages/ui`)
- **Auth:** Better Auth (Phase 2) — organization + admin + twoFactor plugins
- **DB/ORM:** Neon (Postgres) + Drizzle (Phase 2)

## Live deployments

- **web** → https://sword-web.vercel.app
- **admin** → https://sword-admin-seven.vercel.app

Each app is its own Vercel project with Root Directory set to the app; deploys build from the monorepo root (pnpm workspace + turbo).

## Layout

```
apps/
  web/        # tenant-facing app
  admin/      # super-admin dashboard
packages/
  config/     # shared tsconfig, eslint, env fragments (T3 Env)
  ui/         # Shadcn components, shared Tailwind v4 theme
```

## Commands

```bash
pnpm install
pnpm dev          # run all apps
pnpm build        # build all
pnpm lint
pnpm typecheck
pnpm test         # includes per-app health smoke test
```

## Project docs

- Roadmap: [`saas-roadmap.md`](saas-roadmap.md)
- Phase status: [`docs/PROGRESS.md`](docs/PROGRESS.md)
- Session history (auto-recorded): `docs/history/`
- Decisions log: `docs/decisions/`

> `__portal/` is a separate reference app (Ixartz SaaS Boilerplate) — kept for reference only, not part of this monorepo.

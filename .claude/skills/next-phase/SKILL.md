---
name: next-phase
description: Build the next phase of the SaaS Core SaaS core from the roadmap. Use when the user says "build the next phase", "continue the build", "start phase N", or wants to implement the next step of saas-roadmap.md. Reads the roadmap + docs/PROGRESS.md, implements the next unstarted phase honoring locked conventions, verifies green, and updates progress.
---

# Build the next roadmap phase

1. Read `saas-roadmap.md` and `docs/PROGRESS.md`. Identify the next unstarted (⬜) phase — or the specific phase the user named.
2. Read `CLAUDE.md` and honor every locked convention: TS strict; Better Auth (not Clerk/next-auth); Tailwind v4 shared theme in `packages/ui`; tenancy via a DAL that is the sole raw-DB importer; money as integer fils (KWD); bilingual AR/EN + RTL; configurable 2FA + onboarding mode; Neon direct/pooled URL split; `@core/*` scope; internal packages shipped as source.
3. Implement ONLY that phase's tasks (tagged `[plugin]`/`[config]`/`[build]` in the roadmap). Do not jump ahead. Keep `__portal/` untouched (reference only).
4. Verify with the full gate from the repo root: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. Fix until green (use `--force` to bypass turbo cache when shared config changed).
5. Update `docs/PROGRESS.md` (mark the phase ✅ with what was delivered + the verification result). If a non-obvious call was made, record it with `/log-decision`.
6. Summarize what was built, how it was verified, and what the next phase is.

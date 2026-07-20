# 0002 — Relocate the monorepo into platform/ (its own git repo)

Date: 2026-06-19

## Context
Phase 1 was initially scaffolded flat into the `saas-core/` working directory, mixing the monorepo with pre-existing planning material (`Architecture/`, `Branding/`, `Dashboard/`, `Raw Data/`, the requirements workbook) and a reference app. The user asked to relocate the build into its own folder with its own git repo.

## Decision
- Moved the entire build (`apps/`, `packages/`, `docs/`, `.github/`, `.claude/`, root config, `saas-roadmap.md`, `CLAUDE.md`) into `saas-core/platform/`, which is now its own git repo on `main`.
- Planning material remains at the `saas-core/` root, outside this repo.
- Removed the throwaway root-level git repo created during the flat scaffold.

## Consequences / Status
- The project root is now `saas-core/platform/`. Run Claude Code from here so `.claude/` (history hook + skills) binds to this folder.
- Move verified green: reinstall + `turbo build` both apps.

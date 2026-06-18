---
name: log-decision
description: Record an architectural decision to the local decisions log (docs/decisions/). Use when a non-obvious technical or product call is made and should be remembered for later — "log this decision", "record an ADR", "note why we chose X".
---

# Log a decision (ADR)

1. List `docs/decisions/` and choose the next zero-padded number (0001, 0002, …).
2. Create `docs/decisions/NNNN-short-slug.md` with: **Context** (what forced the call), **Decision** (what was chosen, mark `[user-confirmed]` if applicable), **Consequences/Status**. Keep it tight; convert relative dates to absolute.
3. If the decision changes how future work proceeds, also reflect it in `CLAUDE.md` and/or `docs/PROGRESS.md`.

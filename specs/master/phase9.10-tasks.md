# Phase 9.10 Tasks — Historical Full Stage Chain Runtime Closure

## PHASE9.10-1 — Capture historical full-chain validation baseline

### Acceptance

- `phase9.10-validation.md` records the clean validation project, authored artifact surfaces, close command sequence, observed stage health values, and Markdown immutability check.
- The baseline distinguishes real LLM-authored artifacts from runtime-written SQLite projections.

## PHASE9.10-2 — Add chain summary read model

### Acceptance

- A read model can list every stage in order with status/health, accepted ref/hash, collaboration contract ref/status, handoff ref, and blocking reason when unavailable.
- The read model derives from SQLite projections plus refs/hashes and does not read runtime-authored Markdown bodies.
- Partial chains are reported as partial; missing or stale upstream truth prevents downstream ready claims.

## PHASE9.10-3 — Harden CLI close output consistency

### Acceptance

- `sdd <stage> close --json|--compact-json` returns a stable contract shape for all close stages.
- `sdd do task <task_id> --json|--compact-json` exposes equivalent accepted evidence and next-stage readiness for the task-boundary stage.
- New happy-path output avoids `.sdd/runs/<branch>/evidence/artifacts`, `artifacts/*.md`, and `.sdd/runs` Markdown semantics.

## PHASE9.10-4 — Add Markdown immutability regression

### Acceptance

- A regression or validation script snapshots Markdown file paths and SHA-256 hashes, re-runs close sequence, and asserts no Markdown file set/hash diff.
- SQLite may change runtime projections/events; Markdown must not.

## PHASE9.10-5 — Validate full-chain replay

### Acceptance

- Clean historical full-chain replay closes `spec`, `plan`, `tasks`, `verifies`, `do`, `test`, `goal-verify`, `sync-back`, and `ship` to expected health values; Phase 9.15 owns active 8-stage replay.
- Every stage has a validated collaboration contract.
- Ship reaches `ship_ready` with no downstream handoff.

## PHASE9.10-6 — Update docs and projection guidance

### Acceptance

- Phase index/status docs include Phase 9.10 as the historical full-stage chain integration baseline.
- Instruction/adapter guidance keeps stage-local automation and inter-stage manual routing separate.
- Docs do not describe runtime as Markdown author or legacy artifact writer.

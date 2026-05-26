# Phase 8.12 Plan — Latest Eligible Run and Task-centric Evidence Read Model

## Implementation strategy

1. Extract a latest eligible selector that returns selected/candidate/rejected runs with structured compatibility reasons.
2. Formalize document compatibility classes and derive existing stale text from structured compatibility.
3. Build a task evidence view over canonical runtime tables and payload metadata.
4. Add Evidence Lookup / FTS-lite metadata query helpers and CLI/renderer visibility where appropriate.
5. Wire status, run inspect, sync-back inspect, and doctor to the shared selector/read model.

## Likely files

- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/workflow-state/latest-eligible-run.ts`
- `packages/core/src/run-state/task-evidence.ts`
- `packages/core/src/evidence/lookup.ts`
- `packages/core/src/status/project-status.ts`
- `packages/core/src/run-state/inspect-run.ts`
- `packages/core/src/sync-back/inspect.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/commands/cli-regression.test.ts`

## Evidence Lookup boundary

- Query only metadata, titles, summaries, short excerpts, logical refs, roles, task/run ids, status, and kinds.
- Do not index full raw payload bodies in Phase 8.12.
- Do not use search hits as PASS, verify, or sync-back authority.

## Validation plan

- Unit tests for selector compatibility and ordering.
- Task evidence view tests over canonical runtime rows.
- Evidence Lookup tests for active/candidate/rejected/superseded filters.
- CLI regression for status/run inspect/sync-back inspect output shape.

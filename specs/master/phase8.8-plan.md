# Phase 8.8 Plan — Sync-back Capability Gate

## Implementation strategy

1. Extend sync-back inspection with capability readiness summary.
2. Keep apply policy strict: only accepted runtime evidence can write task completion.
3. Convert expected policy blockers into structured Why/Next output.
4. Change post-apply next action to return to workflow status/next intent unless full branch readiness is explicitly known.

## Likely files

- `packages/core/src/sync-back/inspect.ts`
- `packages/core/src/sync-back/apply.ts`
- `packages/core/src/sync-back.ts`
- `packages/core/src/orchestration/runtime.ts`
- `packages/cli/src/commands/sync-back.ts`
- `packages/cli/src/renderers/workflow.ts`

## Validation plan

- sync-back tests for missing/accepted/quarantined capability evidence
- CLI regression for blocked apply Why/Next and post-apply next action

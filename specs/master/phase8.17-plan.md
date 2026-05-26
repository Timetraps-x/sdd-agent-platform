# Phase 8.17 Plan — Validation / Test / Review Gate Separation

## Implementation strategy

1. Refactor test runtime so `verify.md` is a strict input and missing/stale/invalid contracts block normal full workflow.
2. Add validation wave planning from task and verify contracts, including one-task wrapper behavior for existing `sdd test task` flows.
3. Add validation wave run and validation environment session records to runtime SQLite.
4. Map validation artifacts and command outputs into `AcceptanceEvidenceMap` by task and acceptance refs.
5. Connect advisory evidence-sufficiency outputs to workflow-gate input without granting final authority.
6. Wire review gates to consume fan-in evidence, durable gaps, validation runs, and workflow gate packets.
7. Update CLI/help/docs to show task/wave validation behavior and explicit recovery path for verify contract repair.

## Likely files

- `packages/core/src/verification/test-runtime.ts`
- `packages/core/src/verification/validation-wave.ts`
- `packages/core/src/verification/verify-contract.ts`
- `packages/core/src/workflow-gate/evidence-packet.ts`
- `packages/core/src/workflow-gate/policy.ts`
- `packages/core/src/storage/runtime-store.ts`
- `packages/core/src/run-state/task-evidence.ts`
- `packages/cli/src/commands/test.ts`
- `packages/cli/src/help.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/commands/cli-regression.test.ts`

## Compatibility strategy

- Preserve `sdd test task` as a compatibility command by treating it as a one-task wave.
- Keep explicit recovery/diagnostic commands for verify contract repair; do not hide mutation inside `/sdd:test`.
- Existing single-task test records remain readable; new validation wave records provide richer mapping.
- Environment session reuse starts as runtime evidence/orchestration metadata before deeper process pooling.

## Validation plan

- Test-runtime regressions for strict `verify.md` behavior.
- Validation wave tests for multi-task grouping, session reuse records, and evidence mapping.
- Gate tests proving validation PASS does not bypass workflow-gate policy.
- CLI regression for help and output shape.

# Phase 8.17 Validation — Validation / Test / Review Gate Separation

## Status

COMPLETED — Phase 8.17 validation/test/review gate separation is implemented and validated after post-review alignment.

## Required validation layers

### 1. Strict verify consumption

Expected coverage:

- missing `verify.md` blocks normal full workflow.
- stale `verify.md` blocks normal full workflow.
- explicit recovery/diagnostic path is visible.

### 2. Validation waves

Expected coverage:

- one-task `sdd test task` maps to a validation wave wrapper.
- multi-task validation wave records grouped task execution.
- validation environment session reuse is recorded or explicit fallback is emitted.

### 3. Acceptance evidence mapping

Expected coverage:

- command output, artifacts, logs, and screenshots can map to task ids and acceptance refs.
- evidence sufficiency advisor cannot independently PASS.

### 4. Review gate separation

Expected coverage:

- validation PASS does not write task completion into `tasks.md`.
- final review/gate status comes from `WorkflowGateDecision`.

## Alignment closure

- Validation-wave gate scope represents the whole wave through `waveRunId`, task ids, run ids, and aggregate evidence refs.
- A concrete `review_gate` runtime entry records final review-gate status through `WorkflowGateDecision` and consumes workflow evidence inputs.

## Commands

```powershell
node --test --import tsx packages/core/src/verification/test-runtime.test.ts
node --test --import tsx packages/core/src/verification/validation-wave.test.ts
node --test --import tsx packages/core/src/verification/review-gate.test.ts
node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
node --test --import tsx packages/core/src/storage/runtime-store.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run typecheck
```

## Executed validation — 2026-05-22

```powershell
node --test --import tsx packages/core/src/config/init-project.test.ts packages/core/src/planning/task-graph.test.ts packages/core/src/planning/wave-plan.test.ts packages/core/src/router/route-sdd-task.test.ts packages/core/src/execution/background-executor.test.ts packages/core/src/execution/resident-worker.test.ts packages/core/src/execution/wave-executor.test.ts packages/core/src/governance/policy.test.ts
node --test --import tsx packages/core/src/sync-back/sync-back.test.ts packages/core/src/verification/single-task-loop.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run typecheck
npm test
```

Results:

- execution/planning/router/governance focused regression: 42/42 PASS.
- sync-back and single-task-loop focused regression: 22/22 PASS.
- CLI regression: 40/40 PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

Coverage notes:

- `verify.md` is generated/refreshed at the `/sdd:tasks` boundary, not by `/sdd:test`.
- validation wave evidence flows into workflow gates with whole-wave scope.
- review gate status is persisted as a runtime `WorkflowGateDecision` rather than a role/subagent assertion.

## Completion rule

Phase 8.17 passes because `/sdd:test` is a strict verification-contract consumer and validation wave evidence flows into workflow gates without mutating task contracts.

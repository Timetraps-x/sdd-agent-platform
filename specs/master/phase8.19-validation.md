# Phase 8.19 Validation — Tasks / Do / Test Sequential Accumulation and Batch Validation Orchestration

## Status

COMPLETED — Phase 8.19 sequential accumulate `/sdd:do`, verify-driven `sdd test batch`, batch/wave validation, workflow next-intent, and deferred repair boundaries are implemented and validated.

## Required validation layers

### 1. Task contract parsing

Expected coverage:

- `change_surface`, `implementation_wave`, `validation_batch`, `validation_timing`, and `requires_verify_before_next` parse correctly.
- `validation_timing=batch_end|wave_end` without validation grouping is a contract gap.
- frontend-only/JSP-only task cannot declare Maven/Gradle backend build validation.
- contract hash changes when grouping/timing fields change.

### 2. Verify contract generation

Expected coverage:

- `verify.md` includes validation batches/waves.
- `verify.md` binds to current `based_on_tasks_contract_hash`.
- stale/missing/invalid verify still blocks `/sdd:test` without regeneration.
- verify generation remains owned by tasks stage / verification-designer.

### 3. Sequential accumulate do

Expected coverage:

- low-risk batchable task can end as implemented pending validation.
- status recommends next safe `/sdd:do` while batch implementation remains incomplete.
- status recommends `/sdd:test` wave/batch once batch implementation is ready.
- `requires_verify_before_next` blocks downstream implementation until validation/gate pass.
- dependency readiness differentiates implementation dependency and verification dependency.

### 4. Batch / wave validation

Expected coverage:

- `sdd test task` remains compatible and explains batch routing.
- `sdd test wave` validates the selected batch/wave scope.
- environment session and validation wave run are recorded.
- evidence maps to `taskId + acceptanceRef`.
- whole-wave `WorkflowGateDecision` includes all scoped tasks/runs/evidence refs.
- validation PASS does not mutate `tasks.md` and does not recommend `/sdd:syncback`.

### 5. Deferred failure repair boundary

Expected coverage:

- failed validation is visible as validation failed/blocked without marking tasks completed.
- failure repair flow is not silently invoked.
- repair routing is documented as pending follow-up work.

## Commands

```powershell
node --test --import tsx packages/core/src/sdd-docs/task-parser.test.ts
node --test --import tsx packages/core/src/verification/verify-contract.test.ts packages/core/src/verification/validation-wave.test.ts
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts packages/core/src/verification/single-task-loop.test.ts
node --test --import tsx packages/core/src/verification/test-runtime.test.ts packages/core/src/workflow-gate/hard-checks.test.ts packages/core/src/workflow-gate/policy.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run typecheck
npm test
```

## Executed validation — 2026-05-22

```powershell
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
node --test --import tsx packages/core/src/sync-back/sync-back.test.ts packages/core/src/verification/test-runtime.test.ts packages/core/src/router/route-sdd-task.test.ts
node --test --import tsx packages/core/src/workflow-state/dependencies.test.ts packages/core/src/workflow-state/resolve.test.ts packages/core/src/verification/test-runtime.test.ts packages/core/src/sync-back/sync-back.test.ts packages/core/src/router/route-sdd-task.test.ts
npm run typecheck
npm test
& "$env:TEMP\sdd-temp-eval-phase8.ps1" -Scenario "8.13-8.14"
& "$env:TEMP\sdd-temp-eval-phase8.ps1" -Scenario "8.15-8.16"
& "$env:TEMP\sdd-temp-eval-phase8.ps1" -Scenario "8.17-8.18"
& "$env:TEMP\sdd-temp-eval-phase8.ps1" -Scenario "8.19"
```

Results:

- Full CLI regression: PASS, 41/41.
- Focused dependency/routing/test-runtime/sync-back suite: PASS, 48/48.
- `npm run typecheck`: PASS.
- Full test suite: PASS, 323/323.
- Temp-sdd Phase 8.13/8.14 eval: PASS — missing verify blocks test without authoring verify; stale verify inspect returns WARN without mutation.
- Temp-sdd Phase 8.15/8.16 eval: PASS — governance allow/confirm decisions are surfaced with policy evidence.
- Temp-sdd Phase 8.17/8.18 eval: PASS — wave validation records acceptance maps and PASS workflow gate scope.
- Temp-sdd Phase 8.19 eval: PASS — batchable `sdd test task` routes to batch, explicit `sdd test batch` passes, and command override remains single-task compatible.

Validation notes:

- `writeVerifyContract` upgrades existing bound verify documents that predate the Phase 8.19 `verification_batches` plan, while still preserving current bound batch-plan documents without `--force`.
- Dependency blockers now use strict verification semantics when a downstream task depends on unverified upstream work; route/test/sync-back surfaces point to `sdd test task <dependency>` instead of sync-back completion.
- `sdd verifies inspect` now points to the task/batch/wave test boundary rather than implying task-only validation.
- Test failure repair remains deferred; failed/blocked validation is represented in runtime state and does not silently invoke repair automation.

## Real-case validation candidates

### Case A: JSP/frontend-only sequential accumulate

- Tasks: several JSP/static copy/image/style updates in one implementation wave.
- Expected: `/sdd:do` progresses task-by-task without Maven validation after each task.
- Expected: batch/wave validation starts app/browser once and maps evidence back to each task AC.

### Case B: Mixed wave with verify-before-next blocker

- Tasks: T1 backend contract change, T2/T3 UI updates depending on T1 behavior.
- Expected: T1 requires task-end validation before T2/T3 can proceed if dependency mode requires verified behavior.

### Case C: Existing single-task compatibility

- Task: ordinary single task with `validation_timing=task_end`.
- Expected: `sdd test task` behavior remains compatible.

### Case D: Stale verify contract

- Mutate task grouping/timing after verify generation.
- Expected: `/sdd:test` blocks stale verify and sends user back to `/sdd:tasks` / explicit verify refresh path.

## Completion rule

Phase 8.19 passes only when sequential accumulate do, batch/wave validation, verify contract binding, whole-wave workflow gate scope, CLI UX, and Phase 8.3-8.18 regression-sensitive tests all pass. Test failure repair remains explicitly deferred and must not be silently implemented as part of this phase.

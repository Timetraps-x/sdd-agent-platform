# Phase 8.16 Validation — Hybrid Workflow Gate Runtime

## Status

COMPLETED — Phase 8.16 hybrid workflow gate runtime is implemented and validated after post-review alignment.

## Required validation layers

### 1. Deterministic hard checks

Expected coverage:

- schema, missing/stale docs, contract mismatch, blocked/failed/archived run, latest eligible rejection, missing payload, digest drift, missing artifact, validation failure, dependency blocker, authority violation, and sync-back divergence checks produce stable codes.
- hard BLOCKED cannot be downgraded by advisory input.

### 2. Advisor consumption

Expected coverage:

- advisor assessments are parsed as advisory policy input.
- high concern escalates according to policy.
- invalid or low-confidence advisor output does not create false PASS.

### 3. Gate decision persistence and UX

Expected coverage:

- `WorkflowGateDecision` persists input hash, hard blocks, advisor summary, final status, and next actions.
- status, doctor, task evidence view, test, sync-back, and ship consume the same decision.

## Alignment closure

- `verify.md` is part of workflow gate missing-document hard checks, matching `/sdd:test` verify-contract strictness.
- Schema health is represented in workflow gate packets and hard-check behavior rather than only as a code name.
- Advisor validity and confidence are consumed by runtime policy: invalid/high concern escalates, low confidence warns, and none can produce false PASS over hard blocks.

## Commands

```powershell
node --test --import tsx packages/core/src/workflow-gate/hard-checks.test.ts
node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
node --test --import tsx packages/core/src/storage/runtime-store.test.ts
node --test --import tsx packages/core/src/verification/test-runtime.test.ts
node --test --import tsx packages/core/src/sync-back/sync-back.test.ts
node --test --import tsx packages/core/src/doctor/doctor.test.ts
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

- deterministic `WorkflowGateDecision` remains final authority for test/sync-back/ship/stage-transition style gates.
- missing or stale verify contracts surface as hard gate blockers where appropriate.
- hard blocks are monotonic and cannot be downgraded by advisor, agent, team, or subagent output.

## Completion rule

Phase 8.16 passes because final workflow-gate status is produced by runtime policy synthesis and cannot be overridden by LLM, agent, or subagent output.

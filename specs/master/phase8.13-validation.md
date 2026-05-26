# Phase 8.13 Validation — Workflow Document Ownership and UX Repartition

## Status

COMPLETED — Phase 8.13 workflow document ownership and UX repartition are implemented and validated.

## Required validation layers

### 1. Projection and help UX

Expected coverage:

- `/sdd:syncback` is not projected as normal happy path.
- `sdd sync-back inspect|apply` remains available and documented as diagnostic/recovery/replay.
- CLI help separates common workflow from diagnostic commands.

### 2. `/sdd:test` verify safety

Expected coverage:

- missing `verify.md` blocks in full workflow.
- stale `verify.md` blocks in full workflow.
- invalid author role or independence metadata blocks.
- explicit compatibility/recovery path is visible and not silent.

### 3. Documentation and instruction consistency

Expected coverage:

- `/sdd:tasks` ownership includes `tasks.md`, `verify.md`, waves, and gates.
- `/sdd:test` consumes verification contract and does not author it in normal flow.
- status next-intent does not recommend mechanical sync-back.

## Commands

```powershell
node --test --import tsx packages/core/src/verification/test-runtime.test.ts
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

- `/sdd:syncback` remains outside the normal happy path; low-level sync-back stays diagnostic/recovery/replay only.
- `/sdd:test` and execution flows consume `verify.md` and do not silently create or refresh it.
- starter and task fixtures now model `/sdd:tasks` ownership by explicitly refreshing `verify.md` when the task contract changes.

## Completion rule

Phase 8.13 passes because normal UX no longer requires mechanical `/sdd:syncback`, while low-level diagnostic sync-back/verify commands remain compatible.

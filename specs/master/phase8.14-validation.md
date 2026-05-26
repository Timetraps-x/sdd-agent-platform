# Phase 8.14 Validation — Semantic Hashes and Durable Gap Substrate

## Status

COMPLETED — Phase 8.14 semantic hashes and durable gap substrate are implemented and validated after post-review alignment.

## Required validation layers

### 1. Semantic contract hash stability

Expected coverage:

- formatting-only markdown changes do not alter `tasks_contract_hash`.
- generated/runtime-only fields do not alter `tasks_contract_hash`.
- acceptance refs, affected files, dependencies, risk, validation, artifacts, waves, or gates alter `tasks_contract_hash`.

### 2. Verify contract stale behavior

Expected coverage:

- `verify.md` records `based_on_tasks_contract_hash`.
- stale verify blocks when task contract changes.
- doc-only drift remains diagnostic/soft according to compatibility policy.

### 3. Durable gap lifecycle

Expected coverage:

- gaps are persisted in runtime SQLite.
- status/doctor/task evidence view can query and explain gaps.
- agent/team/LLM outputs cannot directly close terminal gap state.

## Alignment closure

- Missing `based_on_tasks_contract_hash` in `verify.md` is invalid/blocking for `/sdd:test`; `based_on_tasks_hash` remains diagnostic compatibility metadata.
- `tasks_contract_hash` now uses a semantic task-contract boundary rather than raw markdown churn.
- Durable workflow/test/gate gaps remain queryable through runtime-backed status, doctor, task evidence, and workflow-gate paths.

## Commands

```powershell
node --test --import tsx packages/core/src/sdd-docs/task-parser.test.ts
node --test --import tsx packages/core/src/verification/test-runtime.test.ts
node --test --import tsx packages/core/src/storage/runtime-store.test.ts
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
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

- legacy/unbound verify documents upgrade without `--force`; stale bound verify documents are preserved without silent refresh.
- initialized starter documents include a current verify contract binding so new projects do not begin with document gaps.
- fixture flows that rewrite `tasks.md` refresh `verify.md` with `force: true`, matching the explicit `/sdd:tasks` contract-freeze boundary.

## Completion rule

Phase 8.14 passes because semantic compatibility no longer depends on raw markdown hash churn and durable gaps are queryable runtime blockers instead of transient command output.

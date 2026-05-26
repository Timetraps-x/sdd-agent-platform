# Phase 8.12 Validation — Latest Eligible Run and Task-centric Evidence Read Model

## Status

PASS — targeted validation passed after implementation.

## Required validation layers

### 1. Latest eligible selector

Expected coverage:

- selected/candidate/rejected runs are returned with reasons.
- archived/failed/strict-stale/divergent runs are excluded from default apply eligibility.
- older compatible evidence can beat newer strict-stale evidence.

### 2. Document compatibility

Expected coverage:

- `compatible`, `soft_stale`, `strict_stale`, and `incompatible` are structured policy inputs.
- existing stale reason strings are derived output, not policy source.

### 3. Task evidence read model

Expected coverage:

- task evidence view includes latest eligible run, payload metadata, validation/test evidence, sync-back decision, agent/team/worker runtime activity, compatibility, and gaps.

### 4. Evidence Lookup / FTS-lite

Expected coverage:

- metadata filters locate active/candidate/rejected/superseded evidence.
- lookup output states it is retrieval memory, not gate truth.

## Commands

```powershell
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
node --test --import tsx packages/core/src/verification/single-task-loop.test.ts
node --test --import tsx packages/core/src/storage/runtime-store.test.ts
node --test --import tsx packages/core/src/sync-back/sync-back.test.ts
node --test --import tsx packages/core/src/doctor/doctor.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run typecheck
```

## Observed evidence

- `node --test --import tsx packages/core/src/workflow-state/resolve.test.ts` — PASS (7 tests).
- `node --test --import tsx packages/core/src/verification/single-task-loop.test.ts` — PASS (4 tests).
- `node --test --import tsx packages/core/src/storage/runtime-store.test.ts` — PASS (3 tests).
- `node --test --import tsx packages/core/src/sync-back/sync-back.test.ts` — PASS (16 tests).
- `node --test --import tsx packages/core/src/doctor/doctor.test.ts` — PASS (19 tests).
- `node --test --import tsx packages/cli/src/commands/cli-regression.test.ts` — PASS (39 tests).
- `npm run typecheck` — PASS.

## Completion rule

Phase 8.12 can pass only when status, sync-back inspect/apply, run inspect, and doctor consume one task-centric evidence selection model instead of independently guessing latest runtime evidence.

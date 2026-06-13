# Phase 8.11 Validation — Workflow Memory Authority and Sync-back Canonicalization

## Status

PASS — targeted validation passed after implementation.

## Required validation layers

### 1. Runtime authority writes

Expected coverage:

- agent execution records write to SQLite.
- team session records write to SQLite.
- worker runtime records write to SQLite.
- no new per-run structured sidecar directories are created by new writes.

### 2. Legacy compatibility

Expected coverage:

- existing sidecar files can still be inspected or imported.
- fallback does not delete or rewrite legacy evidence.

### 3. Artifact payload identity

Expected coverage:

- stable logical refs remain available to tasks/verify contracts.
- physical payloads are unique, digest-backed, and mapped in SQLite.
- multiple payloads can exist while active accepted resolution is deterministic.

### 4. Sync-back canonical state

Expected coverage:

- `sync_back_decisions` stores current decision state.
- proposal markdown is treated as payload.
- apply blocks on drift/divergence/missing payload.

## Commands

```powershell
node --test --import tsx packages/core/src/storage/runtime-store.test.ts
node --test --import tsx packages/core/src/execution/resident-worker.test.ts
node --test --import tsx packages/core/src/sync-back/sync-back.test.ts
node --test --import tsx packages/core/src/doctor/doctor.test.ts
npm run typecheck
```

## Observed evidence

- `node --test --import tsx packages/core/src/storage/runtime-store.test.ts` — PASS (2 tests).
- `node --test --import tsx packages/core/src/execution/resident-worker.test.ts` — PASS (4 tests).
- `node --test --import tsx packages/core/src/sync-back/sync-back.test.ts` — PASS (16 tests).
- `node --test --import tsx packages/core/src/verification/goal-verify.test.ts` — PASS (6 tests).
- `node --test --import tsx packages/core/src/verification/single-task-loop.test.ts` — PASS (4 tests).
- `node --test --import tsx packages/core/src/verification/test-runtime.test.ts` — PASS (11 tests).
- `node --test --import tsx packages/core/src/doctor/doctor.test.ts` — PASS (19 tests).
- `npm run typecheck` — PASS.

## Completion rule

Phase 8.11 can pass only when SQLite is the write authority for structured workflow memory and sync-back apply cannot trust stale payload markdown over canonical runtime state.

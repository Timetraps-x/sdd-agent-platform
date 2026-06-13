# Phase 8.11 Tasks — Workflow Memory Authority and Sync-back Canonicalization

## PHASE8.11-1 — Add runtime memory authority schema

```sdd-task
id: PHASE8.11-1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
affected_files:
  - packages/core/src/storage/runtime-store.ts
validation:
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts
risk:
  - runtime-storage
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- SQLite can store/read/list agent executions, team sessions, worker runtimes, artifact payload metadata, and sync-back decisions.

## PHASE8.11-2 — Switch runtime records to SQLite-first

```sdd-task
id: PHASE8.11-2
status: pending
wave: 2
depends_on:
  - PHASE8.11-1
acceptance_refs:
  - AC-1
  - AC-2
affected_files:
  - packages/core/src/execution/agent-execution-records.ts
  - packages/core/src/execution/resident-worker.ts
  - packages/core/src/run-state/inspect-run.ts
validation:
  - node --test --import tsx packages/core/src/execution/resident-worker.test.ts
risk:
  - runtime-storage
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- New records use SQLite; legacy sidecar reads still work as fallback.

## PHASE8.11-3 — Canonicalize artifact payload metadata

```sdd-task
id: PHASE8.11-3
status: pending
wave: 3
depends_on:
  - PHASE8.11-1
acceptance_refs:
  - AC-3
  - AC-6
affected_files:
  - packages/core/src/run-state/artifacts.ts
  - packages/core/src/run-state/inspect-run.ts
validation:
  - node --test --import tsx packages/core/src/verification/goal-verify.test.ts
risk:
  - evidence
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Stable logical refs resolve to unique physical payloads without overwriting previous payloads.

## PHASE8.11-4 — Canonicalize sync-back decisions

```sdd-task
id: PHASE8.11-4
status: pending
wave: 4
depends_on:
  - PHASE8.11-1
  - PHASE8.11-3
acceptance_refs:
  - AC-4
  - AC-5
  - AC-6
affected_files:
  - packages/core/src/sync-back/inspect.ts
  - packages/core/src/sync-back/apply.ts
  - packages/core/src/doctor/checks/run-trust.ts
  - packages/cli/src/renderers/workflow.ts
validation:
  - node --test --import tsx packages/core/src/sync-back/sync-back.test.ts
  - node --test --import tsx packages/core/src/doctor/doctor.test.ts
risk:
  - workflow
  - evidence
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Sync-back apply is blocked by drift/divergence and inspect/doctor explains the canonical state.

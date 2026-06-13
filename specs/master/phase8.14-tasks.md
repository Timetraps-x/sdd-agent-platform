# Phase 8.14 Tasks — Semantic Hashes and Durable Gap Substrate

## PHASE8.14-1 — Add semantic contract hash helpers

```sdd-task
id: PHASE8.14-1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
affected_files:
  - packages/core/src/sdd-docs/document-hashes.ts
  - packages/core/src/sdd-docs/task-parser.ts
validation:
  - node --test --import tsx packages/core/src/sdd-docs/task-parser.test.ts
risk:
  - workflow-gate
  - compatibility
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Contract hash changes only for semantic contract changes and ignores formatting/runtime-only fields.

## PHASE8.14-2 — Bind verify contract to tasks contract hash

```sdd-task
id: PHASE8.14-2
status: pending
wave: 2
depends_on:
  - PHASE8.14-1
acceptance_refs:
  - AC-3
affected_files:
  - packages/core/src/verification/verify-contract.ts
  - packages/core/src/verification/test-runtime.ts
validation:
  - node --test --import tsx packages/core/src/verification/test-runtime.test.ts
risk:
  - workflow-gate
  - compatibility
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- `verify.md` inspection uses `based_on_tasks_contract_hash` as the default stale boundary.

## PHASE8.14-3 — Add durable gap runtime storage

```sdd-task
id: PHASE8.14-3
status: pending
wave: 3
depends_on:
  - PHASE8.14-1
acceptance_refs:
  - AC-5
  - AC-6
affected_files:
  - packages/core/src/storage/runtime-store.ts
  - packages/core/src/run-state/task-evidence.ts
validation:
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts
risk:
  - workflow-gate
  - runtime-storage
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Durable gaps can be recorded, queried, statused, and protected from direct agent/team terminal closure.

## PHASE8.14-4 — Wire semantic compatibility and gaps into UX

```sdd-task
id: PHASE8.14-4
status: pending
wave: 4
depends_on:
  - PHASE8.14-2
  - PHASE8.14-3
acceptance_refs:
  - AC-4
  - AC-5
affected_files:
  - packages/core/src/workflow-state/latest-eligible-run.ts
  - packages/core/src/workflow-state/resolve.ts
  - packages/core/src/doctor/doctor.ts
  - packages/cli/src/renderers/workflow.ts
  - packages/cli/src/commands/cli-regression.test.ts
validation:
  - node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
  - node --test --import tsx packages/core/src/doctor/doctor.test.ts
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
risk:
  - workflow-ux
  - compatibility
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Status, doctor, latest eligible output, and task evidence explain doc drift, semantic stale, and durable gaps consistently.

## PHASE8.14-A1 — Post-review strict contract hash and durable gap hardening

```sdd-task
id: PHASE8.14-A1
status: pending
wave: 5
depends_on:
  - PHASE8.14-4
acceptance_refs:
  - AC-3
  - AC-5
affected_files:
  - packages/core/src/verification/verify-contract.ts
  - packages/core/src/verification/test-runtime.ts
  - packages/core/src/sdd-docs/task-parser.ts
  - packages/core/src/sdd-docs/document-hashes.ts
  - packages/core/src/storage/runtime-store.ts
  - packages/core/src/workflow-state/resolve.ts
validation:
  - node --test --import tsx packages/core/src/verification/verify-contract.test.ts
  - node --test --import tsx packages/core/src/verification/test-runtime.test.ts
  - node --test --import tsx packages/core/src/sdd-docs/task-parser.test.ts
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts
risk:
  - workflow-gate
  - compatibility
  - runtime-storage
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Missing `based_on_tasks_contract_hash` in `verify.md` blocks `/sdd:test`; `based_on_tasks_hash` remains diagnostic only.
- Blocking workflow/test/gate gaps are persisted as durable runtime gaps without duplicate churn.
- `tasks_contract_hash` semantics are locked by tests or split from a diagnostic detail hash.
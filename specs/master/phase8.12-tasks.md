# Phase 8.12 Tasks — Latest Eligible Run and Task-centric Evidence Read Model

## PHASE8.12-1 — Add latest eligible run selector

```sdd-task
id: PHASE8.12-1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
  - AC-3
  - AC-4
affected_files:
  - packages/core/src/workflow-state/latest-eligible-run.ts
  - packages/core/src/workflow-state/resolve.ts
validation:
  - node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
risk:
  - workflow
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Selector returns selected, visible candidates, rejected candidates, compatibility class, and reasons.

## PHASE8.12-2 — Build task evidence view

```sdd-task
id: PHASE8.12-2
status: pending
wave: 2
depends_on:
  - PHASE8.12-1
acceptance_refs:
  - AC-5
affected_files:
  - packages/core/src/run-state/task-evidence.ts
  - packages/core/src/run-state/inspect-run.ts
  - packages/core/src/status/project-status.ts
validation:
  - node --test --import tsx packages/core/src/verification/single-task-loop.test.ts
risk:
  - evidence
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Task evidence view aggregates canonical runtime evidence, payload metadata, sync-back state, and gaps.

## PHASE8.12-3 — Add Evidence Lookup / FTS-lite metadata path

```sdd-task
id: PHASE8.12-3
status: pending
wave: 3
depends_on:
  - PHASE8.12-2
acceptance_refs:
  - AC-6
affected_files:
  - packages/core/src/evidence/lookup.ts
  - packages/core/src/storage/runtime-store.ts
validation:
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts
risk:
  - evidence
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Lookup can filter evidence metadata and resolve active/candidate/rejected/superseded payloads without becoming truth authority.

## PHASE8.12-4 — Wire workflow UX consumers

```sdd-task
id: PHASE8.12-4
status: pending
wave: 4
depends_on:
  - PHASE8.12-1
  - PHASE8.12-2
  - PHASE8.12-3
acceptance_refs:
  - AC-1
  - AC-7
affected_files:
  - packages/core/src/sync-back/inspect.ts
  - packages/core/src/doctor/doctor.ts
  - packages/cli/src/renderers/workflow.ts
  - packages/cli/src/commands/cli-regression.test.ts
validation:
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
risk:
  - workflow
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Status, run inspect, sync-back inspect, and doctor explain selected/rejected evidence consistently.

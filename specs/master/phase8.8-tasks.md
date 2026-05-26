# Phase 8.8 Tasks — Sync-back Capability Gate

## PHASE8.8-1 — Add capability readiness to sync-back inspect

```sdd-task
id: PHASE8.8-1
status: completed
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
affected_files:
  - packages/core/src/sync-back/inspect.ts
  - packages/cli/src/renderers/workflow.ts
validation:
  - npm run typecheck
risk:
  - workflow
  - shared-state
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Inspect reports required/missing/accepted/candidate/quarantined capability state.

## PHASE8.8-2 — Enforce apply boundary and next action

```sdd-task
id: PHASE8.8-2
status: completed
wave: 2
depends_on:
  - PHASE8.8-1
acceptance_refs:
  - AC-3
  - AC-4
affected_files:
  - packages/core/src/sync-back/apply.ts
  - packages/cli/src/commands/sync-back.ts
  - packages/cli/src/renderers/workflow.ts
validation:
  - npm test -- --test-name-pattern "sync-back"
risk:
  - workflow
  - shared-state
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Apply only writes after accepted evidence and policy pass.
- Apply success returns to workflow status/next intent, not unconditional ship.

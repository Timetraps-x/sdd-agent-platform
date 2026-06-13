# Phase 8.9 Tasks — Capability Visibility in Status, Doctor and Ship

## PHASE8.9-1 — Add capability health to status

```sdd-task
id: PHASE8.9-1
status: completed
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-4
affected_files:
  - packages/core/src/status/project-status.ts
  - packages/cli/src/renderers/workflow.ts
validation:
  - npm run sdd -- status --branch master --json
risk:
  - workflow
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Status reports compact capability health and remains absent-safe.

## PHASE8.9-2 — Add doctor and ship capability diagnostics

```sdd-task
id: PHASE8.9-2
status: completed
wave: 2
depends_on:
  - PHASE8.9-1
acceptance_refs:
  - AC-2
  - AC-3
affected_files:
  - packages/core/src/doctor/checks/registries.ts
  - packages/core/src/lifecycle/ship.ts
  - packages/cli/src/renderers/doctor.ts
validation:
  - npm run sdd -- doctor --latest-only
  - npm run sdd -- ship --dry-run --branch master
risk:
  - release
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Doctor surfaces capability/source/adapter issues.
- Ship blocks release-critical capability gaps.

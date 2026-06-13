# Phase 8.10 Tasks — Workflow UX and AI Host Adapter Contract

## PHASE8.10-1 — Add host-neutral workflow intent

```sdd-task
id: PHASE8.10-1
status: completed
wave: 1
depends_on: []
acceptance_refs:
  - AC-4
  - AC-5
affected_files:
  - packages/core/src/workflow-state/resolve.ts
  - packages/core/src/status/project-status.ts
  - packages/cli/src/renderers/workflow.ts
validation:
  - npm run typecheck
risk:
  - workflow
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Core output exposes next intent and canonical command without making a host-specific slash command the only truth.

## PHASE8.10-2 — Normalize exit-code and Why/Next UX

```sdd-task
id: PHASE8.10-2
status: completed
wave: 2
depends_on:
  - PHASE8.10-1
acceptance_refs:
  - AC-1
  - AC-2
  - AC-3
  - AC-5
affected_files:
  - packages/cli/src/commands/status.ts
  - packages/cli/src/renderers/issues.ts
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

- Inspection commands do not fail on normal lifecycle gaps.
- Gate commands still fail on blocked/fail.

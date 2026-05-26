# Phase 8.5 Tasks — External Capability Source Adapters

## PHASE8.5-1 — Extend external source contract

```sdd-task
id: PHASE8.5-1
status: completed
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-4
affected_files:
  - packages/core/src/router/agent-runtime.ts
  - packages/core/src/registries/capability-sources.ts
validation:
  - npm run typecheck
risk:
  - source-boundary
  - security
allowed_agents:
  - researcher
  - implementer
  - validator
```

### Acceptance

- Sources include permissions, provenance, quarantine, compatibility, evidence type, and forbidden authority.

## PHASE8.5-2 — Add validation and registry visibility

```sdd-task
id: PHASE8.5-2
status: completed
wave: 2
depends_on:
  - PHASE8.5-1
acceptance_refs:
  - AC-2
  - AC-3
affected_files:
  - packages/core/src/router/runtime-validation.ts
  - packages/core/src/router/runtime-inspection.ts
  - packages/cli/src/renderers/registry-runtime.ts
validation:
  - npm run sdd -- agent-runtime validate --json
risk:
  - validation-only
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Quarantined or missing-provenance sources are visible and fail closed where unsafe.

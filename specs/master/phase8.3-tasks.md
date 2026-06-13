# Phase 8.3 Tasks — Professional Capability Domain Contract

## PHASE8.3-1 — Add professional capability domain taxonomy

```sdd-task
id: PHASE8.3-1
status: completed
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
affected_files:
  - packages/core/src/registries/agent-capability-catalog.ts
validation:
  - npm run typecheck
risk:
  - workflow
  - architecture
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- All 11 professional domains exist as stable ids.
- Existing workflow/meta domains remain compatible.

## PHASE8.3-2 — Validate professional domain coverage

```sdd-task
id: PHASE8.3-2
status: completed
wave: 1
depends_on:
  - PHASE8.3-1
acceptance_refs:
  - AC-3
  - AC-4
  - AC-5
affected_files:
  - packages/core/src/registries/agent-capability-catalog.ts
  - packages/core/src/registries/*.test.ts
validation:
  - npm test -- --test-name-pattern "capability"
risk:
  - validation-only
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Validation fails if required professional domains are missing.
- Professional domains remain non-authoritative.

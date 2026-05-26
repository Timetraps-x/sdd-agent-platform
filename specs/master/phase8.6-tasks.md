# Phase 8.6 Tasks — Capability Routing and Progressive Disclosure Runtime

## PHASE8.6-1 — Add capability decision to routing

```sdd-task
id: PHASE8.6-1
status: completed
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-4
  - AC-5
affected_files:
  - packages/core/src/router/routing.ts
  - packages/core/src/router/route-projection.ts
validation:
  - node --test --import tsx packages/core/src/router/route-sdd-task.test.ts
risk:
  - workflow
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Route decisions include selected domains, packs, rejected sources, reasons, evidence requirements, and permission ceiling.

## PHASE8.6-2 — Add progressive disclosure triggers

```sdd-task
id: PHASE8.6-2
status: completed
wave: 2
depends_on:
  - PHASE8.6-1
acceptance_refs:
  - AC-2
  - AC-3
affected_files:
  - packages/core/src/router/route-projection.ts
  - packages/core/src/context-offload/runtime.ts
validation:
  - npm run typecheck
risk:
  - context-risk
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Simple tasks select a narrow pack set.
- UI/security/DB/release tasks trigger relevant domains without invoking tools.

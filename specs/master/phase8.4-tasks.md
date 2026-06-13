# Phase 8.4 Tasks — SDD-native Baseline Capability Packs

## PHASE8.4-1 — Add baseline packs for required domains

```sdd-task
id: PHASE8.4-1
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
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Every professional domain has at least one SDD-native baseline pack.
- No pack carries lifecycle authority.

## PHASE8.4-2 — Validate pack references and compact output

```sdd-task
id: PHASE8.4-2
status: completed
wave: 1
depends_on:
  - PHASE8.4-1
acceptance_refs:
  - AC-3
  - AC-4
affected_files:
  - packages/core/src/registries/agent-capability-catalog.ts
  - packages/cli/src/renderers/registry-runtime.ts
validation:
  - npm run sdd -- agent-capabilities validate
risk:
  - validation-only
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Catalog validation catches missing pack references.
- CLI output stays compact and metadata-first.

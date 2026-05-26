# Phase 8.7 Tasks — Capability Evidence Boundaries and Test Runtime

## PHASE8.7-1 — Add capability evidence classification

```sdd-task
id: PHASE8.7-1
status: completed
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
  - AC-3
affected_files:
  - packages/core/src/evidence-runtime/contracts.ts
  - packages/core/src/verification/test-runtime.ts
validation:
  - node --test --import tsx packages/core/src/verification/test-runtime.test.ts
risk:
  - evidence
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Candidate/quarantined/diagnostic evidence is visible but does not PASS.

## PHASE8.7-2 — Expose classification in test output

```sdd-task
id: PHASE8.7-2
status: completed
wave: 2
depends_on:
  - PHASE8.7-1
acceptance_refs:
  - AC-4
affected_files:
  - packages/core/src/verification/test-runtime.ts
  - packages/cli/src/commands/test.ts
validation:
  - npm run typecheck
risk:
  - validation-only
allowed_agents:
  - implementer
  - validator
```

### Acceptance

- Test JSON/text distinguishes command evidence from capability candidate evidence.

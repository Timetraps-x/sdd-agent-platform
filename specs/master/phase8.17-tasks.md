# Phase 8.17 Tasks — Validation / Test / Review Gate Separation

## PHASE8.17-1 — Make test runtime consume verify contract strictly

```sdd-task
id: PHASE8.17-1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
affected_files:
  - packages/core/src/verification/test-runtime.ts
  - packages/core/src/verification/verify-contract.ts
  - packages/cli/src/commands/test.ts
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

- Normal `/sdd:test` blocks on missing/stale/invalid `verify.md` and shows explicit recovery guidance.

## PHASE8.17-2 — Add validation wave runtime records

```sdd-task
id: PHASE8.17-2
status: pending
wave: 2
depends_on:
  - PHASE8.17-1
acceptance_refs:
  - AC-2
  - AC-5
affected_files:
  - packages/core/src/verification/validation-wave.ts
  - packages/core/src/storage/runtime-store.ts
validation:
  - node --test --import tsx packages/core/src/verification/validation-wave.test.ts
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts
risk:
  - validation-runtime
  - runtime-storage
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Validation waves can group tasks and record validation environment session reuse or explicit fallback.

## PHASE8.17-3 — Map validation evidence to acceptance refs

```sdd-task
id: PHASE8.17-3
status: pending
wave: 3
depends_on:
  - PHASE8.17-2
acceptance_refs:
  - AC-3
  - AC-4
affected_files:
  - packages/core/src/verification/validation-wave.ts
  - packages/core/src/run-state/task-evidence.ts
  - packages/core/src/workflow-gate/evidence-packet.ts
validation:
  - node --test --import tsx packages/core/src/verification/validation-wave.test.ts
  - node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
risk:
  - evidence
  - workflow-gate
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Evidence maps to task ids and acceptance refs; LLM sufficiency remains advisory.

## PHASE8.17-4 — Wire review gates and CLI UX

```sdd-task
id: PHASE8.17-4
status: pending
wave: 4
depends_on:
  - PHASE8.17-3
acceptance_refs:
  - AC-6
affected_files:
  - packages/core/src/workflow-gate/policy.ts
  - packages/cli/src/help.ts
  - packages/cli/src/renderers/workflow.ts
  - packages/cli/src/commands/cli-regression.test.ts
validation:
  - node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
risk:
  - workflow-ux
  - workflow-gate
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Review gates consume runtime evidence and emit final status through `WorkflowGateDecision`.

## PHASE8.17-A1 — Post-review whole-wave and review-gate closure

```sdd-task
id: PHASE8.17-A1
status: pending
wave: 5
depends_on:
  - PHASE8.17-4
acceptance_refs:
  - AC-2
  - AC-6
affected_files:
  - packages/core/src/verification/validation-wave.ts
  - packages/core/src/verification/review-gate.ts
  - packages/core/src/workflow-gate/evidence-packet.ts
  - packages/core/src/workflow-gate/types.ts
  - packages/core/src/storage/runtime-store.ts
validation:
  - node --test --import tsx packages/core/src/verification/validation-wave.test.ts
  - node --test --import tsx packages/core/src/verification/review-gate.test.ts
  - node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts
risk:
  - validation-runtime
  - workflow-gate
  - runtime-storage
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Validation-wave gate decisions are scoped to the whole wave, including `waveRunId`, task ids, run ids, and aggregate evidence.
- A concrete `review_gate` runtime records final review-gate status through `WorkflowGateDecision`.
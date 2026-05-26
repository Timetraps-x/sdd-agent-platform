# Phase 8.16 Tasks — Hybrid Workflow Gate Runtime

## PHASE8.16-1 — Define gate evidence packet and hard checks

```sdd-task
id: PHASE8.16-1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
affected_files:
  - packages/core/src/workflow-gate/evidence-packet.ts
  - packages/core/src/workflow-gate/hard-checks.ts
  - packages/core/src/workflow-gate/types.ts
validation:
  - node --test --import tsx packages/core/src/workflow-gate/hard-checks.test.ts
risk:
  - workflow-gate
  - compatibility
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Gate inputs are frozen as a typed packet and deterministic hard checks produce stable blocking reasons.

## PHASE8.16-2 — Add runtime policy synthesizer

```sdd-task
id: PHASE8.16-2
status: pending
wave: 2
depends_on:
  - PHASE8.16-1
acceptance_refs:
  - AC-1
  - AC-3
  - AC-4
  - AC-5
affected_files:
  - packages/core/src/workflow-gate/policy.ts
  - packages/core/src/workflow-gate/types.ts
validation:
  - node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
risk:
  - workflow-gate
  - authority
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Policy synthesis is monotonic: hard blocks cannot be overridden and advisor concerns escalate according to policy.

## PHASE8.16-3 — Persist WorkflowGateDecision

```sdd-task
id: PHASE8.16-3
status: pending
wave: 3
depends_on:
  - PHASE8.16-2
acceptance_refs:
  - AC-6
affected_files:
  - packages/core/src/storage/runtime-store.ts
  - packages/core/src/run-state/task-evidence.ts
validation:
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts
risk:
  - runtime-storage
  - workflow-gate
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Gate decisions persist with input hash, hard checks, advisor summary, final status, and allowed/forbidden next actions.

## PHASE8.16-4 — Wire gate consumers

```sdd-task
id: PHASE8.16-4
status: pending
wave: 4
depends_on:
  - PHASE8.16-3
acceptance_refs:
  - AC-2
  - AC-6
affected_files:
  - packages/core/src/verification/test-runtime.ts
  - packages/core/src/sync-back/inspect.ts
  - packages/core/src/ship/ship.ts
  - packages/core/src/doctor/doctor.ts
  - packages/cli/src/renderers/workflow.ts
  - packages/cli/src/commands/cli-regression.test.ts
validation:
  - node --test --import tsx packages/core/src/verification/test-runtime.test.ts
  - node --test --import tsx packages/core/src/sync-back/sync-back.test.ts
  - node --test --import tsx packages/core/src/doctor/doctor.test.ts
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
risk:
  - workflow-gate
  - workflow-ux
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Test, sync-back inspect, doctor, and ship readiness consume the same persisted gate decision model.

## PHASE8.16-A1 — Post-review workflow gate hard-check completion

```sdd-task
id: PHASE8.16-A1
status: pending
wave: 5
depends_on:
  - PHASE8.16-4
acceptance_refs:
  - AC-1
  - AC-2
  - AC-4
affected_files:
  - packages/core/src/workflow-gate/types.ts
  - packages/core/src/workflow-gate/evidence-packet.ts
  - packages/core/src/workflow-gate/hard-checks.ts
  - packages/core/src/workflow-gate/policy.ts
validation:
  - node --test --import tsx packages/core/src/workflow-gate/hard-checks.test.ts
  - node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts
risk:
  - workflow-gate
  - authority
  - runtime-storage
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Missing `verify.md` is a deterministic workflow gate hard block where the gate requires workflow documents.
- Runtime/schema input failures produce `schema_health_unavailable` hard checks instead of silent false PASS.
- Invalid or low-confidence advisors cannot create false PASS and escalate according to policy.
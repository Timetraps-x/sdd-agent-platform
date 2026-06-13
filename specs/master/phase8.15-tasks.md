# Phase 8.15 Tasks — Agent-Team Evidence / Proposal / LLM Advisor Substrate

## PHASE8.15-1 — Add stage team runtime contracts

```sdd-task
id: PHASE8.15-1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
affected_files:
  - packages/core/src/execution/stage-team-runtime.ts
  - packages/core/src/registries/command-team-runtime.ts
validation:
  - node --test --import tsx packages/core/src/execution/stage-team-runtime.test.ts
risk:
  - agent-team
  - authority
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Stage team contracts distinguish session/assignment/result/advisor/fan-in objects and reject lifecycle authority fields.

## PHASE8.15-2 — Persist role results and advisor assessments

```sdd-task
id: PHASE8.15-2
status: pending
wave: 2
depends_on:
  - PHASE8.15-1
acceptance_refs:
  - AC-3
  - AC-4
affected_files:
  - packages/core/src/storage/runtime-store.ts
  - packages/core/src/execution/agent-execution-records.ts
validation:
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts
risk:
  - runtime-storage
  - authority
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Role results and advisor assessments persist as advisory/evidence inputs, not lifecycle decisions.

## PHASE8.15-3 — Build fan-in evidence set support

```sdd-task
id: PHASE8.15-3
status: pending
wave: 3
depends_on:
  - PHASE8.15-2
acceptance_refs:
  - AC-3
affected_files:
  - packages/core/src/execution/stage-team-runtime.ts
  - packages/core/src/run-state/task-evidence.ts
validation:
  - node --test --import tsx packages/core/src/verification/single-task-loop.test.ts
risk:
  - evidence
  - workflow-gate
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Fan-in evidence sets reference role results, durable gaps, proposals, advisor assessments, and accepted evidence without deciding gate status.

## PHASE8.15-4 — Expose team/advisor state in UX

```sdd-task
id: PHASE8.15-4
status: pending
wave: 4
depends_on:
  - PHASE8.15-2
  - PHASE8.15-3
acceptance_refs:
  - AC-5
  - AC-6
affected_files:
  - packages/core/src/status/project-status.ts
  - packages/core/src/doctor/doctor.ts
  - packages/cli/src/renderers/workflow.ts
  - packages/cli/src/commands/cli-regression.test.ts
validation:
  - node --test --import tsx packages/core/src/doctor/doctor.test.ts
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
risk:
  - workflow-ux
  - agent-team
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Status, doctor, and task evidence output explain team activation and advisor state by lifecycle profile.

## PHASE8.15-A1 — Post-review fan-in and advisor boundary hardening

```sdd-task
id: PHASE8.15-A1
status: pending
wave: 5
depends_on:
  - PHASE8.15-4
acceptance_refs:
  - AC-1
  - AC-3
  - AC-4
affected_files:
  - packages/core/src/execution/stage-team-runtime.ts
  - packages/core/src/storage/runtime-store.ts
  - packages/core/src/workflow-gate/policy.ts
validation:
  - node --test --import tsx packages/core/src/execution/stage-team-runtime.test.ts
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts
  - node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
risk:
  - agent-team
  - authority
  - workflow-gate
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- `recordRuntimeFanInEvidenceSet` rejects lifecycle transition fields and `gateInputOnly=false` records even if callers bypass the builder.
- Advisor records carry validity/confidence metadata and remain advisory-only gate inputs.
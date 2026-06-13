# Phase 8.19 Tasks — Tasks / Do / Test Sequential Accumulation and Batch Validation Orchestration

## PHASE8.19-1 — Extend task contract for sequential accumulation and batch validation

```sdd-task
id: PHASE8.19-1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
  - AC-6
affected_files:
  - packages/core/src/sdd-docs/task-parser.ts
  - packages/core/src/sdd-docs/task-parser.test.ts
  - packages/core/src/sdd-docs/document-hashes.ts
  - templates/tasks-template.md
  - schemas/contracts/sdd-task-contract.md
  - packages/cli/src/help.ts
  - packages/core/src/instructions.ts
  - packages/core/src/ai-tools.ts
  - .claude/commands/sdd/tasks.md
validation:
  - node --test --import tsx packages/core/src/sdd-docs/task-parser.test.ts
risk:
  - contract
  - workflow-ux
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Boundary

Extend task contract fields and validation only. Do not change `/sdd:do` or `/sdd:test` runtime behavior in this task.

### Acceptance

- Task parser supports `change_surface`, `implementation_wave`, `validation_batch`, `validation_timing`, and `requires_verify_before_next`.
- `validation_timing=batch_end|wave_end` requires a validation grouping.
- frontend-only/JSP-only tasks cannot declare Maven/Gradle backend build validation.
- Contract hash includes new grouping/timing fields that affect verify freshness.

## PHASE8.19-2 — Render verify.md as validation batch / wave plan

```sdd-task
id: PHASE8.19-2
status: pending
wave: 2
depends_on:
  - PHASE8.19-1
acceptance_refs:
  - AC-3
  - AC-7
  - AC-9
affected_files:
  - packages/core/src/verification/verify-contract.ts
  - packages/core/src/verification/verify-contract.test.ts
  - packages/core/src/verification/validation-wave.ts
  - packages/core/src/verification/validation-wave.test.ts
  - packages/core/src/verification/test-runtime.ts
  - .claude/commands/sdd/test.md
validation:
  - node --test --import tsx packages/core/src/verification/verify-contract.test.ts packages/core/src/verification/validation-wave.test.ts
risk:
  - verification-contract
  - validation
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Boundary

Update verify contract rendering and validation-wave consumption boundary. Do not add repair flow or allow `/sdd:test` to refresh verify.

### Acceptance

- `verify.md` includes validation batches/waves, acceptance mapping, required artifacts, forbidden validation, and deferred failure-policy placeholder.
- `verify.md` remains owned by verification-designer and binds to `based_on_tasks_contract_hash`.
- `/sdd:test` blocks stale/missing/invalid verify without silently regenerating it.

## PHASE8.19-3 — Add implementation/verification split and sequential next intent

```sdd-task
id: PHASE8.19-3
status: pending
wave: 3
depends_on:
  - PHASE8.19-1
  - PHASE8.19-2
acceptance_refs:
  - AC-4
  - AC-5
  - AC-6
affected_files:
  - packages/core/src/run-state/model.ts
  - packages/core/src/run-state/run-state.ts
  - packages/core/src/workflow-state/resolve.ts
  - packages/core/src/workflow-state/resolve.test.ts
  - packages/core/src/workflow-state/dependencies.ts
  - packages/core/src/status/project-status.ts
  - packages/core/src/verification/single-task-loop.ts
  - packages/cli/src/renderers/workflow.ts
  - .claude/commands/sdd/do.md
validation:
  - node --test --import tsx packages/core/src/workflow-state/resolve.test.ts packages/core/src/verification/single-task-loop.test.ts
risk:
  - runtime-state
  - workflow-next-intent
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Boundary

Implement sequential accumulate semantics. Do not introduce parallel `/sdd:do` claims, leases, worker pools, or merge logic.

### Acceptance

- Runtime/status can represent implemented pending validation separately from validation pass.
- Low-risk batchable task completion recommends next safe `/sdd:do` while batch still has pending implementation tasks.
- Batch/wave readiness recommends `/sdd:test` wave/batch.
- `requires_verify_before_next` and high-risk verification dependencies still block downstream implementation.

## PHASE8.19-4 — Wire batch validation and whole-wave gate UX

```sdd-task
id: PHASE8.19-4
status: pending
wave: 4
depends_on:
  - PHASE8.19-3
acceptance_refs:
  - AC-7
  - AC-8
  - AC-10
affected_files:
  - packages/core/src/verification/test-runtime.ts
  - packages/core/src/verification/validation-wave.ts
  - packages/core/src/workflow-gate/evidence-packet.ts
  - packages/core/src/workflow-gate/hard-checks.ts
  - packages/core/src/workflow-gate/policy.ts
  - packages/cli/src/commands/test.ts
  - packages/cli/src/renderers/workflow.ts
  - packages/cli/src/commands/cli-regression.test.ts
  - specs/master/phase8.19-validation.md
validation:
  - node --test --import tsx packages/core/src/verification/test-runtime.test.ts packages/core/src/verification/validation-wave.test.ts
  - node --test --import tsx packages/core/src/workflow-gate/hard-checks.test.ts packages/core/src/workflow-gate/policy.test.ts
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
  - npm run typecheck
risk:
  - validation-wave
  - workflow-gate
  - regression
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Boundary

Complete batch/wave validation UX and gate wiring for 8.19. Do not implement full test failure repair flow.

### Acceptance

- `sdd test task` explains/reroutes batch membership where applicable.
- `sdd test wave` records shared scope and whole-wave gate decision.
- Evidence maps back to task + acceptance refs.
- validation PASS does not mutate `tasks.md` or recommend sync-back.

## PHASE8.19-5 — Regression and migration documentation

```sdd-task
id: PHASE8.19-5
status: pending
wave: 5
depends_on:
  - PHASE8.19-4
acceptance_refs:
  - AC-1
  - AC-10
affected_files:
  - README.md
  - docs/user-guide.md
  - docs/ai-readme.md
  - docs/architecture/command-information-architecture.md
  - specs/master/phases/README.md
  - specs/master/phases/PHASE_STATUS.md
  - specs/master/phase8-validation.md
  - specs/master/phase8.19-validation.md
validation:
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
  - npm run typecheck
  - npm test
risk:
  - docs
  - regression
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Boundary

Update docs and validation evidence after implementation. Do not mark 8.19 completed until targeted and broader regression pass.

### Acceptance

- User docs explain sequential accumulate do and batch validation without promising parallel do.
- Phase status and validation evidence are updated only after tests pass.
- Phase 8.3-8.18 regression-sensitive behavior remains green.

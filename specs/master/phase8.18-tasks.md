# Phase 8.18 Tasks — Workflow UX Consolidation, Migration, and Phase 10 Readiness

## PHASE8.18-1 — Consolidate normal workflow UX and docs

```sdd-task
id: PHASE8.18-1
status: completed
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
affected_files:
  - packages/core/src/ai-tools.ts
  - packages/core/src/instructions.ts
  - packages/cli/src/help.ts
  - packages/cli/src/renderers/workflow.ts
  - .claude/skills/sdd/SKILL.md
  - .claude/commands/sdd/*.md
  - README.md
  - docs/user-guide.md
  - docs/ai-readme.md
  - docs/architecture/command-information-architecture.md
validation:
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
risk:
  - workflow-ux
  - docs
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Normal UX shows the consolidated flow and separates diagnostic/recovery commands.

## PHASE8.18-2 — Add migration and compatibility diagnostics

```sdd-task
id: PHASE8.18-2
status: completed
wave: 2
depends_on:
  - PHASE8.18-1
acceptance_refs:
  - AC-1
  - AC-7
affected_files:
  - packages/core/src/doctor/doctor.ts
  - packages/core/src/sync-back/inspect.ts
  - packages/core/src/sync-back/apply.ts
  - packages/core/src/storage/runtime-store.ts
validation:
  - node --test --import tsx packages/core/src/doctor/doctor.test.ts
  - node --test --import tsx packages/core/src/sync-back/sync-back.test.ts
risk:
  - migration
  - compatibility
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Legacy verify/tasks/sync-back/projection/schema states are diagnosed without silently upgrading to authoritative PASS.

## PHASE8.18-3 — Add final real-case validation matrix

```sdd-task
id: PHASE8.18-3
status: completed
wave: 3
depends_on:
  - PHASE8.18-2
acceptance_refs:
  - AC-3
  - AC-4
  - AC-5
  - AC-6
  - AC-7
  - AC-8
affected_files:
  - packages/core/src/workflow-state/resolve.ts
  - packages/core/src/verification/test-runtime.ts
  - packages/core/src/workflow-gate/policy.ts
  - packages/cli/src/commands/cli-regression.test.ts
  - specs/master/phase8.18-validation.md
validation:
  - node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
  - node --test --import tsx packages/core/src/verification/test-runtime.test.ts
  - node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
risk:
  - validation
  - regression
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Real-case matrix proves post-8.12 workflow fixes without breaking Phase 8.3-8.12 baselines.

## PHASE8.18-4 — Record Phase 10 readiness gate

```sdd-task
id: PHASE8.18-4
status: completed
wave: 4
depends_on:
  - PHASE8.18-3
acceptance_refs:
  - AC-9
affected_files:
  - specs/master/phase10-spec.md
  - docs/architecture/sdd-agent-platform-architecture.md
  - specs/master/phases/README.md
  - specs/master/phases/PHASE_STATUS.md
validation:
  - npm run typecheck
risk:
  - phase-handoff
  - docs
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Phase 9 handoff explicitly states graph signals are optional advisory inputs and cannot replace Phase 8 gate truth.

## PHASE8.18-A1 — Post-review alignment validation refresh

```sdd-task
id: PHASE8.18-A1
status: pending
wave: 5
depends_on:
  - PHASE8.18-4
acceptance_refs:
  - AC-1
  - AC-2
  - AC-6
  - AC-7
  - AC-8
affected_files:
  - specs/master/phase8.14-validation.md
  - specs/master/phase8.15-validation.md
  - specs/master/phase8.16-validation.md
  - specs/master/phase8.17-validation.md
  - specs/master/phase8.18-validation.md
  - specs/master/phases/PHASE_STATUS.md
validation:
  - node --test --import tsx packages/core/src/workflow-gate/hard-checks.test.ts packages/core/src/workflow-gate/policy.test.ts
  - node --test --import tsx packages/core/src/verification/test-runtime.test.ts packages/core/src/verification/validation-wave.test.ts
  - node --test --import tsx packages/core/src/storage/runtime-store.test.ts packages/core/src/doctor/doctor.test.ts
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
  - npm run typecheck
  - npm test
risk:
  - regression
  - phase-handoff
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Post-review alignment fixes are implemented without reintroducing `/sdd:syncback` into the happy path.
- Phase 8.3-8.12 baseline behavior remains green after the alignment refresh.
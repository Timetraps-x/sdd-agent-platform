# Phase 8.13 Tasks — Workflow Document Ownership and UX Repartition

## PHASE8.13-1 — Demote sync-back from normal workflow projection

```sdd-task
id: PHASE8.13-1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-2
affected_files:
  - packages/core/src/ai-tools.ts
  - .claude/skills/sdd/SKILL.md
  - .claude/commands/sdd/sync-back.md
  - packages/cli/src/help.ts
validation:
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
risk:
  - workflow-ux
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Normal projection no longer recommends `/sdd:syncback`; low-level CLI remains documented.

## PHASE8.13-2 — Make `/sdd:test` strict about `verify.md`

```sdd-task
id: PHASE8.13-2
status: pending
wave: 2
depends_on:
  - PHASE8.13-1
acceptance_refs:
  - AC-3
affected_files:
  - packages/core/src/verification/test-runtime.ts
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

- Full workflow test blocks on missing/stale/invalid `verify.md`; explicit compatibility path is visible if retained.

## PHASE8.13-3 — Update ownership wording across instructions and docs

```sdd-task
id: PHASE8.13-3
status: pending
wave: 3
depends_on:
  - PHASE8.13-1
  - PHASE8.13-2
acceptance_refs:
  - AC-4
  - AC-5
affected_files:
  - packages/core/src/instructions.ts
  - packages/core/src/workflow-state/resolve.ts
  - packages/cli/src/renderers/workflow.ts
  - README.md
  - docs/user-guide.md
  - docs/ai-readme.md
  - docs/architecture/command-information-architecture.md
  - templates/tasks-template.md
validation:
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
risk:
  - docs
  - workflow-ux
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Acceptance

- Normal UX points to `/sdd:tasks`, `/sdd:do`, `/sdd:test`, decision cards, and `/sdd:ship`; diagnostic commands are clearly separated.

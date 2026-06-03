# SDD Task Contract

## Header

- contract: `sdd-task-v1`
- version: `1.4.0`
- phase: `8.19`
- storage: `tasks.md` fenced block
- owner: `core/task-model`
- writer: tasks command or user edit
- readers: task parser, do command, validator, overlap gate, future graph

## Purpose

`sdd-task` is the structured task metadata block embedded in `tasks.md`. It lets future parser/validator/runtime consume task identity, dependencies, boundaries, affected files, validation, and risk without scraping free text only.

## Required Block

````markdown
```sdd-task
id: T1
status: pending
wave: 1
depends_on: []
affected_files:
  - path/to/file
change_surface: frontend_only | backend_only | full_stack | docs_only | config_only | unknown
implementation_wave: wave-1
validation_batch: validation-batch-1
validation_timing: task_end | batch_end | wave_end
requires_verify_before_next: true | false
validation:
  - command string
risk: []
```
````

## Required Companion Sections

Each task should include these Markdown sections after the block:

```markdown
#### Boundary

Allowed and forbidden implementation scope.

#### Acceptance

- Verifiable acceptance item.

#### Implementation Notes

Reserved for truth-reconciliation evidence references or user-approved notes.
```

## Rules

- `id` must be stable within a spec branch.
- `status` values: `pending`, `in_progress`, `completed`, `blocked`, `deferred`.
- `depends_on` references other task ids.
- `wave` is dependency-wave metadata for implementation ordering.
- `affected_files` is a declared boundary and overlap gate input.
- `change_surface` classifies the implementation surface for validation strategy and forbidden-validation policy.
- `implementation_wave` groups tasks that can be implemented sequentially in one accumulation window.
- `validation_batch` groups tasks whose evidence can be validated together at `batch_end` or `wave_end`.
- `validation_timing` controls whether validation is required at task end, batch end, or wave end.
- `requires_verify_before_next` is `true` for strict/high-risk tasks and `false` only when later implementation can proceed before validation.
- `validation` contains command/check declarations, not command results.
- Frontend-only tasks must not declare Maven/Gradle backend build validation unless the contract is explicitly re-scoped away from `frontend_only`.

## Extension Points

Add fields such as `owners`, `estimated_risk`, or `graph_tags` as additive metadata. Do not remove required fields without a new contract version.

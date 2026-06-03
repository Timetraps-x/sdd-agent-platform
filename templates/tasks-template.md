---
template: sdd-tasks-template-v1
version: 1.4.0
contract: sdd-tasks-doc-v1
owner: platform-assets/templates
readers:
  - task parser
  - do command
  - reviewer
  - validator
  - future graph
---

# Tasks: <feature-or-change-name>

Template prose may be localized by project `docs_language`; `sdd-task`, YAML keys, task IDs, status values, artifact paths, commands, and parser-sensitive headings remain stable/English.

## 0. Metadata

- tasks_id: `<tasks-id>`
- spec_id: `<spec-id>`
- plan_id: `<plan-id>`
- branch: `<branch>`
- lifecycle_profile: `direct | compact | full | research`
- status: `draft | ready | in_progress | completed`
- created_at: `<ISO-8601>`
- updated_at: `<ISO-8601>`

## 1. Delivery Map

| Task | Spec Acceptance | Plan Section | Boundary Reason |
|---|---|---|---|
| T1 | AC-1 | §7 State / Data Design | isolate the smallest safe implementation boundary |

## 2. Wave Plan

| Wave | Tasks | Gate |
|---|---|---|
| 1 | T1 | review + validation artifact required when risk is high |

## 3. Task List

### T1: <task title>

```sdd-task
id: T1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
plan_refs:
  - "§7 State / Data Design"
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
agent_fit:
  - scout
  - implementer
  - reviewer
  - validator
allowed_agents:
  - scout
  - implementer
  - reviewer
  - validator
required_artifacts:
  - .sdd/runs/<branch>/do/implementation-vN.md
  - .sdd/runs/<branch>/do/code-review-vN.md
  - .sdd/runs/<branch>/test/validation-vN.md
verification_availability:
  - unit:<command>
  - build:<command>
autonomy: full_sdd_with_checkpoint
```

#### Boundary

Allowed implementation scope.

Forbidden scope:

- Do not change unrelated files or expand beyond the task boundary without a checkpoint.

#### Acceptance

- AC-1: task-specific acceptance mapping.

#### Definition of Done

- Boundary respected.
- Required stage evidence refs are authored when required by risk.
- Review evidence is PASS or PASS_WITH_GAPS with explicit gap handling.
- Validation evidence covers all acceptance refs.
- Validation timing is explicit: `task_end` validates immediately; `batch_end` / `wave_end` groups implemented tasks before `/sdd:test`.
- `requires_verify_before_next` is `true` for strict/high-risk tasks and `false` only when sequential accumulation is safe.
- Validation commands pass or unavailable reason is explicit.
- Frontend-only tasks (`change_surface: frontend_only`, JSP/static assets/client UI files only) must not declare Maven/Gradle backend build commands; use frontend-appropriate checks, dev-server/manual page evidence, lint/typecheck, or explicit unavailable reason.
- `/sdd:test` consumes the current verify contract and must not create or refresh it.
- No untracked scope expansion.

#### Evidence Expectations

| Stage evidence | Expected Content |
|---|---|
| do implementation evidence | changed files, implementation notes, boundary evidence |
| do review evidence | correctness, risk review, missed cases |
| test validation evidence | command evidence, acceptance coverage |
| acceptance coverage | AC-by-AC verification result |

#### Implementation Notes

Reserved for approved implementation notes, decision-card notes, and accepted stage evidence links.

## 4. Dependency Notes

- Explain waves and dependencies when non-trivial.

## 5. Phase Gate Checkpoint

- ready_for_implementation: `true | false`
- blockers: []
- required_user_decisions: []

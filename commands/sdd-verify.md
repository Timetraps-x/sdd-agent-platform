---
name: sdd-verify
version: 0.3.0
phase: 1.9
contract: sdd-command-v1
workflow: workflows/verify.yml
lifecycle_gate: phase-1.7-command-gate
---

# /sdd-verify Command Contract

## Purpose

Run or request goal-level validation evidence for a task, phase, or gap closure by mapping results back to acceptance criteria.

## Inputs

- Spec acceptance criteria.
- Plan validation strategy.
- Task boundary and affected files.
- Review result and diff summary when available.
- Project adapter validation declarations.
- Contracts:
  - `schemas/contracts/sdd-result-contract.md`
  - `schemas/contracts/project-yml-contract.md`

## Lifecycle decision gate

Entry contract:

```text
user request -> `sdd lifecycle decide` -> profile/checkpoint -> verify workflow
```

- Re-run the gate when validation reveals unclear acceptance, missing evidence, or new risk tags.
- Validation failure with non-obvious cause is an escalation trigger, not an automatic implementation loop.
- If a run exists, record the decision with `sdd lifecycle decide --run <run_id>`.
- Phase 1.9 implements local goal-level verification from existing runtime state/events/stage evidence/task model; it does not invoke external agents or auto-fix failures.

## Outputs

- Diagnostic validation evidence with `PASS`, `PASS_WITH_GAPS`, `FAIL`, or `BLOCKED`.
- Acceptance mapping and evidence summary.
- Gap recommendations when validation cannot prove acceptance.

## Forbidden

- Do not treat successful commands as sufficient without acceptance mapping.
- Do not auto-fix failures.
- Do not mark completed when blocking validation gaps remain.

## Success criteria

- Validation evidence is mapped to every task acceptance item.
- Reviewer and validator evidence refs match the requested task and accepted runtime selection.
- Command execution declarations are summarized without becoming the only oracle.
- Remaining gaps are explicit blocked verification evidence for the next runtime gate.

## CLI support

```text
sdd verify task <task_id> [--branch <branch>] [--run <run_id>]
```

Rules:

- Reads `specs/<branch>/tasks.md` task acceptance and validation commands.
- Uses completed reviewer/validator evidence discoverable from runtime-selected latest eligible partition/task state; explicit `--run` is reserved for low-level inspection.
- Records acceptance coverage as diagnostic runtime evidence for the selected task/run.
- Does not write a legacy proposal artifact; the active lifecycle proceeds through `test` -> `goal-verify` -> `ship`.
- Does not run build/test commands itself in Phase 1.9; command execution evidence must be present in accepted validation evidence.
- Does not modify `spec.md` / `plan.md` / `tasks.md`.
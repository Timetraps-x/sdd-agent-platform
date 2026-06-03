---
name: sdd-do
version: 0.1.0
phase: 1.4
contract: sdd-command-v1
workflow: workflows/do.yml
lifecycle_gate: phase-1.7-command-gate
---

# /sdd-do Command Contract

## Purpose

Execute one approved task boundary through do-stage collaboration: implementer/code-reviewer/do-manager write `.sdd/runs/<branch>/do/*.md` evidence, then runtime reconciles gate truth into SQLite.

## Inputs

- `specs/<branch>/spec.md`, `plan.md`, and `tasks.md`.
- Selected task id and task boundary.
- Project adapter validation declarations.
- Runtime contracts from Phase 1.2/1.3.
- Agents:
  - `agents/implementer.md` foreground write within the selected task boundary and evidence in `.sdd/runs/<branch>/do/implementation-vN.md`.
  - `agents/reviewer.md` or code-reviewer read-only review evidence in `.sdd/runs/<branch>/do/code-review-vN.md`.
  - `agents/debugger.md` optional foreground write once after failure, with evidence only when needed.
  - `do-manager` closure request in `.sdd/runs/<branch>/do/do-manager-vN.md`.

## Lifecycle decision gate

Entry contract:

```text
user request -> `sdd lifecycle decide` -> profile/checkpoint -> do boundary
```

- Phase 1.7 may evaluate and record the gate result before `/sdd-do` proceeds.
- `direct` and `compact` still require explicit boundary, validation, and escalation triggers.
- Hard gates route to full SDD before task implementation.
- If a run exists, record the decision with `sdd lifecycle decide --run <run_id>`.
- `sdd do task <task_id> --branch <branch>` reads agent-authored `.sdd/runs/<branch>/do/*.md` evidence, validates frontmatter/refs/review/manager closure, computes hashes, and writes runtime projections/run state only.
- The command still does not dispatch external agents; implement/review/debug/manager evidence must be produced explicitly as Markdown refs before runtime reconciliation.

## Outputs

- Agent-authored do-stage evidence under `.sdd/runs/<branch>/do/*.md`.
- Runtime SQLite projections and run state containing refs, runtime-computed hashes, gate metadata, accepted evidence refs, and next gate.
- Test-stage handoff input for `sdd test task <task_id> --branch <branch>` when the do closure is accepted.

## Forbidden

- Do not invent or call an external agent/subagent API.
- Do not bypass runtime frontmatter/ref/hash/review/manager closure validation.
- Do not run background write agents.
- Do not auto commit, push, merge, create worktrees, or clean files.
- Do not expand beyond selected task boundary without checkpoint.
- Do not let runtime author Markdown artifacts.

## Success criteria

- Task execution boundary is explicit.
- Implementer/debugger are foreground write only inside the task boundary.
- Reviewer/do-manager evidence is Markdown-first; SQLite stores refs/hashes/projections, not Markdown body.
- Gaps prevent false completion.

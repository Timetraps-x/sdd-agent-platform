---
name: sdd-tasks
version: 0.1.0
phase: 1.4
contract: sdd-command-v1
workflow: workflows/tasks.yml
lifecycle_gate: phase-1.7-command-gate
---

# /sdd-tasks Command Contract

## Purpose

Create or refine `specs/<branch>/tasks.md` as a V3 execute-ready task projection from runtime-accepted spec and plan artifacts.

## Inputs

- `specs/<branch>/spec.md`.
- `specs/<branch>/plan.md`.
- Existing `specs/<branch>/tasks.md` when present.
- Optional planner/scout artifacts.
- Templates/contracts:
  - `templates/tasks-template.md`
  - `schemas/contracts/sdd-task-contract.md`
  - `schemas/contracts/lifecycle-decision-contract.md`

## Lifecycle decision gate

Entry contract:

```text
user request -> `sdd spec --branch <branch> --json` -> lifecycle authority -> tasks workflow
```

- Use the active authority result to decide whether lightweight task boundary is enough or full task metadata is required.
- Direct profile skips full task generation only when the direct whitelist is satisfied.
- Hard gates require full task boundaries before implementation.
- If lifecycle authority is missing or stale, route back to `sdd spec --branch <branch> --json`.
- The gate may inspect recorded authority; it must not execute dependency waves, overlap gates, or implementation loops.

## Outputs

- Updated or proposed `specs/<branch>/tasks.md` with `sdd-tasks-doc-v3` projection sections and short `sdd-task` routing anchors.
- Tasks checkpoint summary: projection inputs, split strategy, change boundaries, rollback notes, execution topology, execution signals, task contexts, implementation directions, validation items, execute readiness checks, completion evidence, validation handoff, failure routing, and execute readiness.

## Forbidden

- Do not implement code.
- Do not run validation commands as tasks-stage completion evidence.
- Do not silently advance to `/sdd-execute`.
- Do not split work so multiple tasks rewrite the same rollback unit without explicit overlap reason, dependency order, and rollback strategy.
- Do not create background write work or work-type agent packs.
- Do not make task bodies a full copy of spec/plan text or a direct-reference index that forces execute to reconstruct context.

## Success criteria

- Each task gives execute enough projected context from accepted spec/plan to know task kind, primary lane, where to start, what to change or verify first, the change boundary/scope, completion evidence, validation handoff, and failure routing.
- Structured anchors stay minimal and supportive; blocking task gaps, ownership overlaps, rollback risks, and unresolved execution questions are surfaced before execute.

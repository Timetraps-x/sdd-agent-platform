# Phase 9.3 Tasks — Tasks-to-Verifies Stage Collaboration Runtime

## PHASE9.3-1 — Add tasks-stage artifact contracts

### Acceptance

- `runs/<branch>/tasks/*.md` frontmatter can represent task slicing, tasks review, and tasks manager closure artifacts.
- Runtime stores refs/hashes/frontmatter projection only.

## PHASE9.3-2 — Derive tasks work order

### Acceptance

- Work order consumes accepted plan refs/hashes and exposes constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and rework policy.
- Work order does not dispatch tasks-manager, tasks-drafter, task-slicer, tasks-reviewer, or skills; those are selected by `StageCollaborationContract(tasks)`.

## PHASE9.3-2a — Register tasks collaboration contract

### Acceptance

- `tasks-manager + LLM` or deterministic adapter authors `StageCollaborationContract(tasks)` from the work order.
- Runtime validates selected agents, skills/materials, evidence contracts, writable surfaces, permissions, and `allowAutoNextStage=false`.
- Runtime stores collaboration-contract ref/hash/status/projection in SQLite, not the full Markdown body or LLM rationale.

## PHASE9.3-3 — Reconcile tasks closure

### Acceptance

- Runtime validates current `specs/<branch>/tasks.md` hash against review and manager artifacts under a validated collaboration contract.
- Runtime validates task ids and acceptance refs are computable enough for downstream verifies.
- Missing/stale/blocking artifacts or invalid collaboration contract produce next-action/rejection.

## PHASE9.3-4 — Record tasks decision and handoff

### Acceptance

- Runtime records StageRuntimeDecision(tasks) and StageOutcome.
- Runtime records StageHandoffPacket(tasks -> verifies) with accepted tasks refs/hashes, collaboration contract ref/hash, and evidence refs.

## PHASE9.3-5 — Validate tasks-stage path

### Acceptance

- Tests cover ready, missing review, stale hash, invalid task ids, blocking review, invalid collaboration contract, exhausted rework, and authority violation.
- Temp validation proves canonical tasks, runs evidence, registered collaboration contract, and SQLite projections are linked.

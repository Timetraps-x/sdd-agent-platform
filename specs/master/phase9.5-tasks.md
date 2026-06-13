# Phase 9.5 Tasks — Do-to-Test Stage Collaboration Runtime

## PHASE9.5-1 — Add do-stage artifact contracts

### Acceptance

- `runs/<branch>/do/*.md` frontmatter can represent implementation, code review, debug, and do manager closure artifacts.
- Runtime stores refs/hashes/frontmatter projection only.

## PHASE9.5-2 — Derive do work order

### Acceptance

- Work order consumes accepted verifies refs/hashes and task boundary, then exposes constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and rework policy.
- Work order does not dispatch do-manager, implementer, code-reviewer, debugger, or skills; those are selected by `StageCollaborationContract(do)`.

## PHASE9.5-2a — Register do collaboration contract

### Acceptance

- `do-manager + LLM` or deterministic adapter authors `StageCollaborationContract(do)` from the work order.
- Runtime validates selected agents, skills/materials, evidence contracts, writable surfaces, permissions, and `allowAutoNextStage=false`.
- Runtime stores collaboration-contract ref/hash/status/projection in SQLite, not the full Markdown body or LLM rationale.

## PHASE9.5-3 — Capture implementation state

### Acceptance

- Runtime can record changed file refs/hashes as observed state without modifying files.
- Boundary violations or changed-file drift block closure.

## PHASE9.5-4 — Reconcile do closure

### Acceptance

- Runtime validates implementation state against review and manager artifacts under a validated collaboration contract.
- Missing/stale/blocking artifacts or invalid collaboration contract produce next-action/rejection.

## PHASE9.5-5 — Record do decision and handoff

### Acceptance

- Runtime records StageRuntimeDecision(do) and StageOutcome.
- Runtime records StageHandoffPacket(do -> test) with implementation state refs/hashes, collaboration contract ref/hash, and evidence refs.

## PHASE9.5-6 — Validate do-stage path

### Acceptance

- Tests cover ready, missing review, changed-file drift, stale verifies input, boundary violation, blocking review, invalid collaboration contract, exhausted rework, and authority violation.
- Temp validation proves observed implementation state, runs evidence, registered collaboration contract, and SQLite projections are linked.

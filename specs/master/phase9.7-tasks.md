# Phase 9.7 Tasks — Goal-Verify-to-Sync-Back Stage Collaboration Runtime

## PHASE9.7-1 — Add goal-verify artifact contracts

### Acceptance

- `runs/<branch>/goal-verify/*.md` frontmatter can represent goal verification, goal review, and goal-verify manager closure artifacts.
- Runtime stores refs/hashes/frontmatter projection only.

## PHASE9.7-2 — Derive goal-verify work order

### Acceptance

- Work order consumes accepted test refs/hashes and upstream truth refs, then exposes constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and rework policy.
- Work order does not dispatch goal-verify-manager, goal-validator, goal-reviewer, or skills; those are selected by `StageCollaborationContract(goal-verify)`.

## PHASE9.7-2a — Register goal-verify collaboration contract

### Acceptance

- `goal-verify-manager + LLM` or deterministic adapter authors `StageCollaborationContract(goal-verify)` from the work order.
- Runtime validates selected agents, skills/materials, evidence contracts, writable surfaces, permissions, and `allowAutoNextStage=false`.
- Runtime stores collaboration-contract ref/hash/status/projection in SQLite, not the full Markdown body or LLM rationale.

## PHASE9.7-3 — Reconcile goal verification

### Acceptance

- Runtime validates acceptance coverage and durable gap state against review and manager artifacts under a validated collaboration contract.
- Missing coverage, open gaps, or invalid collaboration contract block closure.

## PHASE9.7-4 — Record goal decision and downstream truth input

### Acceptance

- Runtime records StageRuntimeDecision(goal-verify) and StageOutcome.
- Historical runtime recorded StageHandoffPacket(goal-verify -> sync-back); Phase 9.11+ active topology records truthAlignment/ship gate input instead.

## PHASE9.7-5 — Validate goal-verify path

### Acceptance

- Tests cover ready, missing coverage, stale test input, open gap, blocking review, invalid collaboration contract, exhausted rework, and authority violation.

- Temp validation proves goal verification evidence, registered collaboration contract, and SQLite projections are linked.

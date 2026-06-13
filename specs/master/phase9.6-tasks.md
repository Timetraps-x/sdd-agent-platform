# Phase 9.6 Tasks — Test-to-Goal-Verify Stage Collaboration Runtime

## PHASE9.6-1 — Add test-stage artifact contracts

### Acceptance

- `runs/<branch>/test/*.md` frontmatter can represent test execution, validation, test review, and test manager closure artifacts.
- Runtime stores refs/hashes/frontmatter projection only.

## PHASE9.6-2 — Derive test work order

### Acceptance

- Work order consumes accepted do refs/hashes and verify contract refs, then exposes constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and rework policy.
- Work order does not dispatch test-manager, test-runner, validator, test-reviewer, or skills; those are selected by `StageCollaborationContract(test)`.

## PHASE9.6-2a — Register test collaboration contract

### Acceptance

- `test-manager + LLM` or deterministic adapter authors `StageCollaborationContract(test)` from the work order.
- Runtime validates selected agents, skills/materials, evidence contracts, writable surfaces, permissions, and `allowAutoNextStage=false`.
- Runtime stores collaboration-contract ref/hash/status/projection in SQLite, not the full Markdown body or LLM rationale.

## PHASE9.6-3 — Link structured test evidence

### Acceptance

- Runtime links registered test artifacts to test_runs/test_steps and acceptance evidence maps.
- Missing or unmapped evidence blocks closure.

## PHASE9.6-4 — Reconcile test closure

### Acceptance

- Runtime validates test result state against review and manager artifacts under a validated collaboration contract.
- Failed/blocking/flaky-without-policy evidence or invalid collaboration contract produces next-action/rejection.

## PHASE9.6-5 — Record test decision and handoff

### Acceptance

- Runtime records StageRuntimeDecision(test) and StageOutcome.
- Runtime records StageHandoffPacket(test -> goal-verify) with accepted test evidence refs and collaboration contract ref/hash.

## PHASE9.6-6 — Validate test-stage path

### Acceptance

- Tests cover ready, missing command evidence, stale do input, failing tests, unmapped acceptance evidence, blocking review, invalid collaboration contract, exhausted rework, and authority violation.
- Temp validation proves structured test evidence, runs evidence, registered collaboration contract, and SQLite projections are linked.

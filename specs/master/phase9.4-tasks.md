# Phase 9.4 Tasks — Verifies-to-Do Stage Collaboration Runtime

## PHASE9.4-1 — Add verifies-stage artifact contracts

### Acceptance

- `runs/<branch>/verifies/*.md` frontmatter can represent verification design, verifies review, and verifies manager closure artifacts.
- Runtime stores refs/hashes/frontmatter projection only.

## PHASE9.4-2 — Derive verifies work order

### Acceptance

- Work order consumes accepted tasks refs/hashes and exposes constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and rework policy.
- Work order does not dispatch verifies-manager, verifies-drafter, verifies-reviewer, or skills; those are selected by `StageCollaborationContract(verifies)`.

## PHASE9.4-2a — Register verifies collaboration contract

### Acceptance

- `verifies-manager + LLM` or deterministic adapter authors `StageCollaborationContract(verifies)` from the work order.
- Runtime validates selected agents, skills/materials, evidence contracts, writable surfaces, permissions, and `allowAutoNextStage=false`.
- Runtime stores collaboration-contract ref/hash/status/projection in SQLite, not the full Markdown body or LLM rationale.

## PHASE9.4-3 — Reconcile verifies closure

### Acceptance

- Runtime validates current `specs/<branch>/verify.md` hash against review and manager artifacts under a validated collaboration contract.
- Runtime validates acceptance coverage summary is computable for downstream do/test.
- Missing/stale/blocking artifacts or invalid collaboration contract produce next-action/rejection.

## PHASE9.4-4 — Record verifies decision and handoff

### Acceptance

- Runtime records StageRuntimeDecision(verifies) and StageOutcome.
- Runtime records StageHandoffPacket(verifies -> do) with accepted verify refs/hashes, collaboration contract ref/hash, and evidence refs.

## PHASE9.4-5 — Validate verifies-stage path

### Acceptance

- Tests cover ready, missing review, stale hash, incomplete coverage, blocking review, invalid collaboration contract, exhausted rework, and authority violation.
- Temp validation proves canonical verify contract, runs evidence, registered collaboration contract, and SQLite projections are linked.

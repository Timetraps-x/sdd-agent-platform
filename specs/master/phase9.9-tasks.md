# Phase 9.9 Tasks — Ship Stage Collaboration Runtime

## PHASE9.9-1 — Add ship artifact contracts

### Acceptance

- `runs/<branch>/ship/*.md` frontmatter can represent ship readiness, release review, and ship manager closure artifacts.
- Runtime stores refs/hashes/frontmatter projection only.

## PHASE9.9-2 — Derive ship work order

### Acceptance

- Work order consumes accepted sync-back refs/hashes and exposes constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and rework policy.
- Work order does not dispatch ship-manager, ship-validator, release-reviewer, release-drafter, or skills; those are selected by `StageCollaborationContract(ship)`.

## PHASE9.9-2a — Register ship collaboration contract

### Acceptance

- `ship-manager + LLM` or deterministic adapter authors `StageCollaborationContract(ship)` from the work order.
- Runtime validates selected agents, skills/materials, evidence contracts, writable surfaces, permissions, side-effect ceilings, and terminal stage constraints.
- Runtime stores collaboration-contract ref/hash/status/projection in SQLite, not the full Markdown body or LLM rationale.

## PHASE9.9-3 — Validate readiness inputs

### Acceptance

- Runtime validates accepted upstream chain, doctor/capability health, repairs/gaps/migrations, and optional release doc hash.
- Open blockers prevent ship-ready decision.

## PHASE9.9-4 — Reconcile ship closure

### Acceptance

- Runtime validates readiness/review/manager artifacts against current runtime truth under a validated collaboration contract.
- Missing/stale/blocking artifacts or invalid collaboration contract produce next-action/rejection.

## PHASE9.9-5 — Record final ship decision

### Acceptance

- Runtime records StageRuntimeDecision(ship), StageOutcome, and final readiness projection.
- Runtime performs no external release side effects; Orchestrator may report readiness only.

## PHASE9.9-6 — Validate ship-stage path

### Acceptance

- Tests cover ready, missing release review, stale sync-back input, open blockers, release doc drift, invalid collaboration contract, exhausted rework, and authority violation.
- Temp validation proves upstream truth, readiness evidence, registered collaboration contract, and SQLite final readiness projection are linked.

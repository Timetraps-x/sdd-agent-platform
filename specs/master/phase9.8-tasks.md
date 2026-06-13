# Phase 9.8 Tasks — Historical Sync-Back-to-Ship Baseline

This phase is retained as historical baseline after Phase 9.11; active consistency moves to truthAlignment/truthReconciliation.

## PHASE9.8-1 — Add sync-back artifact contracts

### Acceptance

- `runs/<branch>/sync-back/*.md` frontmatter can represent sync-back proposal, sync-back review, and sync-back manager closure artifacts.
- Runtime stores refs/hashes/frontmatter projection only.

## PHASE9.8-2 — Derive sync-back work order

### Acceptance

- Work order consumes accepted goal-verify refs/hashes and exposes constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and rework policy.
- Work order does not dispatch sync-back-manager, doc-sync/proposer, sync-back-reviewer, or skills; those are selected by `StageCollaborationContract(sync-back)`.

## PHASE9.8-2a — Register sync-back collaboration contract

### Acceptance

- `sync-back-manager + LLM` or deterministic adapter authors `StageCollaborationContract(sync-back)` from the work order.
- Runtime validates selected agents, skills/materials, evidence contracts, writable surfaces, permissions, and `allowAutoNextStage=false`.
- Runtime stores collaboration-contract ref/hash/status/projection in SQLite, not the full Markdown body or LLM rationale.

## PHASE9.8-3 — Record observed document hashes

### Acceptance

- Runtime records observed canonical doc refs/hashes without writing docs.
- Hash drift or denied policy blocks closure.

## PHASE9.8-4 — Reconcile sync-back closure

### Acceptance

- Runtime validates proposal/review/manager artifacts against observed docs and policy under a validated collaboration contract.
- Missing/stale/blocking artifacts or invalid collaboration contract produce next-action/rejection.

## PHASE9.8-5 — Record historical sync-back decision and handoff

### Acceptance

- Runtime records sync_back_decision, StageRuntimeDecision(sync-back), and StageOutcome.
- Historical runtime records StageHandoffPacket(sync-back -> ship) with collaboration contract ref/hash; Phase 9.11+ active topology must not require this handoff.

## PHASE9.8-6 — Validate sync-back path

### Acceptance

- Tests cover ready, missing review, stale goal-verify input, observed hash drift, policy denial, blocking review, invalid collaboration contract, exhausted rework, and authority violation.
- Temp validation proves observed document hashes, runs evidence, registered collaboration contract, and SQLite projections are linked.

# Phase 9.2 Tasks — Plan-to-Tasks Stage Collaboration Runtime

## PHASE9.2-1 — Add plan-stage artifact contracts

### Acceptance

- `runs/<branch>/plan/*.md` frontmatter can represent plan scout/capability, plan review, and plan manager closure artifacts.
- Runtime stores refs/hashes/frontmatter projection only, not Markdown bodies.

## PHASE9.2-2 — Derive plan work order

### Acceptance

- Plan work order consumes accepted spec handoff refs/hashes and exposes constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and rework policy.
- Work order does not dispatch plan-manager, plan-drafter, plan-reviewer, or skills; those are selected by `StageCollaborationContract(plan)`.
- Derivation does not mutate workflow truth.

## PHASE9.2-2a — Register plan collaboration contract

### Acceptance

- `plan-manager + LLM` or deterministic adapter authors `StageCollaborationContract(plan)` from the work order.
- Runtime validates selected agents, skills/materials, evidence contracts, writable surfaces, permissions, and `allowAutoNextStage=false`.
- Runtime stores collaboration-contract ref/hash/status/projection in SQLite, not the full Markdown body or LLM rationale.

## PHASE9.2-3 — Reconcile plan closure

### Acceptance

- Runtime validates current `specs/<branch>/plan.md` hash against review and manager artifacts under a validated collaboration contract.
- Approved review plus manager closure can accept plan when lifecycle allows.
- Missing/stale/blocking artifacts or invalid collaboration contract produce next-action/rejection, not accepted plan.

## PHASE9.2-4 — Record plan decision and handoff

### Acceptance

- Runtime records StageRuntimeDecision(plan) and StageOutcome.
- Runtime records StageHandoffPacket(plan -> tasks) with accepted plan refs/hashes, collaboration contract ref/hash, and evidence refs.
- Runtime does not generate Markdown handoff artifacts or auto-run tasks.

## PHASE9.2-5 — Validate plan-stage path

### Acceptance

- Tests cover ready, missing review, stale hash, blocking review, invalid collaboration contract, exhausted rework, and authority violation.
- Temp validation proves `specs/<branch>/plan.md`, `runs/<branch>/plan/*.md`, registered collaboration contract, and SQLite projections are linked.

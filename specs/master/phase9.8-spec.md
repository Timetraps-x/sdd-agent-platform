# Phase 9.8 Spec — Historical Sync-Back-to-Ship Baseline

## Goal

Define the historical sync-back closure that was validated in Phase 9.10, while marking it superseded as an active happy-path stage by Phase 9.11+ truthAlignment/truthReconciliation.

Historical baseline flow:

```text
accepted goal-verify handoff
  -> RuntimeNextAction.enter_stage(sync-back)
  -> StageWorkOrder(sync-back) carrying accepted goal-verify refs/hashes, constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy
  -> sync-back-manager + LLM produce StageCollaborationContract(sync-back)
      selects sync-back-stage agent roles, skills, materials, evidence strategy, checkpoints, and rework handling
  -> runtime registers/validates StageCollaborationContract ref/hash/projection in SQLite
  -> validated contract drives doc-sync/reviewer agent-team execution
      agent-team/stage-manager write runs/<branch>/sync-back/*.md artifacts and may update canonical docs only when policy/work order allows
  -> runtime registers refs/frontmatter/hashes into SQLite
  -> runtime validates accepted goal-verify input, policy, observed document hashes, review/manager closure, and collaboration-contract validity
  -> runtime records sync_back_decision only when observed docs and evidence are fresh
  -> StageRuntimeDecision(sync-back), StageOutcome, and StageHandoffPacket(sync-back -> ship)
```

Runtime must not generate or modify Markdown.

## In scope

- Sync-back-stage `StageWorkOrder` and `StageCollaborationContract`.
- Runtime registration/validation projection for sync-back collaboration contracts.
- Artifact frontmatter contracts for agent-authored `runs/<branch>/sync-back/*.md`.
- Observed canonical document refs/hash projection.
- Historical runtime-owned sync-back -> ship handoff projection; Phase 9.14 active ship gate consumes truthAlignment/reconciliation instead.
- Rejection/next-action cases for missing review, stale goal-verify input, stale document hash, denied policy, blocking review, invalid collaboration contract, exhausted rework, and authority violations.

## Out of scope

- Ship readiness decision.
- External publish/release side effects.
- Runtime-authored Markdown or runtime-applied doc edits.

## Acceptance criteria

- AC-1: Historical ready validation links observed canonical doc hashes, `runs/<branch>/sync-back/*.md`, registered collaboration-contract projection, and SQLite projections.
- AC-2: Historical runtime requires fresh accepted goal-verify input before accepting sync-back decision.
- AC-3: Historical runtime accepts sync-back closure only after policy-compliant proposal, observed document hashes, non-blocking review, and manager closure artifacts match a validated collaboration contract.
- AC-4: Historical runtime writes StageRuntimeDecision(sync-back), StageOutcome, and StageHandoffPacket(sync-back -> ship) without writing Markdown; Phase 9.11+ active topology must not require this handoff.
- AC-5: Missing/stale/policy-blocked/authority-violating cases produce actionable next-action or rejection with no applied sync-back truth.
- AC-6: Stage-internal rework exhaustion produces ReworkExhaustedReport and classified StageOutcome for Orchestrator.

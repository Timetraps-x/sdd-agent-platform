# Phase 9.9 Spec — Ship Stage Collaboration Runtime

## Goal

Extend the Phase 9 artifact/runtime contract to ship final readiness. Historical Phase 9.10 consumed accepted sync-back handoff; Phase 9.14 active ship gate consumes truthAlignment/truthReconciliation instead.

```text
accepted upstream truth + aligned/reconciled truth
  -> RuntimeNextAction.enter_stage(ship)
  -> StageWorkOrder(ship) carrying accepted upstream chain refs/hashes, constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy
  -> ship-manager + LLM produce StageCollaborationContract(ship)
      selects ship-stage agent roles, skills, materials, evidence strategy, checkpoints, and rework handling
  -> runtime registers/validates StageCollaborationContract ref/hash/projection in SQLite
  -> validated contract drives release/readiness agent-team execution
      agent-team/stage-manager write specs/<branch>/release.md when required and runs/<branch>/ship/*.md artifacts with frontmatter contracts
  -> runtime registers refs/frontmatter/hashes into SQLite
  -> runtime validates accepted upstream chain, truthAlignment/reconciliation state, doctor/capability/repair/gap status, release doc hash, review/manager closure, and collaboration-contract validity
  -> runtime records StageRuntimeDecision(ship), StageOutcome, and final ship readiness decision
```

Runtime must not generate or modify Markdown or perform external release side effects.

## In scope

- Ship-stage `StageWorkOrder` and `StageCollaborationContract`.
- Runtime registration/validation projection for ship collaboration contracts.
- Artifact frontmatter contracts for agent-authored `runs/<branch>/ship/*.md`.
- Optional `specs/<branch>/release.md` observed ref/hash validation when release artifact is required.
- Runtime-owned final ship readiness projection; Orchestrator may report readiness but must not publish/deploy/release.
- Rejection/next-action cases for missing review, unresolved truth drift, stale accepted evidence, open blockers, capability gaps, repair/migration issues, release doc drift, invalid collaboration contract, exhausted rework, and authority violations.

## Out of scope

- Publishing package, pushing code, creating releases, or external deployment side effects.
- Overall scheduler.
- Runtime-authored Markdown artifacts.

## Acceptance criteria

- AC-1: Ready validation links accepted upstream truth, optional release doc hash, `runs/<branch>/ship/*.md`, registered collaboration-contract projection, and SQLite final readiness projection.
- AC-2: Phase 9.14 active runtime requires fresh accepted upstream evidence plus aligned/reconciled truth before ship readiness can pass.
- AC-3: Runtime validates doctor/capability/repair/gap state before recording final ready.
- AC-4: Runtime writes StageRuntimeDecision(ship), StageOutcome, and final readiness projection without writing Markdown or performing release side effects.
- AC-5: Missing/stale/blocking/capability/repair/authority-violating cases produce actionable next-action or rejection with no ship-ready decision.
- AC-6: Stage-internal rework exhaustion produces ReworkExhaustedReport and classified StageOutcome for Orchestrator.

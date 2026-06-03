# Phase 9.7 Spec — Goal-Verify Stage Collaboration Runtime

## Goal

Extend the Phase 9 artifact/runtime contract to goal-verify closure.

```text
accepted test handoff
  -> RuntimeNextAction.enter_stage(goal-verify)
  -> StageWorkOrder(goal-verify) carrying accepted test refs/hashes, constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy
  -> goal-verify-manager + LLM produce StageCollaborationContract(goal-verify)
      selects goal-verify-stage agent roles, skills, materials, evidence strategy, checkpoints, and rework handling
  -> runtime registers/validates StageCollaborationContract ref/hash/projection in SQLite
  -> validated contract drives validator/reviewer agent-team execution
      agent-team/stage-manager write runs/<branch>/goal-verify/*.md artifacts with frontmatter contracts
  -> runtime registers refs/frontmatter/hashes into SQLite
  -> runtime validates accepted upstream truth, test evidence, acceptance coverage, review/manager closure, and collaboration-contract validity
  -> runtime accepts goal verification only when complete and fresh
  -> StageRuntimeDecision(goal-verify), StageOutcome, and downstream truth input; historical Phase 9.10 baseline also recorded StageHandoffPacket(goal-verify -> sync-back)
```

Runtime must not generate or modify Markdown.

## In scope

- Goal-verify-stage `StageWorkOrder` and `StageCollaborationContract`.
- Runtime registration/validation projection for goal-verify collaboration contracts.
- Artifact frontmatter contracts for agent-authored `runs/<branch>/goal-verify/*.md`.
- Acceptance coverage/gap projection linkage.
- Runtime-owned downstream truth input projection; historical baseline recorded goal-verify -> sync-back handoff, while Phase 9.11+ active topology feeds truthAlignment/ship gate.
- Rejection/next-action cases for missing coverage, stale test input, durable gaps, blocking review, invalid collaboration contract, exhausted rework, and authority violations.

## Out of scope

- Sync-back apply.
- Ship readiness.
- Overall scheduler.
- Runtime-authored Markdown artifacts.

## Acceptance criteria

- AC-1: Ready validation links `runs/<branch>/goal-verify/*.md`, registered collaboration-contract projection, accepted upstream truth refs, and SQLite projections.
- AC-2: Runtime requires fresh accepted test input before accepting goal verification.
- AC-3: Runtime accepts goal closure only after complete coverage, non-blocking review, and manager closure artifacts match a validated collaboration contract.
- AC-4: Runtime writes StageRuntimeDecision(goal-verify), StageOutcome, and downstream truth input without writing Markdown; historical Phase 9.10 baseline recorded StageHandoffPacket(goal-verify -> sync-back).
- AC-5: Missing/stale/gap/blocking/authority-violating cases produce actionable next-action or rejection with no accepted goal verification.
- AC-6: Stage-internal rework exhaustion produces ReworkExhaustedReport and classified StageOutcome for Orchestrator.

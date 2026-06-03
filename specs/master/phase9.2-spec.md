# Phase 9.2 Spec — Plan-to-Tasks Stage Collaboration Runtime

## Goal

Extend the Phase 9.1 artifact/runtime contract to the plan stage without introducing overall cross-stage scheduling.

The plan stage must operate as:
```text
accepted spec handoff
  -> RuntimeNextAction.enter_stage(plan)
  -> StageWorkOrder(plan) carrying accepted spec refs/hashes, constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy
  -> plan-manager + LLM produce StageCollaborationContract(plan)
      selects plan-stage agent roles, skills, materials, evidence strategy, checkpoints, and rework handling
  -> runtime registers/validates StageCollaborationContract ref/hash/projection in SQLite
  -> validated contract drives plan agent-team execution
      agent-team/stage-manager write specs/<branch>/plan.md and runs/<branch>/plan/*.md artifacts with frontmatter contracts
  -> runtime registers refs/frontmatter/hashes into SQLite
  -> runtime validates current plan hash, accepted spec input, review/manager closure, lifecycle legality, and collaboration-contract validity
  -> runtime accepts specs/<branch>/plan.md only when reviewed and fresh
  -> StageRuntimeDecision(plan), StageOutcome, and StageHandoffPacket(plan -> tasks)
```

Runtime must not generate or modify Markdown.

## In scope

- Plan-stage `StageWorkOrder` and `StageCollaborationContract`.
- Runtime registration/validation projection for plan collaboration contracts.
- Plan artifact frontmatter contracts for agent-authored `runs/<branch>/plan/*.md`.
- Generic enough stage artifact registration to cover plan evidence without duplicating spec-only logic.
- Plan closure derived from registered collaboration-contract and artifact refs/hashes/frontmatter.
- Accepted `specs/<branch>/plan.md` refs/hashes and contract hash.
- Runtime-owned plan -> tasks handoff projection; Orchestrator may surface it but must not auto-run tasks.
- Rejection/next-action cases for missing review, stale spec input, stale plan hash, blocking findings, invalid collaboration contract, exhausted rework, and authority violations.

## Out of scope

- Tasks/verifies/do/test/ship implementation.
- Overall scheduler or auto-forward execution.
- Runtime-authored Markdown artifacts.
- Treating manager/reviewer text as workflow truth.

## Acceptance criteria

- AC-1: Ready validation links `specs/<branch>/plan.md`, `runs/<branch>/plan/*.md`, registered collaboration-contract projection, and SQLite projections.
- AC-2: Runtime requires fresh accepted spec input before accepting plan.
- AC-3: Runtime accepts reviewed current plan refs/hashes only after approved review and manager closure artifacts match the current plan hash and validated collaboration contract.
- AC-4: Runtime writes StageRuntimeDecision(plan), StageOutcome, and StageHandoffPacket(plan -> tasks) projections without writing Markdown.
- AC-5: Missing/stale/blocking/authority-violating cases produce actionable next-action or rejection with no accepted plan.
- AC-6: Stage-internal rework exhaustion produces ReworkExhaustedReport and classified StageOutcome for Orchestrator; Orchestrator does not perform plan-stage rework.
- AC-7: Status/doctor expose compact plan collaboration health.

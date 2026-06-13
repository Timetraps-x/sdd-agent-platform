# Phase 9.3 Spec — Tasks-to-Verifies Stage Collaboration Runtime

## Goal

Extend the Phase 9 stage artifact/runtime contract to tasks closure without introducing overall scheduling.

```text
accepted plan handoff
  -> RuntimeNextAction.enter_stage(tasks)
  -> StageWorkOrder(tasks) carrying accepted plan refs/hashes, constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy
  -> tasks-manager + LLM produce StageCollaborationContract(tasks)
      selects tasks-stage agent roles, skills, materials, evidence strategy, checkpoints, and rework handling
  -> runtime registers/validates StageCollaborationContract ref/hash/projection in SQLite
  -> validated contract drives tasks agent-team execution
      agent-team/stage-manager write specs/<branch>/tasks.md and runs/<branch>/tasks/*.md artifacts with frontmatter contracts
  -> runtime registers refs/frontmatter/hashes into SQLite
  -> runtime validates current tasks hash, accepted plan input, review/manager closure, task id/acceptance computability, and collaboration-contract validity
  -> runtime accepts specs/<branch>/tasks.md only when reviewed and fresh
  -> StageRuntimeDecision(tasks), StageOutcome, and StageHandoffPacket(tasks -> verifies)
```

Runtime must not generate or modify Markdown.

## In scope

- Tasks-stage `StageWorkOrder` and `StageCollaborationContract`.
- Runtime registration/validation projection for tasks collaboration contracts.
- Artifact frontmatter contracts for agent-authored `runs/<branch>/tasks/*.md`.
- Tasks closure derived from registered collaboration-contract and artifact refs/hashes/frontmatter.
- Accepted `specs/<branch>/tasks.md` refs/hashes and contract hash.
- Runtime-owned tasks -> verifies handoff projection; Orchestrator may surface it but must not auto-run verifies.
- Rejection/next-action cases for missing review, stale plan input, stale tasks hash, duplicate/invalid task ids, blocking findings, invalid collaboration contract, exhausted rework, and authority violations.

## Out of scope

- Verifies/do/test/ship execution.
- Task execution scheduling or parallel waves.
- Runtime-authored Markdown artifacts.

## Acceptance criteria

- AC-1: Ready validation links `specs/<branch>/tasks.md`, `runs/<branch>/tasks/*.md`, registered collaboration-contract projection, and SQLite projections.
- AC-2: Runtime requires fresh accepted plan input before accepting tasks.
- AC-3: Runtime accepts reviewed current tasks refs/hashes only after approved review and manager closure artifacts match a validated collaboration contract.
- AC-4: Runtime writes StageRuntimeDecision(tasks), StageOutcome, and StageHandoffPacket(tasks -> verifies) without writing Markdown.
- AC-5: Missing/stale/blocking/authority-violating cases produce actionable next-action or rejection with no accepted tasks.
- AC-6: Stage-internal rework exhaustion produces ReworkExhaustedReport and classified StageOutcome for Orchestrator.

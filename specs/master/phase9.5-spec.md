# Phase 9.5 Spec — Do-to-Test Stage Collaboration Runtime

## Goal

Extend the Phase 9 artifact/runtime contract to do closure. The do stage canonical surface is the implementer-authored workspace change set plus file hashes, not runtime-authored Markdown.

```text
accepted verifies handoff
  -> RuntimeNextAction.enter_stage(do)
  -> StageWorkOrder(do) carrying accepted verifies refs/hashes, task boundary, constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy
  -> do-manager + LLM produce StageCollaborationContract(do)
      selects do-stage agent roles, skills, materials, evidence strategy, checkpoints, and rework handling
  -> runtime registers/validates StageCollaborationContract ref/hash/projection in SQLite
  -> validated contract drives implementation agent-team execution
      implementer modifies workspace and agent-team/stage-manager write runs/<branch>/do/*.md artifacts with frontmatter contracts
  -> runtime registers refs/frontmatter/hashes into SQLite
  -> runtime validates accepted verifies input, task boundary, changed-file hashes, review/manager closure, and collaboration-contract validity
  -> runtime accepts implementation state only when reviewed and fresh
  -> StageRuntimeDecision(do), StageOutcome, and StageHandoffPacket(do -> test)
```

Runtime must not generate or modify Markdown or source files.

## In scope

- Do-stage `StageWorkOrder` and `StageCollaborationContract`.
- Runtime registration/validation projection for do collaboration contracts.
- Artifact frontmatter contracts for agent-authored `runs/<branch>/do/*.md`.
- Changed file refs/hash snapshot projection.
- Runtime-owned do -> test handoff projection; Orchestrator may surface it but must not auto-run test.
- Rejection/next-action cases for missing review, stale verifies input, changed-file drift, task boundary violation, blocking findings, invalid collaboration contract, exhausted rework, and authority violations.

## Out of scope

- Test command execution.
- Parallel do waves or overall scheduler.
- Runtime-authored Markdown or source modifications.

## Acceptance criteria

- AC-1: Ready validation links changed workspace file hashes, `runs/<branch>/do/*.md`, registered collaboration-contract projection, and SQLite projections.
- AC-2: Runtime requires fresh accepted verifies input before accepting implementation state.
- AC-3: Runtime accepts reviewed current implementation state only after approved code review and manager closure artifacts match changed-file hashes and a validated collaboration contract.
- AC-4: Runtime writes StageRuntimeDecision(do), StageOutcome, and StageHandoffPacket(do -> test) without writing Markdown or source files.
- AC-5: Missing/stale/blocking/boundary/authority-violating cases produce actionable next-action or rejection with no accepted implementation state.
- AC-6: Stage-internal rework exhaustion produces ReworkExhaustedReport and classified StageOutcome for Orchestrator.

# Phase 9.4 Spec — Verifies-to-Do Stage Collaboration Runtime

## Goal

Extend the Phase 9 artifact/runtime contract to verifies closure.

```text
accepted tasks handoff
  -> RuntimeNextAction.enter_stage(verifies)
  -> StageWorkOrder(verifies) carrying accepted tasks refs/hashes, constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy
  -> verifies-manager + LLM produce StageCollaborationContract(verifies)
      selects verifies-stage agent roles, skills, materials, evidence strategy, checkpoints, and rework handling
  -> runtime registers/validates StageCollaborationContract ref/hash/projection in SQLite
  -> validated contract drives verification agent-team execution
      agent-team/stage-manager write specs/<branch>/verify.md and runs/<branch>/verifies/*.md artifacts with frontmatter contracts
  -> runtime registers refs/frontmatter/hashes into SQLite
  -> runtime validates current verify hash, accepted tasks input, coverage computability, review/manager closure, and collaboration-contract validity
  -> runtime accepts specs/<branch>/verify.md only when reviewed and fresh
  -> StageRuntimeDecision(verifies), StageOutcome, and StageHandoffPacket(verifies -> do)
```

Runtime must not generate or modify Markdown.

## In scope

- Verifies-stage `StageWorkOrder` and `StageCollaborationContract`.
- Runtime registration/validation projection for verifies collaboration contracts.
- Artifact frontmatter contracts for agent-authored `runs/<branch>/verifies/*.md`.
- Accepted `specs/<branch>/verify.md` refs/hashes and contract hash.
- Runtime-owned verifies -> do handoff projection; Orchestrator may surface it but must not auto-run do.
- Rejection/next-action cases for missing review, stale tasks input, stale verify hash, incomplete acceptance coverage, blocking findings, invalid collaboration contract, exhausted rework, and authority violations.

## Out of scope

- Implementation or test command execution.
- Overall scheduler.
- Runtime-authored Markdown artifacts.

## Acceptance criteria

- AC-1: Ready validation links `specs/<branch>/verify.md`, `runs/<branch>/verifies/*.md`, registered collaboration-contract projection, and SQLite projections.
- AC-2: Runtime requires fresh accepted tasks input before accepting verify contract.
- AC-3: Runtime accepts reviewed current verify refs/hashes only after approved review and manager closure artifacts match a validated collaboration contract.
- AC-4: Runtime writes StageRuntimeDecision(verifies), StageOutcome, and StageHandoffPacket(verifies -> do) without writing Markdown.
- AC-5: Missing/stale/blocking/authority-violating cases produce actionable next-action or rejection with no accepted verify contract.
- AC-6: Stage-internal rework exhaustion produces ReworkExhaustedReport and classified StageOutcome for Orchestrator.

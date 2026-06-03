# Phase 9.6 Spec — Test-to-Goal-Verify Stage Collaboration Runtime

## Goal

Extend the Phase 9 artifact/runtime contract to test closure.

```text
accepted do handoff
  -> RuntimeNextAction.enter_stage(test)
  -> StageWorkOrder(test) carrying accepted do refs/hashes, constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy
  -> test-manager + LLM produce StageCollaborationContract(test)
      selects test-stage agent roles, skills, materials, evidence strategy, checkpoints, and rework handling
  -> runtime registers/validates StageCollaborationContract ref/hash/projection in SQLite
  -> validated contract drives test/validator agent-team execution
      agent-team/stage-manager write runs/<branch>/test/*.md artifacts with frontmatter contracts
  -> runtime registers refs/frontmatter/hashes into SQLite
  -> runtime validates accepted do input, test command evidence, acceptance mapping, review/manager closure, and collaboration-contract validity
  -> runtime accepts test evidence set only when policy passes
  -> StageRuntimeDecision(test), StageOutcome, and StageHandoffPacket(test -> goal-verify)
```

Runtime must not generate or modify Markdown.

## In scope

- Test-stage `StageWorkOrder` and `StageCollaborationContract`.
- Runtime registration/validation projection for test collaboration contracts.
- Artifact frontmatter contracts for agent-authored `runs/<branch>/test/*.md`.
- Structured test_runs/test_steps/accepted validation evidence projection.
- Runtime-owned test -> goal-verify handoff projection; Orchestrator may surface it but must not auto-run goal-verify.
- Rejection/next-action cases for missing command evidence, stale do input, failed tests, unmapped acceptance, blocking review, invalid collaboration contract, exhausted rework, and authority violations.

## Out of scope

- Goal-level verification.
- Overall scheduler or daemon-first test runner.
- Runtime-authored Markdown artifacts.

## Acceptance criteria

- AC-1: Ready validation links structured test projections, `runs/<branch>/test/*.md`, registered collaboration-contract projection, and SQLite closure truth.
- AC-2: Runtime requires fresh accepted do input before accepting test evidence.
- AC-3: Runtime accepts test closure only after mapped non-blocking validation evidence and manager closure artifacts match a validated collaboration contract.
- AC-4: Runtime writes StageRuntimeDecision(test), StageOutcome, and StageHandoffPacket(test -> goal-verify) without writing Markdown.
- AC-5: Missing/stale/failing/unmapped/authority-violating cases produce actionable next-action or rejection with no test PASS closure.
- AC-6: Stage-internal rework exhaustion produces ReworkExhaustedReport and classified StageOutcome for Orchestrator.

# Phase 9.5 Plan — Do-to-Test Stage Collaboration Runtime

## Approach

Reuse the verifies-stage implementation shape, but treat code/config changes as observed canonical state validated by file refs and hashes.

## Implementation steps

1. Extend generic stage artifact registration for `stage: 'do'`.
2. Add do-stage artifact contracts for implementation evidence, code review, debug evidence, and do manager closure.
3. Derive do `StageWorkOrder` from accepted verifies handoff, task boundary, lifecycle policy, runtime truth, evidence obligations, capability surfaces, advisory signals, and rework policy.
4. Register/validate `StageCollaborationContract(do)` so `do-manager + LLM` chooses do-stage team/skill/material/evidence/checkpoint plan within runtime constraints.
5. Capture/validate changed file refs/hashes without runtime modifying files.
6. Reconcile implementation state against registered collaboration-contract, review, and manager artifacts.
7. Persist implementation state projection, StageRuntimeDecision(do), StageOutcome, and do -> test handoff.
8. Add focused tests and temp validation.

## Constraints

- Runtime does not write Markdown or source files.
- No test execution in this phase.
- No scheduler or parallel wave execution.
- Agent/team text does not mark task done; runtime closure does.
- Runtime does not hard-dispatch do-stage agents or skills; `do-manager + LLM` chooses them through a runtime-validated collaboration contract.
- Stage-internal rework stops at the configured limit and returns a classified StageOutcome to Orchestrator.

## Verification

- Focused stage collaboration tests.
- Temp ready/non-ready do validation.
- Build/typecheck if compiled sources change.

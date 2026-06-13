# Phase 9.6 Plan — Test-to-Goal-Verify Stage Collaboration Runtime

## Approach

Reuse the do-stage implementation shape, but integrate existing test runtime projections and acceptance evidence maps as runtime-owned truth.

## Implementation steps

1. Extend generic stage artifact registration for `stage: 'test'`.
2. Add test-stage artifact contracts for test execution, validation, test review, and test manager closure.
3. Derive test `StageWorkOrder` from accepted do handoff, verify contract, lifecycle policy, runtime truth, evidence obligations, capability surfaces, advisory signals, and rework policy.
4. Register/validate `StageCollaborationContract(test)` so `test-manager + LLM` chooses test-stage team/skill/material/evidence/checkpoint plan within runtime constraints.
5. Register test evidence refs and persist structured test_runs/test_steps linkage.
6. Reconcile test closure from command evidence, acceptance mapping, review, and manager artifacts under the validated collaboration contract.
7. Persist accepted test evidence set, StageRuntimeDecision(test), StageOutcome, and test -> goal-verify handoff.
8. Add focused tests and temp validation.

## Constraints

- Runtime does not write Markdown.
- Command output is evidence input; runtime policy decides closure.
- No goal-level verification in this phase.
- Runtime does not hard-dispatch test-stage agents or skills; `test-manager + LLM` chooses them through a runtime-validated collaboration contract.
- Stage-internal rework stops at the configured limit and returns a classified StageOutcome to Orchestrator.

## Verification

- Focused stage collaboration/test runtime tests.
- Temp ready/non-ready test validation.
- Build/typecheck if compiled sources change.

# Phase 9.7 Plan — Goal-Verify Stage Collaboration Runtime

## Approach

Reuse the test-stage implementation shape, but validate the full accepted upstream chain and goal-level acceptance coverage before closure.

## Implementation steps

1. Extend generic stage artifact registration for `stage: 'goal-verify'`.
2. Add goal-verify artifact contracts for goal verification, goal review, and manager closure.
3. Derive goal-verify `StageWorkOrder` from accepted test handoff, upstream truth refs, lifecycle policy, evidence obligations, capability surfaces, advisory signals, and rework policy.
4. Register/validate `StageCollaborationContract(goal-verify)` so `goal-verify-manager + LLM` chooses goal-verify-stage team/skill/material/evidence/checkpoint plan within runtime constraints.
5. Reconcile goal verification from coverage evidence, durable gap state, review, and manager artifacts under the validated collaboration contract.
6. Persist goal verification decision, gap/rejection projections when needed, StageRuntimeDecision(goal-verify), StageOutcome, and downstream truth input; historical baseline emitted goal-verify -> sync-back handoff, while Phase 9.11+ active topology feeds truthAlignment/ship gate.
7. Add focused tests and temp validation.

## Constraints

- Runtime does not write Markdown.
- Goal verification must be computed from accepted refs/evidence maps, not free-form claims.
- No sync-back apply or ship decision in this phase; Phase 9.11 removes sync-back as active downstream stage.
- Runtime does not hard-dispatch goal-verify-stage agents or skills; `goal-verify-manager + LLM` chooses them through a runtime-validated collaboration contract.
- Stage-internal rework stops at the configured limit and returns a classified StageOutcome to Orchestrator.

## Verification

- Focused stage collaboration/goal verification tests.
- Temp ready/non-ready goal-verify validation.
- Build/typecheck if compiled sources change.

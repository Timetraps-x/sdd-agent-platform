# Phase 9.4 Plan — Verifies-to-Do Stage Collaboration Runtime

## Approach

Reuse the tasks-stage implementation shape and specialize closure validation for verification contract hash, acceptance coverage, command feasibility, and accepted tasks freshness.

## Implementation steps

1. Extend generic stage artifact registration for `stage: 'verifies'`.
2. Add verifies-stage artifact contracts for verification design, verifies review, and verifies manager closure.
3. Derive verifies `StageWorkOrder` from accepted tasks handoff, lifecycle policy, runtime truth, evidence obligations, capability surfaces, advisory signals, and rework policy.
4. Register/validate `StageCollaborationContract(verifies)` so `verifies-manager + LLM` chooses verifies-stage team/skill/material/evidence/checkpoint plan within runtime constraints.
5. Reconcile current `specs/<branch>/verify.md` against registered collaboration-contract, review, and manager artifacts.
6. Persist accepted verify refs/hashes, coverage summary projection, StageRuntimeDecision(verifies), StageOutcome, and verifies -> do handoff.
7. Add focused tests and temp validation.

## Constraints

- Runtime does not write Markdown.
- No implementation or test execution in this phase.
- Coverage must be policy-computable from structured refs/metadata, not free-form reviewer claims.
- Runtime does not hard-dispatch verifies-stage agents or skills; `verifies-manager + LLM` chooses them through a runtime-validated collaboration contract.
- Stage-internal rework stops at the configured limit and returns a classified StageOutcome to Orchestrator.

## Verification

- Focused stage collaboration tests.
- Temp ready/non-ready verifies validation.
- Build/typecheck if compiled sources change.

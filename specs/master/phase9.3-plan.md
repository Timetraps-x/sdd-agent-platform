# Phase 9.3 Plan — Tasks-to-Verifies Stage Collaboration Runtime

## Approach

Reuse the plan-stage implementation shape and specialize closure validation for task ids, task boundaries, acceptance refs, dependency metadata, and accepted plan freshness.

## Implementation steps

1. Extend generic stage artifact registration for `stage: 'tasks'`.
2. Add tasks-stage artifact contracts for task slicing, tasks review, and tasks manager closure.
3. Derive tasks `StageWorkOrder` from accepted plan handoff, lifecycle policy, runtime truth, evidence obligations, capability surfaces, advisory signals, and rework policy.
4. Register/validate `StageCollaborationContract(tasks)` so `tasks-manager + LLM` chooses task-stage team/skill/material/evidence/checkpoint plan within runtime constraints.
5. Reconcile current `specs/<branch>/tasks.md` against registered collaboration-contract, review, and manager artifacts.
6. Persist accepted tasks refs/hashes, task summary projection, StageRuntimeDecision(tasks), StageOutcome, and tasks -> verifies handoff.
7. Add focused tests and temp validation.

## Constraints

- Runtime does not write Markdown.
- No scheduler, no implementation execution, no parallel wave execution.
- Agent/team outputs remain candidate evidence until runtime closure accepts refs/hashes.
- Runtime does not hard-dispatch tasks-stage agents or skills; `tasks-manager + LLM` chooses them through a runtime-validated collaboration contract.
- Stage-internal rework stops at the configured limit and returns a classified StageOutcome to Orchestrator.

## Verification

- Focused stage collaboration tests.
- Temp ready/non-ready tasks validation.
- Build/typecheck if compiled sources change.

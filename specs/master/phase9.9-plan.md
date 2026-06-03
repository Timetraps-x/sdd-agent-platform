# Phase 9.9 Plan — Ship Stage Collaboration Runtime

## Approach

Reuse the sync-back-stage implementation shape, but make ship a terminal runtime decision rather than a handoff-producing stage.

## Implementation steps

1. Extend generic stage artifact registration for `stage: 'ship'`.
2. Add ship artifact contracts for readiness evidence, release review, and ship manager closure.
3. Derive ship `StageWorkOrder` from accepted sync-back handoff, lifecycle policy, runtime truth, evidence obligations, capability surfaces, advisory signals, and rework policy.
4. Register/validate `StageCollaborationContract(ship)` so `ship-manager + LLM` chooses ship-stage team/skill/material/evidence/checkpoint plan within runtime constraints.
5. Validate accepted upstream chain, doctor/capability health, repairs/gaps/migrations, and optional release doc hash.
6. Reconcile ship closure from readiness evidence, review, and manager artifacts under the validated collaboration contract.
7. Persist StageRuntimeDecision(ship), StageOutcome, and final readiness projection.
8. Add focused tests and temp validation.

## Constraints

- Runtime does not write Markdown.
- No external publish/release/deploy side effects.
- Ship readiness is runtime-owned; manager/reviewer/agent output is evidence only.
- Runtime does not hard-dispatch ship-stage agents or skills; `ship-manager + LLM` chooses them through a runtime-validated collaboration contract.
- Stage-internal rework stops at the configured limit and returns a classified StageOutcome to Orchestrator.
- Ship is terminal; Orchestrator may report readiness but must not publish, deploy, or release.

## Verification

- Focused stage collaboration/ship tests.
- Temp ready/non-ready ship validation.
- Build/typecheck if compiled sources change.

# Phase 9.2 Plan — Plan-to-Tasks Stage Collaboration Runtime

## Approach

Reuse the Phase 9.1 spec-stage structure, but generalize only where the plan stage needs it now.

## Implementation steps

1. Generalize stage artifact types so `RegisteredStageArtifact` can represent `stage: 'plan'` and plan-specific kind/producer/review/manager fields.
2. Add plan-stage `StageWorkOrder` derivation from accepted spec handoff, lifecycle policy, runtime truth, evidence obligations, capability surfaces, advisory signals, and rework policy.
3. Add `StageCollaborationContract(plan)` registration/validation so `plan-manager + LLM` owns team/skill/material/evidence/checkpoint choices within runtime constraints.
4. Add path/contract validation for agent-authored `runs/<branch>/plan/*.md` evidence selected by the validated collaboration contract.
5. Add plan closure reconciliation from registered collaboration-contract/artifact refs and current `specs/<branch>/plan.md` hash.
6. Persist plan closure, accepted plan refs/hashes, StageOutcome, and plan -> tasks handoff as SQLite projections.
7. Expose compact plan health in status/doctor if the surrounding status path is touched.
8. Add focused tests and temp validation fixtures with role-separated plan artifacts and collaboration-contract projection.

## Constraints

- Runtime does not write Markdown.
- `stageRunId` remains internal SQLite linkage only and never enters artifact paths.
- No overall scheduler or auto-forward beyond handoff projection.
- Keep changes narrow; do not migrate older do/test artifact systems unless required by the new path.
- Runtime does not hard-dispatch plan-stage agents or skills; `plan-manager + LLM` chooses them through a runtime-validated collaboration contract.
- Stage-internal rework stops at the configured limit and returns a classified StageOutcome to Orchestrator; Orchestrator does not perform plan-stage rework.

## Verification

- Focused stage collaboration tests including contract registration/validation and rework exhaustion.
- Temp ready/non-ready plan validation.
- Build/typecheck if compiled sources change.

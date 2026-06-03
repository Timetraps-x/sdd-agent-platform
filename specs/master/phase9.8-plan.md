# Phase 9.8 Plan — Historical Sync-Back-to-Ship Baseline

## Approach

Reuse the goal-verify-stage implementation shape for the historical baseline, but treat sync-back as superseded after Phase 9.11. Active consistency moves to truthAlignment/truthReconciliation; runtime still records observed refs/hashes only.

## Implementation steps

1. Extend generic stage artifact registration for `stage: 'sync-back'`.
2. Add sync-back artifact contracts for proposal, review, and manager closure.
3. Derive sync-back `StageWorkOrder` from accepted goal-verify handoff, lifecycle policy, runtime truth, evidence obligations, capability surfaces, advisory signals, and rework policy.
4. Register/validate `StageCollaborationContract(sync-back)` so `sync-back-manager + LLM` chooses sync-back-stage team/skill/material/evidence/checkpoint plan within runtime constraints.
5. Record observed canonical document refs/hashes without runtime writing docs.
6. Reconcile sync-back closure from policy, observed hashes, review, and manager artifacts under the validated collaboration contract.
7. Persist historical sync_back_decision, StageRuntimeDecision(sync-back), StageOutcome, and sync-back -> ship handoff; Phase 9.11+ active topology must not depend on this path.
8. Add focused tests and temp validation.

## Constraints

- Historical sync-back remains provenance only after Phase 9.11; do not expose it as an active happy path.
- Runtime does not write Markdown or apply doc edits.
- No ship decision in this phase.
- No external publish/release side effects.
- Runtime does not hard-dispatch sync-back-stage agents or skills; `sync-back-manager + LLM` chooses them through a runtime-validated collaboration contract.
- Stage-internal rework stops at the configured limit and returns a classified StageOutcome to Orchestrator.
- The handoff to ship is surfaced to Orchestrator but does not auto-run ship.

## Verification

- Focused stage collaboration/sync-back tests.
- Temp ready/non-ready sync-back validation.
- Build/typecheck if compiled sources change.

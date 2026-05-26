# Phase 8.8 Spec — Sync-back Capability Gate

## Goal

Make sync-back inspect/apply consume capability readiness and evidence classification while preserving SDD runtime authority over task completion writeback.

## Requirements

- Sync-back inspect shows required domains satisfied/missing, accepted/candidate/quarantined evidence, stale capability decisions, approval requirements, and next action.
- Sync-back apply only proceeds from accepted runtime evidence and apply policy.
- Capability suggestions may explain a proposal but cannot mark tasks complete.
- Expected policy blockers render structured Why/Next output.

## Acceptance criteria

- AC-1: Missing required capability evidence warns or blocks according to policy.
- AC-2: Quarantined evidence cannot make apply ready.
- AC-3: Accepted evidence and apply policy are both required for writeback.
- AC-4: Apply success returns to workflow status/next intent rather than unconditional ship.

## Out of scope

- Branch/global ship readiness.
- External source execution.
- Relaxing approval policy.

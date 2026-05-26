# Phase 8.12 Spec — Latest Eligible Run and Task-centric Evidence Read Model

## Goal

Make all workflow consumers resolve task evidence through a shared latest eligible run selector and task-centric evidence read model, with metadata-only Evidence Lookup available for locating evidence but not authorizing PASS.

## Requirements

- Latest eligible run selection is keyed by project root, partition, and task id.
- Selector returns selected, visible candidates, rejected candidates, compatibility, and reasons.
- Document compatibility is structured as `compatible`, `soft_stale`, `strict_stale`, or `incompatible`.
- Task evidence view reads canonical runtime tables and payload metadata, not sidecar/projection truth.
- Evidence Lookup supports metadata filters and active payload resolution.
- Status, run inspect, sync-back inspect, and doctor use the same selector/read model.

## Acceptance criteria

- AC-1: Status and sync-back inspect select the same latest eligible run for the same partition/task.
- AC-2: Archived, failed, strict-stale, and divergent runs are excluded from default apply eligibility.
- AC-3: Older compatible run can beat newer strict-stale run.
- AC-4: Sync-back doc mutation is classified compatible/soft-stale when it does not invalidate the task slice.
- AC-5: Task evidence view shows logical refs, resolved payloads, runtime activity, validation/test evidence, sync-back decision, and gaps.
- AC-6: Evidence Lookup locates metadata and active/candidate/rejected/superseded payloads without becoming gate truth.
- AC-7: CLI regression covers text/JSON output shape.

## Out of scope

- Advanced search, semantic retrieval, vector/graph indexing, full payload indexing, dashboard, compaction, promotion, retention scoring.

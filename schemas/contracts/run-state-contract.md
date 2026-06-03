# Run State Contract

## Header

- contract: `sdd-run-state-v1`
- version: `9.23.0`
- phase: `9.23`
- storage: `.sdd/runtime.sqlite`
- owner: `core/runtime-store`
- writer: runtime CLI/core SQLite writes
- readers: CLI status, doctor, resume, validator, workflow gate, future graph

## Purpose

Runtime state is the current workflow snapshot. It records lifecycle, task, validation-unit, gate, projection, and selected-evidence metadata needed to resume, audit, inspect gaps, and connect runtime facts to SDD semantic documents.

## Storage Boundary

- Mutable runtime facts live in `.sdd/runtime.sqlite`; runtime must not generate or modify Markdown.
- Stage evidence is agent-authored Markdown under `.sdd/runs/<branch>/<stage>/*.md` and is referenced by ref/hash only.
- Runtime state stores projection metadata, selected evidence pointers, gates, and statuses; it does not store Markdown bodies.
- Current readers must not treat per-run filesystem snapshots as authoritative workflow truth.
## Required Shape

```json
{
  "contract": "sdd-run-state-v1",
  "version": "9.23.0",
  "branch": "feature-x",
  "runtimeStore": ".sdd/runtime.sqlite",
  "status": "not_started|in_progress|blocked|ready|completed",
  "currentStage": "spec|plan|tasks|verifies|do|test|goal-verify|ship|null",
  "currentTask": null,
  "currentValidationUnit": null,
  "updatedAt": "ISO-8601",
  "projectConfigPath": ".sdd/project.yml",
  "sourceRefs": [{ "ref": "specs/<branch>/tasks.md", "hash": "sha256", "kind": "task_document" }],
  "selectedEvidence": [{ "ref": ".sdd/runs/<branch>/do/implementation-v1.md", "hash": "sha256", "status": "accepted" }],
  "lifecycleState": {},
  "taskStates": {},
  "validationUnitStates": {},
  "gates": {},
  "projections": {}
}
```

## Rules

- Runtime state is a current snapshot, not the audit history. Append-only runtime facts belong to SQLite events/ledger records.
- Large agent output belongs to stage evidence files under `.sdd/runs/<branch>/<stage>/*.md`, not inline state fields.
- `delegations` must use `sdd-delegation-liveness-v1` once delegation runtime exists.
- `lifecycleDecision` must use `sdd-lifecycle-decision-v1`.
- Evidence entries must use repo-relative stage evidence refs plus hashes; downstream gates consume selected accepted refs only.
## Extension Points

Add fields under existing object sections. Do not rename top-level keys without a new contract version.

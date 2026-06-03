# Event Log Contract

## Header

- contract: `sdd-event-log-v1`
- version: `9.23.0`
- phase: `9.23`
- storage: `.sdd/runtime.sqlite` event/ledger tables
- owner: `core/runtime-store`
- writer: runtime CLI/core append-only SQLite writes
- readers: doctor, resume, audit, validator, workflow gate, future graph

## Purpose

Runtime events are append-only SQLite history. Each record stores compact summaries plus refs/hashes to larger agent-authored stage evidence.

## Storage Boundary

- Events and ledger records live in `.sdd/runtime.sqlite`; runtime does not append Markdown logs.
- Stage evidence bodies live under `.sdd/runs/<branch>/<stage>/*.md` and are linked by ref/hash.
- Current audit readers consume SQLite event/ledger records and selected evidence pointers, not per-run filesystem logs.
## Record Shape

```json
{
  "contract": "sdd-event-log-v1",
  "version": "1.3.0",
  "time": "ISO-8601",
  "event": "run_started",
  "runId": "YYYYMMDD-001",
  "phase": null,
  "task": null,
  "agent": null,
  "summary": "short human-readable summary",
  "artifact": null,
  "data": {}
}
```

## Reserved Event Vocabulary

```text
run_started
lifecycle_decision_recorded
phase_started
phase_completed
task_selected
agent_started
agent_completed
agent_failed
review_passed
review_failed
debug_started
debug_completed
validation_passed
validation_failed
gap_created
gap_detected
gap_classified
gap_resolution_proposed
gap_resolved
gap_deferred
gap_escalated
truth_alignment_recorded
truth_reconciliation_recorded
delegation_started
delegation_completed
delegation_failed
delegation_timeout
delegation_cancelled
delegation_stale
delegation_recovered
stage_evidence_missing
stage_evidence_invalid
run_completed
```

## Rules

- Events are append-only; never rewrite old records to hide history.
- Event data should remain summary-level. Full output belongs in stage evidence files.
- Terminal events are required for blocking delegations.

- The reserved vocabulary is a static Phase 1.3 contract list, not a runtime implementation requirement.
- `gap_created` is reserved for durable gap record creation; `gap_detected` may precede classification or durable record creation.
- `delegation_stale` and `delegation_recovered` are reserved for liveness/recovery flows described by `sdd-delegation-liveness-v1`.
## Extension Points

New event types may be added if they are documented and do not change existing event semantics.

# Phase 9.19 Spec — Runtime SQLite Contract Projection P0

## Goal

Define the P0 boundary for runtime-owned SQLite contracts/projections without moving human semantic contracts out of Markdown.

## Problem

Not every SDD contract should be a `.md` file. Mutable state such as gaps, risk changes, lifecycle decisions, gates, selection pointers, and truth-alignment status changes frequently and should be updated as lightweight runtime state. Markdown remains the durable surface for semantic intent and agent-authored evidence.

## Storage boundary

```text
Markdown:
  specs/<branch>/spec.md
  specs/<branch>/plan.md
  specs/<branch>/tasks.md
  specs/<branch>/verify.md
  optional specs/<branch>/release.md
  runs/<branch>/<stage>/*.md

SQLite:
  lifecycle decisions
  risk signals
  stage runs
  handoffs
  gates
  gaps/blockers
  evidence refs and accepted evidence sets
  selection pointers
  truthAlignment
  truthReconciliation
  nextIntent
  audit events
```

## P0 projection inventory

```ts
interface RuntimeProjectionP0 {
  lifecycleDecisions: 'sqlite';
  riskSignals: 'sqlite';
  stageRuns: 'sqlite';
  stageHandoffs: 'sqlite';
  gates: 'sqlite';
  gapBlockers: 'sqlite';
  evidenceItems: 'sqlite-ref-hash-only';
  evidenceSets: 'sqlite-ref-hash-only';
  selectionPointers: 'sqlite';
  truthAlignment: 'sqlite';
  truthReconciliation: 'sqlite';
  stageRouteBindings: 'sqlite';
  nextIntent: 'sqlite-projection';
  auditEvents: 'sqlite';
}
```

## Required behavior

- Runtime is the only SQLite writer.
- Runtime registers Markdown refs, hashes, contract ids, producer, status, and validation metadata.
- Runtime does not store full Markdown bodies as authoritative semantic truth.
- Runtime does not create or mutate Markdown.
- Runtime read models are idempotent for the same refs/hashes/events.
- Hash/ref mismatch produces stale/blocked state, not silent repair.

## Acceptance criteria

- AC-1: P0 projection set is documented with writer and responsibility.
- AC-2: Markdown semantic contracts and SQLite mutable projections are separated.
- AC-3: Runtime close/status/doctor can explain projection freshness from refs/hashes.
- AC-4: Recomputing projections from the same inputs is deterministic.
- AC-5: Runtime never rewrites Markdown to update a mutable runtime state transition.

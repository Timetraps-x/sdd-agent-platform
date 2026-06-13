# Phase 9.19 Tasks — Runtime SQLite Contract Projection P0

## PHASE9.19-1 — Inventory runtime mutable state

### Acceptance

- Lifecycle decisions, risk signals, gaps, blockers, gates, handoffs, stage runs, evidence selection, truthAlignment, truthReconciliation, route binding, nextIntent, and audit events are classified.
- Each item has writer, storage, and consumer documented.

## PHASE9.19-2 — Map to existing SQLite primitives

### Acceptance

- Existing tables/primitives are reused where sufficient.
- New projection records are justified by current runtime authority needs.
- Markdown bodies remain outside runtime SQLite truth.

## PHASE9.19-3 — Harden ref/hash registration

### Acceptance

- Agent-authored Markdown is registered by normalized ref, hash, contract, producer, and status.
- Hash mismatch blocks or marks stale.
- Runtime does not rewrite Markdown.

## PHASE9.19-4 — Validate projection idempotency

### Acceptance

- Replaying close/status with unchanged refs/hashes produces stable projections.
- Replaying close creates no Markdown diffs.
- Doctor/status can explain stale projection reasons.

## Completion evidence

- PHASE9.19-1 completed: `RUNTIME_PROJECTION_P0_INVENTORY` classifies 14 mutable runtime-state categories with writer, storage primitive, responsibility, consumers, and `markdownBodyAuthority=false`.
- PHASE9.19-2 completed: P0 uses existing SQLite primitives and generic `projections` records for missing read models; Markdown semantic bodies remain outside runtime SQLite authority.
- PHASE9.19-3 completed: `phase9_19_ref_hash_registry` records normalized file-backed refs and hashes, blocks missing/unhashed/unsafe/stale refs, and treats non-file-backed refs as metadata-only.
- PHASE9.19-4 completed: focused tests and CLI status verification cover idempotent projection replay, stale ref diagnostics, and zero Markdown rewrite during freshness inspection.

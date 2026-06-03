# Phase 9.27 Tasks — Evidence Graph and Selection Pointer Authority

## Tasks

### T1 — Define evidence graph

Boundary: evidence record fields, scopes, producers, refs, hashes, and statuses.

Acceptance:
- Supports candidate, accepted, rejected, superseded, quarantined, stale.

### T2 — Define selection pointer freshness

Boundary: required metadata for stale-aware selected evidence.

Acceptance:
- Pointer can detect stale selected evidence using source hashes and schema/projector versions.

### T3 — Define downstream consumption rules

Boundary: specify how do/test/ship gates read accepted evidence.

Acceptance:
- Downstream never consumes raw latest file or raw directory listing.

### T4 — Define correction-run pollution prevention

Boundary: handling for appended do/test corrections.

Acceptance:
- Old evidence stays auditable but inactive unless selected.

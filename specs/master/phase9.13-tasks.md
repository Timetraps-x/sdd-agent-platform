# Phase 9.13 Tasks — Truth Reconciliation and Evidence Selection

## PHASE9.13-1 — Reuse evidence store primitives

### Acceptance

- Existing evidence set and selection pointer storage is reused where it fits.
- New model does not duplicate stored Markdown bodies.

## PHASE9.13-2 — Add accepted evidence set read model

### Acceptance

- Read model separates accepted, partial, superseded, rejected, quarantined, and stale refs.
- Downstream closes consume accepted refs only.

## PHASE9.13-3 — Add reconciliation decision projection

### Acceptance

- Reconciliation records owner stage, changed ref, old/new hash, change kind, semantic impact, preserved/superseded refs, and invalidated stages.

## PHASE9.13-4 — Add minimal rerun routing

### Acceptance

- Documentation catch-up can preserve evidence.
- Material changes invalidate the affected frontier only.

## PHASE9.13-5 — Add pollution regressions

### Acceptance

- Rejected/superseded/quarantined refs cannot leak into downstream accepted truth.

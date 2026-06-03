# Phase 9.12 Tasks — Truth Alignment Runtime Projection

## PHASE9.12-1 — Define projection contract

### Acceptance

- `sdd-truth-alignment-v1` shape records declared truth refs, accepted reality refs, status, owner stage, semantic impact, stale refs, invalidated stages, and reasons.

## PHASE9.12-2 — Build runtime read model

### Acceptance

- Read model derives from SQLite projections and refs/hashes.
- Missing or stale inputs block readiness instead of claiming alignment.

## PHASE9.12-3 — Expose status output

### Acceptance

- `sdd status --compact-json` and human status include truthAlignment summary.
- Output avoids sync-back happy-path language.

## PHASE9.12-4 — Add regressions

### Acceptance

- Tests cover aligned, missing, stale, and drift/update-required summaries.

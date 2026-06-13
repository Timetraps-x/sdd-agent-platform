# Phase 9.14 Tasks — Ship Gate from Truth Alignment

## PHASE9.14-1 — Replace ship sync-back dependency

### Acceptance

- Active ship close no longer requires `acceptedSyncBackRef` or `sync-back -> ship` handoff.
- Historical baseline remains documented only.

## PHASE9.14-2 — Enforce truth gate

### Acceptance

- Missing/stale/drifted/material-unresolved truthAlignment blocks ship.
- Aligned or validly reconciled truth can satisfy the gate.

## PHASE9.14-3 — Include truth refs in output

### Acceptance

- Ship closure refs and compact JSON include truthAlignment/reconciliation and accepted evidence selection refs/reasons.

## PHASE9.14-4 — Add regressions

### Acceptance

- Tests cover blocked and ready ship truth-gate cases.
- Tests assert no sync-back happy-path dependency remains.

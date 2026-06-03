# Phase 9.14 Plan — Ship Gate from Truth Alignment

## Approach

Change ship gate predicates and output shape only after topology, truthAlignment, and evidence selection exist. Keep ship a final stage-local closure; do not turn it into a scheduler.

## Implementation steps

1. Replace active sync-back input checks in ship close with truthAlignment/reconciliation checks.
2. Require fresh accepted goal verification and accepted evidence selection state.
3. Add gate issues for missing/stale/drifted/material unresolved truth.
4. Include truth gate refs/reasons in ship compact JSON and human output.
5. Update CLI regressions for legacy path and sync-back absence.
6. Update full-chain diagnostics final readiness expectations.

## Constraints

- Ship readiness remains runtime-owned.
- Ship manager/reviewer evidence cannot directly mark ship ready.
- Runtime writes SQLite projections only.

## Verification

- Ship close unit/regression cases for missing, stale, drifted, reconciled, and aligned truth.
- CLI compact JSON checks.
- Build and Phase 9.15 real LLM validation.

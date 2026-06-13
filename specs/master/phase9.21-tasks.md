# Phase 9.21 Tasks — Truth Reconciliation Routing and Minimal Rework Frontier

## PHASE9.21-1 — Define drift taxonomy and owner mapping

Status: completed

### Acceptance

- Documentation catch-up, clarification, acceptance change, scope change, implementation mismatch, validation mismatch, and gate-policy mismatch are represented.
- Each drift class maps to an owner stage and possible affected frontier.

## PHASE9.21-2 — Add reconciliation projection

Status: completed

### Acceptance

- `TruthReconciliationDecision` records changed ref/hash, semantic impact, preserved evidence, superseded evidence, invalidated stages, minimal frontier, and nextIntent.
- Reconciliation decisions are SQLite runtime projections/events.

## PHASE9.21-3 — Connect nextIntent routing

Status: completed

### Acceptance

- Drift routes to the owner stage or owning command bundle.
- Status explains the reason and affected frontier.
- No route recommends `sync-back` as active stage.

## PHASE9.21-4 — Validate minimal rerun

Status: completed

### Acceptance

- Docs-only catch-up preserves accepted do/test evidence when semantic impact allows it.
- Code-gap partial rerun appends new do/test attempts without redoing unaffected tasks by default.
- Superseded/quarantined evidence is excluded from downstream gates.

## Completion evidence

- `TruthReconciliationDecision` implemented as runtime projection in `packages/core/src/truth-reconciliation.ts`.
- `resolveWorkflowState` now records non-aligned truthAlignment reconciliation and routes `nextIntent.intent=reconcile_truth`.
- `/sdd:tasks` and `/sdd:test` bundle projections remain mapped to internal `verifies` and `goal-verify` runtime stages without restoring `sync-back`.
- `sdd status` and compact JSON expose `truthReconciliation`; `sdd ship --dry-run` blocks unresolved reconciliation with owner-manager next action.
- Focused validation passed in `phase9.21-validation.md`.

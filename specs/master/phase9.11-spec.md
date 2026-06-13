# Phase 9.11 Spec — Remove Sync-Back Stage

## Goal

Remove `sync-back` from the active Phase 9 stage topology while preserving the completed Phase 9.8/9.10 baseline as historical validation evidence.

Active topology:

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
```

## Requirements

- Active full-chain diagnostics, status, CLI close routing, instructions, generated slash commands, help, and risk profiles must not recommend `sync-back` as a normal next stage.
- `goal-verify` active closure must no longer claim `ready_for_sync_back` as the happy-path next health.
- `ship` active closure must not require `acceptedSyncBackRef` or `sync-back -> ship` handoff.
- Historical Phase 9.8/9.10 validation evidence must remain documented and distinguishable from active topology.
- Runtime must continue to write only SQLite projections/events and never create or mutate Markdown.

## Out of scope

- Full truthAlignment projection schema; covered by Phase 9.12.
- Reconciliation/evidence pollution isolation; covered by Phase 9.13.
- Final ship truth gate policy; covered by Phase 9.14.

# Phase 8.11 Plan — Workflow Memory Authority and Sync-back Canonicalization

## Implementation strategy

1. Add an additive runtime-store migration for workflow memory authority tables and payload metadata.
2. Add read/write helpers for agent execution, team session, worker runtime, artifact payload, and sync-back decision records.
3. Switch new agent/team/worker writes to SQLite-first while preserving legacy sidecar fallback reads.
4. Change artifact writes to create unique branch-evidence payloads and persist logical-ref mapping.
5. Canonicalize sync-back current state in `sync_back_decisions`; keep run state syncBack as compatibility summary.
6. Surface payload/source/divergence information in inspect/status/doctor without making projections authoritative.

## Likely files

- `packages/core/src/storage/runtime-store.ts`
- `packages/core/src/execution/agent-execution-records.ts`
- `packages/core/src/execution/resident-worker.ts`
- `packages/core/src/run-state/artifacts.ts`
- `packages/core/src/run-state/inspect-run.ts`
- `packages/core/src/sync-back/inspect.ts`
- `packages/core/src/sync-back/apply.ts`
- `packages/core/src/doctor/checks/run-trust.ts`
- `packages/cli/src/renderers/workflow.ts`

## Migration notes

- Use explicit schema migration for existing SQLite files; do not rely on `CREATE TABLE IF NOT EXISTS` alone for changed tables.
- Do not delete or rewrite legacy sidecar files.
- Treat physical payload markdown as evidence payload, not current state truth.

## Validation plan

- Runtime-store unit tests for new tables and migrations.
- Agent/team/worker writer tests proving SQLite rows are created and sidecar dirs are not.
- Artifact payload tests proving logical refs do not overwrite.
- Sync-back tests for canonical decisions and drift/divergence blocking.
- Doctor/run inspect regression for visibility.

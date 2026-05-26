# Phase 8.11 Spec — Workflow Memory Authority and Sync-back Canonicalization

## Goal

Make workflow memory authority explicit and enforceable: SQLite stores structured runtime truth, branch evidence stores immutable payloads, and sync-back decisions have one canonical current-state table.

## Requirements

- Runtime agent executions, team sessions, and worker runtimes are written SQLite-first.
- Legacy per-run structured sidecars remain readable/importable but are not created for new records.
- Artifact contracts use stable logical refs while physical payloads are unique and digest-backed.
- SQLite records logical ref, physical payload path, source run, task, role, digest, sequence, status, and supersession metadata.
- Sync-back current state comes from `sync_back_decisions`; proposal markdown is evidence payload; events remain audit history.
- Apply blocks on digest drift, missing payload, or state divergence.

## Acceptance criteria

- AC-1: New runtime records do not create `.sdd/runs/<runId>/agent-executions`, `team-sessions`, or `worker-runtimes` directories.
- AC-2: Legacy sidecars can still be inspected without destructive migration.
- AC-3: Multiple writes for `artifacts/validation-T1.md` create distinct payloads and preserve a single active accepted payload by default.
- AC-4: Sync-back inspect/apply reads canonical decision state from SQLite.
- AC-5: Sync-back apply refuses drift/divergence instead of trusting stale proposal markdown.
- AC-6: Run inspect/status/doctor expose source and divergence information.

## Out of scope

- Advanced search, semantic retrieval, vector/graph storage, run compaction, retention policy, dashboard UI.
- Moving curated semantic memories from `context/memory/**` into runtime.sqlite.

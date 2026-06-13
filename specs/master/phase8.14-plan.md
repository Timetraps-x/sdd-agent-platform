# Phase 8.14 Plan — Semantic Hashes and Durable Gap Substrate

## Implementation strategy

1. Add semantic hash helpers that parse SDD documents into canonical contract inputs and compute `*_contract_hash` separately from raw `*_doc_hash`.
2. Update document-chain parsing so stale/compatibility policy reads structured contract hashes, while preserving old raw hash fields for diagnostics and migration.
3. Update verify contract write/inspect behavior to record and validate `based_on_tasks_contract_hash`.
4. Add durable gap storage and query helpers in runtime SQLite, with additive migration and legacy-compatible read paths.
5. Wire durable gaps and semantic compatibility into status, doctor, task evidence view, and latest eligible explanations.
6. Add regression coverage for formatting-only drift, semantic task drift, verify stale detection, and gap authority boundaries.

## Likely files

- `packages/core/src/sdd-docs/task-parser.ts`
- `packages/core/src/sdd-docs/document-hashes.ts`
- `packages/core/src/verification/verify-contract.ts`
- `packages/core/src/workflow-state/latest-eligible-run.ts`
- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/run-state/task-evidence.ts`
- `packages/core/src/storage/runtime-store.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/core/src/doctor/checks/run-trust.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/commands/cli-regression.test.ts`

## Compatibility strategy

- Keep existing raw hash fields in parsed document state as audit/debug output.
- Treat missing contract hash metadata in older docs as legacy compatibility requiring explicit diagnostic wording, not silent PASS.
- Preserve old `based_on_tasks_hash`/`based_on_tasks_doc_hash` display where useful, but do not let it drive semantic eligibility once contract hash exists.
- Add SQLite migration additively; do not destructively rewrite historical run/evidence records.

## Validation plan

- Unit tests for contract hash canonicalization and ignored formatting/runtime fields.
- Verify contract tests for missing/stale/compatible `based_on_tasks_contract_hash`.
- Runtime-store tests for durable gap insert/update/query and terminal authority checks.
- Workflow-state tests for doc drift vs semantic stale classification.
- CLI regression for status/doctor/task evidence gap visibility.

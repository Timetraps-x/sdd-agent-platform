# Phase 9.19 Plan — Runtime SQLite Contract Projection P0

## Approach

Inventory all Phase 9 runtime-owned mutable state, map it to existing SQLite primitives where possible, and add only the minimal missing projections needed for authority, routing, and gate explanations.

## Steps

1. Audit current runtime store tables and read models.
2. Map existing tables to P0 projection responsibilities.
3. Add missing projection records only where existing primitives cannot represent lifecycle/risk/binding/truth/gate state.
4. Ensure artifact registration stores refs/hashes/frontmatter projections, not Markdown bodies.
5. Ensure close/status/doctor surfaces read from projections rather than rescanning every candidate file as truth.
6. Add idempotency/freshness tests.
7. Validate that runtime close/replay produces zero Markdown file diffs.

## Constraints

- Prefer existing `artifact_payloads`, `evidence_sets`, `evidence_set_items`, `selection_pointers`, stage runs, and audit events before adding tables.
- Do not design a large schema beyond P0 needs.
- Do not make SQLite the semantic source for `spec.md`, `plan.md`, `tasks.md`, or `verify.md` bodies.

# Phase 9.30 Plan — Unified Entries and Real Validation

## Approach

Use the completed runtime truth model to unify entry projections and validate the whole refactor through real CLI/generated-entry/stage-manager flow.

## Steps

1. Define final do task-scope binding behavior and ambiguity handling.
2. Define final test validation-unit binding behavior and ambiguity handling.
3. Define instructions/slash/CLI rendering from runtime projection.
4. Define migration/backfill handling for mixed 0.4x projects.
5. Run real validation matrix and record observed outputs, refs/hashes, and file hash diffs.

## Constraints

- Do not start implementation until all Phase 9.23-9.30 Markdown docs are complete.
- Do not use mocks as proof of stage-flow behavior.
- Do not create external release state.

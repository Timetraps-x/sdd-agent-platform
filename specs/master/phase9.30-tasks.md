# Phase 9.30 Tasks — Unified Entries and Real Validation

## Tasks

### T1 — Define do entry binding

Boundary: task id, task title, and natural language resolution to task scope.

Acceptance:
- Unique allowed scope executes.
- Ambiguous scope asks for selection.
- Boundary expansion routes to lifecycle decision.

### T2 — Define test entry binding

Boundary: validation id and natural language resolution to validation-unit scope.

Acceptance:
- Target model is validation-unit-centric.
- No fallback to task-centric test as final design.

### T3 — Define unified instructions projection

Boundary: instructions/slash/CLI rendering from runtime projection.

Acceptance:
- Same runtime truth feeds all generated entries.

### T4 — Define real validation matrix

Boundary: clean path, multi-task do, multi-V test, truthAlignment, ship gate, repeated close, negative scans, migration/backfill.

Acceptance:
- Uses real CLI/generated-entry/LLM-style evidence, not mocks.

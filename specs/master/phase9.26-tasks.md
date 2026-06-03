# Phase 9.26 Tasks — Contract Projections and Stale Cascade

## Tasks

### T1 — Define task orchestration projection

Boundary: projection fields from `tasks.md` submission.

Acceptance:
- Includes task hashes, dependencies, order, validation stop points, capability signals, affected files.

### T2 — Define validation unit projection

Boundary: projection fields from `verify.md` submission.

Acceptance:
- Includes V ids, hashes, covered tasks, co-run groups, checks, evidence requirements, pass/fail routes.

### T3 — Define projection metadata

Boundary: required metadata for projections and context packs.

Acceptance:
- Includes inputRefs, inputHash, schemaVersion, projectorVersion, generatedAt.

### T4 — Define stale cascade

Boundary: map hash/version changes to affected states and projections.

Acceptance:
- Whole-document changes do not force full rerun when unit hashes and lineage remain compatible.

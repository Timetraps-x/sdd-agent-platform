# Phase 9.24 Tasks — Six-Bundle User Model and Internal Stage Graph

## Tasks

### T1 — Define bundle graph

Boundary: document the six user bundles and eight internal runtime stages.

Acceptance:
- `/sdd:tasks` owns `tasks + verifies`.
- `/sdd:test` owns `test + goal-verify`.

### T2 — Define display semantics

Boundary: specify which surfaces may show internal stages.

Acceptance:
- Human output recommends bundle commands.
- JSON/debug/audit may include `targetRuntimeStage` metadata.

### T3 — Define bundle continuation rules

Boundary: document readiness and blocker conditions for auto-advancing within a bundle.

Acceptance:
- Continuation requires fresh handoff and no blocker.
- No cross-bundle autonomous execution is implied.

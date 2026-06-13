# Phase 9.25 Tasks — Runtime Current-State Authority

## Tasks

### T1 — Define lifecycle runtime state

Boundary: specify branch-level lifecycle current state and transition triggers.

Acceptance:
- Includes current bundle/runtime stage, completed/blocked stages, active run, nextIntent pointer.

### T2 — Define task runtime state

Boundary: specify task state keyed by task id and task contract hash.

Acceptance:
- Includes statuses, blockers, stale reasons, active run, accepted evidence pointer.

### T3 — Define validation-unit runtime state

Boundary: specify validation state keyed by validation unit id and hash.

Acceptance:
- Includes covered task hashes, blockers, stale reasons, accepted evidence pointer.

### T4 — Define transition and consumability rules

Boundary: specify runtime-only writes and downstream consumable conditions.

Acceptance:
- `implemented` and `passed` alone are insufficient for downstream use.

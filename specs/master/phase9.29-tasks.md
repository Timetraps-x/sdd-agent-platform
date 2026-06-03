# Phase 9.29 Tasks — Advisory NextIntent and Status Projection

## Tasks

### T1 — Define nextIntent projection

Boundary: primary and alternative candidates with advisory metadata.

Acceptance:
- Stores target bundle, target runtime stage, command, scope, reasons, blockers, allowed/advisory flags.

### T2 — Define status fast/stale paths

Boundary: read path and deterministic recompute rules.

Acceptance:
- Fast path reads runtime projections.
- Stale path rebuilds deterministically.

### T3 — Define projection UX contract

Boundary: shared fields and display rules for status/instructions/slash/CLI.

Acceptance:
- Human output hides internal stage commands.
- JSON/debug can expose metadata.

### T4 — Define execution permission rule

Boundary: command execution checks readiness, not recommendation equality.

Acceptance:
- Allowed non-primary action can proceed.

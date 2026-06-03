# Phase 9.28 Tasks — Manager, Team, Context, and Capability Contracts

## Tasks

### T1 — Define stage manager contract

Boundary: manager inputs, outputs, required context, forbidden authority.

Acceptance:
- Manager can request closure but cannot write runtime state.

### T2 — Define agent team plan

Boundary: selected agents, skills, materials, capabilities, expected evidence.

Acceptance:
- Agent-team outputs are candidate evidence only.

### T3 — Define runtime context packs

Boundary: do/test context pack fields and source refs/hash.

Acceptance:
- Context pack is sufficient for bounded execution without full Markdown hot-path reads.

### T4 — Define capability registry

Boundary: registry resource types and routing signals.

Acceptance:
- Skills/materials are capabilities, not workflow authority.

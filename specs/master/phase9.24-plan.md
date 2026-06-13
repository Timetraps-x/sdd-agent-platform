# Phase 9.24 Plan — Six-Bundle User Model and Internal Stage Graph

## Approach

Make the six-bundle model the only user-facing workflow while preserving internal stages as audit/gate metadata.

## Steps

1. Define the bundle-to-runtime-stage graph.
2. Define display rules for human, compact JSON, debug, and audit outputs.
3. Define bundle-internal continuation preconditions.
4. Update downstream docs to reference bundle commands instead of internal stage commands.
5. Add validation expectations for status and generated entry projections.

## Constraints

- Do not delete internal stage records.
- Do not create `/sdd:verifies` or `/sdd:goal-verify` as user entries.
- Do not allow bundle continuation without runtime gate readiness.

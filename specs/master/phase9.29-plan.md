# Phase 9.29 Plan — Advisory NextIntent and Status Projection

## Approach

Persist recommendations for performance and UX consistency while preserving readiness/gate checks as the actual execution authority.

## Steps

1. Define nextIntent primary/alternative candidate schema.
2. Define recommended, allowed, and blocked meanings.
3. Define status fast path from runtime projections.
4. Define deterministic recompute when input state hash is stale.
5. Define shared projection UX contract for status, instructions, slash, and CLI renderers.

## Constraints

- Do not block an allowed action only because it is not primary.
- Do not trust stale nextIntent during command execution.
- Do not show internal stages as ordinary user commands.

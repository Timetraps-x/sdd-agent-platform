# Phase 9.29 Validation — Advisory NextIntent and Status Projection

## Validation approach

Validate nextIntent and projection UX design before implementation.

## Required checks

- Confirm nextIntent contains primary and alternatives.
- Confirm recommended, allowed, and blocked are distinct.
- Confirm status/instructions/slash/CLI share projection fields.
- Confirm execution checks readiness/gate rather than primary recommendation equality.

## Pass criteria

- PASS when nextIntent is advisory and projection UX is consistent.
- FAIL if a non-primary allowed action would be blocked only because it was not recommended.

# Phase 9.20 Plan — Accepted Evidence Selection and Gate Authority Unification

## Approach

Route every gate through a selection pointer and accepted evidence set. Keep historical evidence append-only, but make downstream consumers read only runtime-selected refs.

## Steps

1. Audit existing gate/evidence consumers for directory scans or latest-file assumptions.
2. Define accepted evidence set status transitions.
3. Bind gate decisions to selection pointers and accepted evidence refs.
4. Update do/test/goal-verify/ship gate paths to consume selected refs.
5. Add status/doctor explanations for rejected, superseded, quarantined, stale, and active-attempt refs.
6. Add tests for repeated attempts and evidence pollution prevention.
7. Validate with real CLI do/test rerun scenarios.

## Constraints

- Do not delete historical evidence to simplify status.
- Do not use command success as semantic acceptance by itself.
- Do not let subagent/reviewer output mark a gate passed without runtime selection.

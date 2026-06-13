# Phase 9.25 Plan — Runtime Current-State Authority

## Approach

Define current runtime state as the authoritative SQLite truth before rewriting status/do/test behavior.

## Steps

1. Specify `LifecycleRuntimeState` fields and transition events.
2. Specify `TaskRuntimeState` fields, statuses, and consumability rules.
3. Specify `ValidationUnitRuntimeState` fields, statuses, and consumability rules.
4. Define runtime-only write authority and event audit names.
5. Define idempotency for repeated close and resume/retry behavior.

## Constraints

- Do not make nextIntent authoritative.
- Do not infer current state from missing files.
- Do not allow manager/team outputs to bypass runtime gates.

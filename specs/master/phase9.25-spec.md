# Phase 9.25 Spec — Runtime Current-State Authority

## Goal

Create first-class SQLite authority for current lifecycle, task, and validation-unit state.

## Scope

- Define `LifecycleRuntimeState`.
- Define `TaskRuntimeState` keyed by task id and task contract hash.
- Define `ValidationUnitRuntimeState` keyed by validation unit id and validation unit hash.
- Define transition authority, idempotency, and consumability rules.

## Non-goals

- Do not implement task/verify projection parsing in this phase.
- Do not make nextIntent a hard gate.
- Do not store Markdown bodies in SQLite.

## Acceptance criteria

- AC-1: Current lifecycle/task/validation state has explicit writer authority and transition triggers.
- AC-2: Agent/team/manager outputs cannot directly mark state as complete/pass/accepted.
- AC-3: Downstream consumability requires accepted evidence and fresh gate state, not status labels alone.

# Phase 9.24 Spec — Six-Bundle User Model and Internal Stage Graph

## Goal

Freeze the user-visible SDD workflow as six command bundles while keeping internal runtime stages auditable.

## Scope

- Define `spec -> plan -> tasks -> do -> test -> ship` as the user-visible model.
- Define internal runtime stages: `spec`, `plan`, `tasks`, `verifies`, `do`, `test`, `goal-verify`, `ship`.
- Bind `/sdd:tasks` to `tasks + verifies` and `/sdd:test` to `test + goal-verify`.
- Define display rules for human output, JSON/debug output, and audit metadata.

## Non-goals

- Do not remove internal runtime-stage records.
- Do not create separate user slash entries for `verifies` or `goal-verify`.

## Acceptance criteria

- AC-1: Phase 9 outline explains six user bundles and eight internal runtime stages without contradiction.
- AC-2: `targetRuntimeStage` is metadata, not a user next command.
- AC-3: Bundle-internal continuation remains gated by runtime readiness.

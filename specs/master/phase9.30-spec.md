# Phase 9.30 Spec — Unified Entries and Real Validation

## Goal

Unify do/test/instructions/slash/CLI behavior against runtime truth and validate the refactor through real stage-flow usage.

## Scope

- Define final `/sdd:do` task-scope binding.
- Define final `/sdd:test` validation-unit-scope binding.
- Define instructions generated from runtime projection.
- Define migration/backfill behavior without sync-back diagnostic resurfacing.
- Define real validation matrix for clean path, multi-task do, multi-validation-unit test, truthAlignment, ship gate, repeated close, and negative scans.

## Non-goals

- Do not implement code before Phase 9.23-9.30 docs are complete.
- Do not count mocks or direct internal imports as real validation.
- Do not create release/publish side effects.

## Acceptance criteria

- AC-1: do binds task id/title/natural language to allowed task scope.
- AC-2: test binds validation id/intent to validation-unit scope.
- AC-3: status, instructions, slash, and CLI renderers expose consistent runtime truth.
- AC-4: Real validation proves runtime does not modify `.md` in close/status/projection paths.

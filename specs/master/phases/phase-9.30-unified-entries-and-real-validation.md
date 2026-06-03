# Phase 9.30 — Unified Entries and Real Validation

## 定位

Unify `/sdd:do`, `/sdd:test`, `sdd instructions`, generated slash commands, and CLI behavior against the same runtime truth, then validate the refactor with real stage-flow usage.

## 依赖

- Phase 9.23 through Phase 9.29.
- Phase 9.22 real validation standard.

## 范围

- Define final `/sdd:do` task-scope binding behavior.
- Define final `/sdd:test` validation-unit-scope binding behavior.
- Define instructions generation from runtime projections.
- Define migration/backfill behavior for existing 0.4x projects without exposing sync-back legacy diagnostics.
- Define real validation matrix for clean path, multi-task do, multi-validation-unit test, truthAlignment, ship gate, repeated close immutability, and negative old-surface scans.

## 非目标

- Do not implement code before Phase 9.23-9.30 docs are complete.
- Do not count direct internal imports or mocks as real stage-flow validation.
- Do not publish, push, tag, or create external release state.

## 交付物

- `../phase9.30-spec.md`
- `../phase9.30-plan.md`
- `../phase9.30-tasks.md`
- `../phase9.30-validation.md`

## 验收标准

- `/sdd:do T1` and `/sdd:do <task title>` bind to the same allowed task scope.
- `/sdd:test V1` and `/sdd:test <validation intent>` bind to validation-unit scope, not task-centric test as target model.
- `sdd status`, `sdd instructions`, generated slash commands, and CLI renderers expose consistent runtime truth.
- Real LLM-style validation proves runtime writes SQLite only and does not modify `.md` in close/status/projection paths.

## 可被下游引用的产物

- Unified entry projection contract.
- Migration/backfill validation scope.
- Final real validation matrix for the control-plane refactor.

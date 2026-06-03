# Phase 9.29 — Advisory NextIntent and Status Projection

## 定位

Make `nextIntent` a persisted advisory projection shared by status, instructions, slash commands, and CLI renderers without turning recommendations into execution gates.

## 依赖

- Phase 9.25 current-state authority.
- Phase 9.26 projections.
- Phase 9.27 selection pointers.

## 范围

- Define `NextIntentProjection` with primary and alternatives.
- Define `recommended` vs `allowed` vs `blocked` semantics.
- Define status fast path and stale recompute path.
- Define projection UX contract shared by status/instructions/slash/CLI.
- Define execution rule: commands check readiness/gate, not whether they match primary nextIntent.

## 非目标

- Do not make nextIntent mandatory ordering.
- Do not hide blockers needed to explain why a non-primary command is refused.
- Do not expose internal `verifies` or `goal-verify` as user next commands.

## 交付物

- `../phase9.29-spec.md`
- `../phase9.29-plan.md`
- `../phase9.29-tasks.md`
- `../phase9.29-validation.md`

## 验收标准

- `nextIntent` is stored in SQLite as advisory projection.
- Status/instructions/slash/CLI share the same projection fields.
- Non-primary but allowed task/V-unit execution is not blocked only because it was not recommended.

## 可被下游引用的产物

- NextIntent advisory contract.
- Projection UX contract.
- Status fast/stale path rules.

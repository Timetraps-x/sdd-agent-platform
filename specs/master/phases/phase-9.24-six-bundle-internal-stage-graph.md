# Phase 9.24 — Six-Bundle User Model and Internal Stage Graph

## 定位

Freeze the user-visible workflow as six command bundles while preserving the internal runtime stages as auditable gates.

```text
user bundles: spec -> plan -> tasks -> do -> test -> ship
internal stages: spec, plan, tasks, verifies, do, test, goal-verify, ship
```

## 依赖

- Phase 9.23 surface cleanup and authority reset.
- Existing command bundle direction from Phase 9.16.

## 范围

- Define bundle-to-runtime-stage mapping as the only active stage graph projection.
- Keep `verifies` inside `/sdd:tasks` and `goal-verify` inside `/sdd:test`.
- Define display rules: user output shows bundle commands; JSON/debug/audit may show `targetRuntimeStage`.
- Define internal bundle continuation constraints and re-entry behavior.

## 非目标

- Do not remove internal stage audit records.
- Do not expose new slash commands for `verifies` or `goal-verify`.
- Do not make bundle-internal continuation bypass runtime gate checks.

## 交付物

- `../phase9.24-spec.md`
- `../phase9.24-plan.md`
- `../phase9.24-tasks.md`
- `../phase9.24-validation.md`

## 验收标准

- The Phase 9 outline documents six user bundles and eight internal runtime stages without contradiction.
- `/sdd:tasks` and `/sdd:test` are the only user-visible owners of their internal substages.
- Status/instructions/slash docs define `targetRuntimeStage` as metadata, not the user next command.

## 可被下游引用的产物

- Bundle graph contract.
- Internal-stage display rule.
- Bundle continuation constraints.

# Phase 9.18 — Stage Route Binding and Re-entry Rules

## 定位

Phase 9.18 defines how each non-authoritative `/sdd:*` entry binds natural-language user intent to the active lifecycle, active stage, task boundary, and runtime next action.

The goal is to keep stage entry UX simple while preventing accidental lifecycle mutation.

## 依赖

- Phase 9.16 command bundle routing.
- Phase 9.17 lifecycle/risk entry authority.
- Existing runtime stage topology: `spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship`.

## 范围

- Define `StageRouteBinding` as a runtime-visible binding from user text to an existing workflow target.
- Define stage-local target resolution for `/sdd:plan`, `/sdd:tasks`, `/sdd:do`, `/sdd:test`, and `/sdd:ship`.
- Define ambiguity, missing active lifecycle, stale upstream truth, and boundary-expanding input outcomes.
- Define re-entry packets so a command can return from lifecycle decision to the original stage intent.
- Preserve bundle behavior: `/sdd:tasks` may target `tasks` or `verifies`; `/sdd:test` may target `test` or `goal-verify`.

## 非目标

- Do not duplicate full lifecycle/risk decision in every stage entry.
- Do not auto-create new tasks from `/sdd:do` unless lifecycle/task authority has accepted that scope.
- Do not let stage managers cross runtime-stage boundaries without runtime handoff.
- Do not use phrase-specific hardcoding for task lookup.

## 交付物

- `../phase9.18-spec.md`
- `../phase9.18-plan.md`
- `../phase9.18-tasks.md`
- `../phase9.18-validation.md`
- Stage route binding and re-entry contract.

## 验收标准

- Each projected `/sdd:*` entry has an explicit binding rule.
- `/sdd:do T1` and `/sdd:do 做登录` both resolve against the accepted task set and route to `do-manager` only after a unique in-boundary task is found.
- Ambiguous or boundary-expanding text does not execute implementation; it asks clarification or routes to lifecycle decision.
- Re-entry preserves the original user intent after lifecycle/risk decision resolves.
- Status/nextIntent exposes the target runtime stage and owning bundle.

## 可被下游引用的产物

- `StageRouteBinding` contract.
- Stage re-entry rule.
- Task-resolution semantics for do/test flows.

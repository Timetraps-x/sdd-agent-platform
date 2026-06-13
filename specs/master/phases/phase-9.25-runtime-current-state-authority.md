# Phase 9.25 — Runtime Current-State Authority

## 定位

Add first-class runtime authority for current lifecycle state, task state, and validation-unit state.

This phase separates authority state from advisory nextIntent: current state is truth; next is recommendation.

## 依赖

- Phase 9.24 stage graph.
- Runtime/SQLite boundary from Phase 9.19.

## 范围

- Define `LifecycleRuntimeState`.
- Define `TaskRuntimeState` keyed by task id and task contract hash.
- Define `ValidationUnitRuntimeState` keyed by validation unit id and validation unit hash.
- Define state transition authority and idempotent repeated-close behavior.
- Define consumable conditions for downstream use.

## 非目标

- Do not implement task or validation projection parsing here.
- Do not let `nextIntent` become an execution gate.
- Do not store full Markdown bodies in SQLite.

## 交付物

- `../phase9.25-spec.md`
- `../phase9.25-plan.md`
- `../phase9.25-tasks.md`
- `../phase9.25-validation.md`

## 验收标准

- The three current-state models have contracts, statuses, transition triggers, and update authority.
- Stage-manager and agent-team cannot directly write current state.
- `implemented` and `passed` are not treated as downstream-consumable without accepted evidence and fresh gate state.

## 可被下游引用的产物

- Runtime current-state contracts.
- State transition authority matrix.
- Consumability rules.

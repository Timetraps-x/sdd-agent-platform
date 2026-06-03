# Phase 10.0 — Code Graph Signals

## 定位

Phase 10.0 是原 Phase 9 Code Graph Signals 后移后的阶段。它在 Phase 9 stage collaboration runtime 稳定后，再为 lifecycle risk、context offload、test-impact、status、doctor 提供可选 code graph signals。

## 依赖

- Phase 8 coding runtime convergence。
- Phase 9 agent-team SDD stage collaboration runtime 的控制边界。
- `../phase10-spec.md`

## 范围

- changed refs；
- impacted modules/tests；
- public API refs；
- dependency fanout；
- confidence and reasons；
- graph cache invalidation；
- advisory consumption by lifecycle/context/test/status/doctor。

## 非目标

- 不让 code graph 拥有 lifecycle authority。
- 不让 low-confidence graph signal 成为唯一 ship/sync-back blocker。
- 不让 graph analysis 选择 agent、dispatch subagent 或标记 gate complete。

## 交付物

- `../phase10-spec.md`

## 验收标准

- Code graph signals are optional and absent-safe.
- Graph output can inform risk/context/test-impact decisions without becoming workflow truth.
- Existing Phase 8 and Phase 9 runtime decisions remain valid without graph signals.

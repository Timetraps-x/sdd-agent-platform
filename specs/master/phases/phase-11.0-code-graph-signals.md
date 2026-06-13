# Phase 11.0 — Code Graph Signals

## 定位

Phase 11.0 是原 Phase 10 Code Graph Signals 后移后的阶段。它在 Phase 10 architecture regularization and workflow stall reduction 稳定 Runtime Adapter、Runtime kernel、StageWave、obligation、decision point 和 accepted evidence selection 后，再为 lifecycle risk、context offload、test-impact、status、doctor 提供可选 code graph signals。

## 依赖

- Phase 10 architecture regularization and workflow stall reduction。
- Phase 9 agent-team SDD stage collaboration runtime 的结构化 stage/evidence/runtime projection。
- `../phase11-spec.md`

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

- `../phase11-spec.md`

## 验收标准

- Code graph signals are optional and absent-safe.
- Graph output can inform risk/context/test-impact decisions without becoming workflow truth.
- Existing Phase 10 runtime decisions and projections remain valid without graph signals.

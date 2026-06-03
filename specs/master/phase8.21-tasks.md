# Phase 8.21 Tasks — Runtime Truth and Gate Correctness P0

## T1 — 修复 workflow readiness 与 ship next-intent

- 修改 `workflow-state/resolve.ts`。
- 新增 workflow readiness summary。
- ship 推荐从 `some(task pass)` 改为 `all required tasks accepted`。
- 补充 `whyNotShip` 字段。
- 测试：T1 PASS + T2 pending 时 next intent 是 do/test T2，不是 ship。

## T2 — 固化 gate scope matrix

- 修改 `workflow-gate/evidence-packet.ts` 和 `hard-checks.ts`。
- 根据 decisionKind 计算 scoped task ids / dependency blockers / required artifacts。
- task gate 不读取下游 task blockers。
- ship gate 读取全 workflow blockers。
- 测试：T1 gate 不因 T2 pending required artifacts blocked；ship gate 会因 T2 pending blocked。

## T3 — 修复 `sdd test` implementation status 写入

- 修改 `verification/test-runtime.ts`。
- 无 implementation evidence 时返回 BLOCKED diagnostic。
- 不再默认 `implemented`。
- 测试：test-only run 后 task implementationStatus 为 `not_started` 或保持 undefined/previous，不是 `implemented`。

## T4 — 修复 sync-back blocked/failed 状态

- 修改 `verification/single-task-loop.ts`、`sync-back/inspect.ts`、runtime store 类型。
- blocked gap report 使用 diagnostic/blocked 状态。
- validation fail/doc drift 使用 invalidated 状态。
- 测试：blocked test loop 不产生 `proposed` sync_back_decisions。

## T5 — 增强 status/run/doctor 解释

- 增加 latest observed / accepted / rejected reason / why not ship 输出。
- Text 与 JSON 均为 additive change。
- 测试：CLI regression 覆盖 rejected strict_stale 与 accepted newer run 同时存在。

## T6 — 回归真实项目最小复现

- 构造 temp project：T1 PASS、T2 pending、T1 old stale、T2 blocked。
- 验证 `/sdd`、`sdd status`、`sdd ship --dry-run`、`sdd test task` 输出。
- 记录到 `phase8.21-validation.md`。

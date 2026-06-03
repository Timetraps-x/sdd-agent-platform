# Phase 8.22 — Terminal Replay and Delegation Liveness

## 定位

Phase 8.22 修复真实项目 T1 replay dead-loop：同一 run 内固定 delegation id `B-<task>-<agent>-001` 已 terminal 后，重放当前 artifact 会被 executor/ingestion 拒绝，导致 validation 命令 PASS 但 workflow gate 仍 BLOCKED。

本 phase 建立 terminal delegation 的 replay/idempotency/attempt 规则，保证修复文档契约、重跑 do/test、重放证据时不会卡在“terminal delegation already terminal”。

## 依赖

- Phase 3.6：artifact result ingestion。
- Phase 3.11：background executor。
- Phase 6.1：resident worker liveness metadata。
- Phase 8.21：runtime truth 与 gate scope P0 修复。

## 范围

1. 同 delegation + 同 artifact path + 同 digest 的 ingestion 必须 idempotent 返回 accepted duplicate。
2. 同 delegation + 同 artifact path + 不同 digest 必须创建新 attempt，不得重开 terminal delegation。
3. Executor 默认 delegation id 必须包含 attempt index 或由 runtime 分配唯一 id。
4. Replay result 必须写入 recovery/replay metadata：`retryOf`、`replayReason`、`sourceDigest`、`attempt`。
5. Status/doctor 必须识别 terminal replay blocker 并给出 `retry` / `new attempt` 建议。

## 非目标

- 不允许重开 terminal delegation。
- 不让重复 artifact 覆盖历史 accepted payload。
- 不实现 worker fleet retry scheduler。
- 不改变 hash 算法。
- 不改变 gate authority。

## 交付物

- Delegation attempt id allocator。
- Idempotent artifact ingestion path。
- Replay metadata contract。
- CLI/status/doctor liveness diagnostics。
- T1 replay regression tests。

## 验收标准

- AC-1：同 artifact digest 重放不会 BLOCKED，返回 duplicate accepted。
- AC-2：不同 digest 重放会生成 `B-T1-implementer-002` 或等价新 attempt id。
- AC-3：terminal delegation 不会被修改回 RUNNING。
- AC-4：gap report 不再建议“修同一个 artifact 让 terminal delegation ingest”，而是建议 new attempt/replay。
- AC-5：replay 后 workflow gate 能消费新 accepted evidence。

## 可被下游引用的产物

- `../phase8.22-spec.md`
- `../phase8.22-plan.md`
- `../phase8.22-tasks.md`
- `../phase8.22-validation.md`

## 关键实现文件

- `packages/core/src/execution/background-executor.ts`
- `packages/core/src/artifacts/ingestion.ts`
- `packages/core/src/storage/runtime-store.ts`
- `packages/core/src/run-state/*`
- `packages/core/src/verification/single-task-loop.ts`
- `packages/core/src/doctor/doctor.ts`

# Phase 8.22 Tasks — Terminal Replay and Delegation Liveness

## T1 — 实现 delegation attempt allocator

- 在 runtime store 或 execution helper 中按 run/task/agent 分配 attempt。
- 格式保持可读：`B-<task>-<agent>-NNN`。
- 添加 retry metadata。

## T2 — 实现 duplicate ingestion 幂等

- 修改 artifact ingestion。
- same delegation/path/digest 返回 accepted duplicate。
- 不写 blocking gap。

## T3 — 实现 different digest new attempt

- 修改 background executor precheck。
- terminal + different digest 自动或显式创建 new attempt。
- 不 reopen terminal delegation。

## T4 — 接入 single-task-loop replay

- replay current task 时传 `replayReason`。
- implementer/reviewer/validator 三类 artifact 均适用。

## T5 — 更新 diagnostics

- gap report、doctor、status 输出 replay-specific 建议。
- 不再输出误导性的 “fix same artifact so terminal delegation can ingest”。

## T6 — 回归测试

- T1 old terminal + same digest。
- T1 old terminal + new digest。
- reviewer/validator duplicate。
- replay 后 gate PASS。

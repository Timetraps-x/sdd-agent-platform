# Phase 8.22 Plan — Terminal Replay and Delegation Liveness

## 实施步骤

### 1. 增加 attempt id 分配器

文件：`packages/core/src/storage/runtime-store.ts`

新增函数或内部 helper：

- `nextDelegationAttemptId(runId, taskId, agent)`
- `recordDelegationRetry({ retryOf, replayReason })`

规则：查询同 run/task/agent 既有 delegation，取最大三位序号 + 1。

### 2. 调整 background executor terminal precheck

文件：`packages/core/src/execution/background-executor.ts`

当前逻辑先看到 terminal 就 push issue。改为：

1. 计算 expected artifact logical path。
2. 若 artifact 文件存在，计算 digest。
3. 查 artifact ingestion key 是否存在 same digest accepted。
4. same digest：返回 duplicate accepted 或跳过重新启动 delegation。
5. different digest：申请 new attempt id。
6. 不再 reopen terminal delegation。

### 3. 调整 artifact ingestion

文件：`packages/core/src/artifacts/ingestion.ts`

- ingestion key 从 `(delegationId, artifactPath)` 扩展为包含 digest 的判断逻辑。
- 旧 key 存在但 digest 相同：duplicate accepted。
- 旧 key 存在但 digest 不同：返回 `new_attempt_required` issue，或由 caller 传入新 delegation。

### 4. 更新 single-task loop

文件：`packages/core/src/verification/single-task-loop.ts`

- replay 当前任务时传入 `replayReason`。
- 如果 implementer/reviewer/validator artifact duplicate accepted，不生成 blocking gap。
- 如果需要 new attempt，自动创建新 delegation id 并继续。

### 5. Doctor/status diagnostics

文件：`packages/core/src/doctor/doctor.ts`、CLI renderer。

- 检测 terminal delegation replay blocker。
- 输出 exact next step：new attempt 或 duplicate accepted。

## 数据兼容

- 旧 delegation id 保留。
- 新字段 additive 写入 payload JSON，不要求立即 schema breaking migration。
- 如果需要 schema 字段，使用 nullable `retry_of`, `replay_reason`, `attempt` 并提供 migration。

## 风险

- 自动 new attempt 可能掩盖真实冲突；必须只在 same run/task/agent/path 且 caller 明确 replay/retry 时触发。
- duplicate accepted 不应刷新 createdAt，否则会污染性能分析。

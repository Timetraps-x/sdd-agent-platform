# Phase 8.22 Spec — Terminal Replay and Delegation Liveness

## 问题

真实 T1 replay 中，executor 使用固定 delegation id：`B-T1-implementer-001`。该 delegation 已 terminal 后，同一 artifact 再次 ingest 被拒绝，形成不可恢复 blocker。

## 目标

建立三条规则：

1. terminal delegation immutable；
2. duplicate ingestion idempotent；
3. new content uses new attempt。

## 功能需求

### FR-1 Duplicate ingestion idempotency

如果 `(delegationId, artifactPath, digest)` 已 accepted：

- 返回 `duplicate: true`；
- 不写新 terminal transition；
- 不生成 gap；
- 可被 gate 读取为 accepted evidence。

### FR-2 New attempt allocation

如果 same delegation/path 但 digest 不同：

- 不允许写入 terminal delegation；
- runtime 分配新 delegation attempt id；
- 新 id 必须稳定、可排序、可追溯，例如 `B-T1-implementer-002`；
- 新 record 保存 `retryOf = B-T1-implementer-001`。

### FR-3 Executor precheck 不得先于 idempotency 阻塞

`background-executor.ts` 的 terminal check 必须先判断是否是 same digest duplicate；只有 new digest 且未分配 attempt 时才提示 new attempt。

### FR-4 Replay reason

所有 replay attempt 必须记录原因：

- `document_contract_refresh`
- `artifact_reingest`
- `validation_replay`
- `manual_retry`
- `runtime_recovery`

### FR-5 Diagnostic UX

Gap report 文案不得要求用户“修当前 terminal delegation artifact”；应输出：

- current terminal delegation；
- duplicate accepted 或 new attempt required；
- recommended command；
- expected artifact logical ref。

## 不变量

- Terminal delegation 不可变。
- Ingestion record 是事实日志，不是覆盖式状态。
- 同 digest duplicate 是幂等，不是新证据。
- 不同 digest retry 是新 attempt，不是 reopen。

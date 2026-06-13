# Phase 8.24 Plan — Runtime Performance and Validation Observability

## 1. Timing model

新增内部类型：

```ts
interface RuntimeDurationBreakdown {
  elapsedDurationMs: number;
  activeRuntimeDurationMs: number;
  validationDurationMs: number;
  waitingDurationMs: number;
  blockedDurationMs: number;
  queueOrBindDurationMs: number;
  unknownGapDurationMs: number;
  contributors: Array<{ kind: string; durationMs: number; from?: string; to?: string }>;
}
```

实现位置可放在 `workflow-state` 或 `runtime-store` read model helper。

## 2. Event gap attribution

- 读取 run events 按 timestamp 排序。
- 使用已知 event type pair 归因。
- 未知 gap 超阈值归为 `unknownGap` 并显示。
- 不要为了完美归因阻塞 release。

## 3. Test steps write path

文件：`verification/test-runtime.ts`

- command 执行前写 step started。
- command 完成后更新 ended/exitCode/duration/output digest。
- command 抛异常也必须写 failed step。
- output 只存摘要/digest，长日志留 artifact 或截断。

## 4. Runtime renderer

- `run inspect` 增加 performance block。
- `status` 若 current blocker 是慢/等待，显示原因。
- `doctor` 增加 performance check group。

## 5. Tests

- 构造 synthetic events 模拟 13h gap。
- 构造 validation command 9s/65s。
- 构造 missing test_steps。
- 确认 JSON additive。

## 兼容

- 旧 runs 无 test_steps 时显示 `step telemetry unavailable`，doctor WARN，不作为 gate BLOCKED。
- 所有新增字段 nullable/additive。

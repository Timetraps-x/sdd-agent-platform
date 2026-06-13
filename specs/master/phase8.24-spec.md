# Phase 8.24 Spec — Runtime Performance and Validation Observability

## 背景

真实项目 runtime.sqlite 只有数 MB，artifact 总量也不大；但用户看到的 run elapsed 可能达到数百秒到十几小时。根因是 elapsed duration 把用户等待、session restart、run open gap、validation command、gate blocked 混在一起。

## 目标

让 SDD 输出回答：慢在执行、验证、等待、host silence、还是 blocked recovery。

## 功能需求

### FR-1 Duration fields

Run summary 增加：

- `elapsedDurationMs`
- `activeRuntimeDurationMs`
- `validationDurationMs`
- `waitingDurationMs`
- `blockedDurationMs`
- `queueOrBindDurationMs`
- `unknownGapDurationMs`

### FR-2 Event gap classifier

基于 events/activities/test_runs/agent_executions/team_sessions 归因：

- lifecycle_decision_recorded -> run_context_bound 长 gap = waiting/bind。
- validation command start/end = validation。
- host invocation no output = host_waiting。
- blocked status after gate = blocked。

### FR-3 Test steps persistence

每条 validation command 必须写 `test_steps`：

- testRunId
- stepId
- command
- cwd
- startedAt/endedAt
- exitCode
- durationMs
- stdoutDigest/stderrDigest 或 outputSummary

### FR-4 Renderers

- Text：显示 top 3 duration contributors。
- JSON：输出完整 fields。
- Compact：只显示 slow reason。

### FR-5 Doctor checks

新增 performance health：

- open run older than threshold；
- run elapsed dominated by waiting；
- validation command slower than threshold；
- test_steps missing for recent test_runs；
- host no-output risk。

## 不变量

- Performance warning 不改变 workflow gate PASS/BLOCKED。
- Output digest 不能存敏感长日志全文。
- Duration calculation must be rebuildable from runtime events where possible。

# Phase 8.21 Spec — Runtime Truth and Gate Correctness P0

## 背景

真实项目 `feat_statistics_20260525` 暴露出 0.4.1 的 workflow truth 混淆：T1 完成后推荐 ship；T2 修约导致 T1 历史 run strict-stale 后，status 无法给出可恢复解释；`sdd test` 能在缺少 implementation evidence 时推进 task implementation 状态；task gate 与 ship gate 使用了过宽 scope。

## 目标

建立最小正确 truth 分层：

- observed truth：所有 run，包括 failed/blocked/stale。
- accepted truth：latest eligible selector 可接受的 task evidence。
- gate truth：当前 decision scope 下的 deterministic hard checks + policy result。
- projection truth：可重建的 status/next-intent。

## 功能需求

### FR-1 Ship readiness 必须 all-required-tasks ready

`workflow-state/resolve.ts` 不得使用“任一 latest eligible run PASS”推荐 ship。ship ready 条件必须同时满足：

1. workflow model 中所有 required/executable tasks 均有 accepted verification evidence；
2. 当前 document compatibility 不是 `strict_stale` / `incompatible`；
3. ship gate hard checks 无 blocker；
4. 无 open release-critical durable gaps；
5. sync-back apply requirement 满足当前 runtime policy。

### FR-2 Next-intent 优先级

`resolveWorkflowState()` 的 next-intent 顺序必须为：

1. document/gate blocker recovery；
2. failed/blocked run repair；
3. required task-end validation；
4. ready batch/wave validation；
5. next safe implementation task；
6. sync-back decision card when required；
7. ship dry-run；
8. done/no-op。

### FR-3 `sdd test` 不得创造 implementation truth

`verification/test-runtime.ts` 写 task runtime 时：

- 若已有 implementationStatus，则保留；
- 若无 implementation evidence，则使用 `not_started` 或 `missing_implementation_evidence`，不得默认 `implemented`；
- test 可写 validation/test evidence，但不能替 implementation agent 证明 implementation 已完成。

### FR-4 Gate scope matrix

- task gate：只检查当前 task、当前 task 的 declared dependencies、当前 task required artifacts/evidence。
- batch gate：检查 batch 内 tasks 与 batch-level validation evidence。
- wave gate：检查 wave 内 tasks、shared environment session、wave-level validation evidence。
- sync-back gate：检查 accepted runtime evidence 与 apply policy。
- ship gate：检查全 workflow required tasks、release-critical capabilities、open release blockers。

### FR-5 Sync-back status 单调

blocked/failed/diagnostic artifact 只能产生：

- `not_created`
- `diagnostic_created`
- `blocked`
- `invalidated_by_test_failure`
- `invalidated_by_doc_drift`
- `superseded`

只有可 apply 的 accepted proposal 才能是 `proposed`。

### FR-6 Status 必须解释 rejected latest runs

Status/JSON/compact output 至少暴露：

- latestObservedRun；
- latestAcceptedRun；
- rejectedCandidates with reasons；
- currentGateScope；
- currentBlockers；
- nextCommand；
- whyNotShip。

## 不变量

- Validation PASS 不等于 task completed；task completed 是 accepted evidence + gate policy 的投影。
- Failed/blocked/stale run 不能消失；只能从 accepted truth 中被排除。
- Subagent/advisor/capability evidence 不能直接关闭 gate。
- Document hash/contract hash 是 freshness guard，不是任务推进状态。

## 验收用例

- Single-pass T1 with T2 pending：status 不推荐 ship。
- Missing implementation then `sdd test task T2`：BLOCKED 且 implementationStatus 不变。
- T1 gate with T2 pending/downstream dependency：T1 gate 不被 T2 blocker 污染。
- Blocked test writes gap report：sync-back decision 不为 proposed。
- New T1 PASS after old strict-stale T1：accepted truth 使用新 run，observed truth 仍列旧 rejection。

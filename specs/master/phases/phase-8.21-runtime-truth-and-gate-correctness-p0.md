# Phase 8.21 — Runtime Truth and Gate Correctness P0

## 定位

Phase 8.21 修复真实 0.4.1 项目运行中暴露的 P0 workflow truth 问题：只完成 T1 就推荐 ship、`sdd test` 在缺少 implementation evidence 时把 task 推成 implemented、task gate 被下游 task 误阻塞、blocked/failed run 仍生成 `proposed` sync-back、以及 status 无法同时解释 observed truth 与 accepted truth。

本 phase 是 8.19 后的正确性补丁，不改变 8.20 host timeout UX，也不引入 EvidenceSet 新模型；8.23 再重构 evidence selection。

## 依赖

- Phase 8.12：latest eligible run selector 与 document compatibility class。
- Phase 8.14：semantic hash / contract hash / durable gap substrate。
- Phase 8.16：`WorkflowGateDecision` 是 gate authority。
- Phase 8.17：validation wave、acceptance evidence map、review gate separation。
- Phase 8.19：sequential do + batch/wave test orchestration。

## 范围

1. 修复 ship next-intent：必须所有 workflow-required tasks 均 verified/accepted 且 release gate 无 blocking gap 后才推荐 `sdd ship`。
2. 修复 next-intent 顺序：pending/implemented-pending-validation/blocked repair 优先于 ship。
3. 修复 `sdd test` implementation status mutation：无 implementation evidence 时不得默认 `implemented`。
4. 修复 task gate scope：task gate 只检查当前 task 的前置依赖，不因下游 pending task 阻塞当前 task。
5. 修复 sync-back 状态：blocked/failed diagnostic artifact 不得记录为 `proposed`。
6. 增强 status/run inspect：同时展示 observed latest run、accepted latest run、gate blocker、next recovery command。
7. Durable gap closure：新 PASS run 能关闭同 task 同原因的旧 gap，旧 strict-stale/blocked 只能作为历史诊断。

## 非目标

- 不改变 artifact hash 模型。
- 不新增 EvidenceSet / SelectionPointer 表；该工作属于 Phase 8.23。
- 不实现 replay attempt / delegation id 修复；该工作属于 Phase 8.22。
- 不重写 batch validation cache；该工作属于 Phase 8.26。
- 不让 subagent/advisor/capability output 拥有 gate authority。

## 交付物

- Corrected workflow next-intent resolver。
- Gate scope matrix：task / batch / wave / sync-back / ship。
- Test runtime implementation-state guard。
- Sync-back decision status monotonicity patch。
- Status/doctor/run inspect 的 blocked explanation 与 recovery hint。
- Focused regression tests 覆盖真实 T1-only ship、T1/T2 stale、test-without-implementation、downstream blocker 四类场景。

## 验收标准

- AC-1：只有 T1 PASS、T2-Tn pending 时，`sdd status` 推荐下一步 do/test T2 或 batch test，不推荐 ship。
- AC-2：`sdd ship --dry-run` 在任意 required task 未 verified 时 BLOCKED，并列出未满足 task。
- AC-3：`sdd test task T2` 在无 accepted implementation evidence 时 BLOCKED/diagnostic，不把 T2 implementationStatus 写成 `implemented`。
- AC-4：T1 gate 不因 T2/T3 pending 或 downstream dependency blocker 被 BLOCKED。
- AC-5：blocked/failed test loop 记录 `sync_back_decisions.status = blocked|diagnostic_created|invalidated_by_test_failure`，不得是 `proposed`。
- AC-6：status 能区分 latest observed run、latest accepted run、latest rejected reason 与 next recovery command。
- AC-7：新 PASS run 能关闭同 task 旧 durable gap；旧 strict-stale run 不再覆盖新 accepted truth。
- AC-8：Phase 8.19 batch/wave UX 不回退，`requires_verify_before_next` 仍能强制 task-end validation。

## 可被下游引用的产物

- `../phase8.21-spec.md`
- `../phase8.21-plan.md`
- `../phase8.21-tasks.md`
- `../phase8.21-validation.md`

## 关键实现文件

- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/workflow-state/latest-eligible-run.ts`
- `packages/core/src/workflow-gate/evidence-packet.ts`
- `packages/core/src/workflow-gate/hard-checks.ts`
- `packages/core/src/verification/test-runtime.ts`
- `packages/core/src/verification/single-task-loop.ts`
- `packages/core/src/sync-back/*`
- `packages/core/src/lifecycle/ship.ts`
- `packages/cli/src/renderers/*`

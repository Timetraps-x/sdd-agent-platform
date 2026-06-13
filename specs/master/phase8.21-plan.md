# Phase 8.21 Plan — Runtime Truth and Gate Correctness P0

## 实施顺序

### 1. 修复 workflow next-intent

文件：`packages/core/src/workflow-state/resolve.ts`

实现：

- 引入 `workflowReadinessSummary` 或等价内部结构：
  - requiredTaskIds
  - acceptedTaskIds
  - implementedPendingValidationTaskIds
  - pendingTaskIds
  - blockedTaskIds
  - openDurableGaps
  - whyNotShip
- 删除或降级 `latestRunsByTask.some(latestEligibleRunReadyForShip)`。
- ship intent 必须调用 all-ready predicate。
- next task/test recommendation 必须先于 ship 计算。

建议 predicate：

```ts
function workflowReadyForShip(summary: WorkflowReadinessSummary): boolean {
  return summary.pendingTaskIds.length === 0
    && summary.implementedPendingValidationTaskIds.length === 0
    && summary.blockedTaskIds.length === 0
    && summary.openDurableGaps.length === 0
    && summary.requiredTaskIds.every((taskId) => summary.acceptedTaskIds.has(taskId));
}
```

### 2. 增加 gate scope matrix

文件：

- `packages/core/src/workflow-gate/evidence-packet.ts`
- `packages/core/src/workflow-gate/hard-checks.ts`
- `packages/core/src/workflow-gate/types.ts`

实现：

- 为 `WorkflowGateDecisionKind` 映射 scope：`task | batch | wave | sync_back | ship`。
- `dependencyChecks()` 只消费当前 scope 的 blockers。
- `requiredArtifactRefs` 只来自 scoped tasks。
- ship scope 才 fan-in all required tasks。
- 增加测试确保 T1 gate 不读取 T2 required artifacts。

### 3. 修复 test runtime implementation mutation

文件：`packages/core/src/verification/test-runtime.ts`

实现：

- 将 `existingTaskState?.implementationStatus ?? 'implemented'` 改为不会创造 implementation truth 的状态。
- 如果目标 task 无 implementation evidence：
  - test run status 为 `BLOCKED`；
  - 写 diagnostic artifact；
  - 写 durable gap；
  - 不写 validation PASS。
- 若已有 implementation evidence，validation 只更新 validation fields。

### 4. 修复 sync-back decision status

文件：

- `packages/core/src/verification/single-task-loop.ts`
- `packages/core/src/sync-back/inspect.ts`
- `packages/core/src/storage/runtime-store.ts`

实现：

- blocked preflight gap report 使用 `diagnostic_created` 或 `blocked`。
- validation fail 使用 `invalidated_by_test_failure`。
- doc drift 使用 `invalidated_by_doc_drift`。
- 只有 sync-back gate PASS 且 proposal 可 apply 时使用 `proposed`。
- renderer 中把 diagnostic artifact 与 proposal artifact 分开显示。

### 5. Status/doctor/run inspect 解释层

文件：

- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/renderers/artifacts.ts`

实现：

- JSON 保持机器字段稳定，新增 additive fields。
- Text 输出加入：`latest observed`、`accepted run`、`rejected reason`、`why not ship`。
- compact 输出只显示 blocking reason 与 next command。

## 数据迁移

无需 schema migration。只修正新写入行为与 read model 计算。旧 `proposed` blocked decision 保留历史事实，但 status 应按 payload/source status 解释为 diagnostic legacy decision，并由 doctor 给出 warning。

## 风险

- 改 next-intent 可能影响 CLI 快照测试；更新预期时必须保留 host-neutral canonical command。
- 改 gate scope 可能暴露旧 required artifact path 不规范问题；这些应进入 Phase 8.25 migration UX，而不是在 8.21 静默修复。

## 完成判定

- T1-only PASS 不再推荐 ship。
- Missing implementation test 不再污染 task state。
- Gate scope 单元测试覆盖 task/batch/wave/ship 差异。
- Sync-back blocked 状态不再显示为可 apply proposal。

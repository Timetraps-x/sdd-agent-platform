# Phase 8.27 — Failure Repair Contract

## 定位

Phase 8.27 补齐 8.19 明确延期的 test failure repair flow。真实项目中 validation fail、contract drift、artifact mismatch、terminal replay、environment issue 混成一个 blocked gap，导致用户不知道应修代码、修验证命令、刷新契约、还是迁移 runtime。本 phase 建立失败分类、repair run、next-intent repair routing。

## 依赖

- Phase 8.21：正确 truth/gate blocker。
- Phase 8.22：terminal replay repair。
- Phase 8.25：migration recovery UX。
- Phase 8.26：validation cache/unsafe reason。

## 范围

1. Failure classification：contract/implementation/validation_command/artifact/environment/gate_policy/migration。
2. Repair recommendation：每类失败给 exact owner、artifact、command、expected evidence。
3. Repair run contract：repairOf、repairType、affectedTasks、requiredArtifacts。
4. Status next-intent 能推荐 repair，而不是重复 do/test 死循环。
5. Sync-back/ship 忽略 unresolved repair candidates。

## 非目标

- 不自动修改业务代码。
- 不自动 apply migration fixer。
- 不让 LLM advisor 直接判定 repair resolved。
- 不实现并行 repair queue。

## 交付物

- Failure classifier。
- Repair runtime record。
- Repair next-intent routing。
- Gap report schema refinement。
- CLI/doctor visibility。

## 验收标准

- AC-1：validation command 不可执行被分类为 `validation_command_repair`。
- AC-2：缺 artifact 被分类为 `artifact_repair`。
- AC-3：implementation test fail 被分类为 `implementation_repair`。
- AC-4：contract hash drift 被分类为 `contract_repair` 或 `migration_repair`。
- AC-5：status 推荐 repair command，不重复推荐同一个必失败 test。

## 可被下游引用的产物

- `../phase8.27-spec.md`
- `../phase8.27-plan.md`
- `../phase8.27-tasks.md`
- `../phase8.27-validation.md`

## 关键实现文件

- `packages/core/src/verification/single-task-loop.ts`
- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/workflow-gate/hard-checks.ts`
- `packages/core/src/storage/runtime-store.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/cli/src/renderers/workflow.ts`

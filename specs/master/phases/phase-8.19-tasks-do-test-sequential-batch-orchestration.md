# Phase 8.19 — Tasks / Do / Test Sequential Accumulation and Batch Validation Orchestration

## 定位

Phase 8.19 收口 `/sdd:tasks -> /sdd:do -> /sdd:test` 三段职责，让普通 workflow 支持**顺滑串行推进 + 批量验证**：`/sdd:tasks` 生成可执行与可验证的冻结合约，`/sdd:do` 在安全边界内按 task 顺序积累 implementation evidence，`/sdd:test` 在 batch / wave 边界统一验证并调用 workflow gate。

本 phase 不引入 `/sdd:do` 并行实现，也不完整落地 test 失败后的 repair 体系；失败修复只保留状态/扩展点，后续独立 phase 再设计。

## 依赖

- Phase 8.13：`/sdd:tasks` owns `tasks.md` + `verify.md`，`/sdd:test` 只消费 verify。
- Phase 8.14：contract hash / durable gap substrate。
- Phase 8.16：`WorkflowGateDecision` 是最终 gate authority。
- Phase 8.17：validation wave、environment session、acceptance evidence map、review gate separation。
- Phase 8.18：普通 UX 固化为 `/sdd:spec -> /sdd:plan -> /sdd:tasks -> /sdd:do -> /sdd:test -> decision card if needed -> /sdd:ship`。

## 范围

1. 重新定义 `/sdd:tasks` 合约生成边界。
   - `tasks.md` 必须区分 implementation order 与 validation grouping。
   - 每个 task 可声明 `change_surface`、`implementation_wave`、`validation_batch`、`validation_timing`、`requires_verify_before_next`。
   - `verify.md` 从 task matrix 副本升级为 validation batch / wave plan。
   - `verify.md` 继续由 verification-designer 生成，并绑定 `based_on_tasks_contract_hash`。

2. 重新定义 `/sdd:do` 推进边界。
   - `/sdd:do` 只负责 implementation evidence，不做最终 PASS 判断。
   - runtime 必须区分 implementation status 与 verification status。
   - 低风险 batchable task 做完后进入 `implemented_pending_validation`，允许继续推进同 wave / batch 内下一个安全 task。
   - 高风险或声明 `requires_verify_before_next: true` 的 task 仍需 task-end validation 后才能穿越。

3. 重新定义 `/sdd:test` 批量验证边界。
   - `/sdd:test` 严格消费当前 `tasks.md` + `verify.md` 合约。
   - `sdd test task <task_id>` 是兼容入口：如果 task 属于 batch，默认路由到对应 batch / wave 验证计划。
   - `sdd test wave` / `sdd test batch` 以 verify.md 的 validation plan 为依据，统一记录 environment session、task evidence、acceptance mapping 和 workflow gate decision。

4. 统一 status / next-intent。
   - workflow resolver 不再一看到单 task implemented 就无条件推荐 test。
   - 当同一 implementation wave 还有可安全推进 task 时，推荐继续 `/sdd:do`。
   - 当 batch / wave implementation 已满足验证前置时，推荐 `/sdd:test` batch / wave。

## 非目标

- 不实现 `/sdd:do` 并行执行、worker fleet、file lease 或多 agent merge。
- 不完整实现失败后的 repair run / repair queue / repair plan。
- 不让 `/sdd:test` 自动生成、刷新或修复 `verify.md`。
- 不把 validation PASS 写回 `tasks.md` completed。
- 不恢复机械 `/sdd:syncback` 到 happy path。
- 不引入 Phase 10 code graph 作为 gate 依赖。

## 交付物

- 扩展后的 task contract 字段与 parser / template / help / generated instruction 对齐。
- `verify.md` batch / wave plan 渲染与 freshness 规则。
- runtime 状态中 implementation / verification split 的最小模型。
- workflow resolver next-intent：continue do、ready for batch validation、strict task validation。
- `/sdd:test` wave/batch 语义与 verify contract 消费边界。
- status / doctor / CLI renderer 展示 deferred validation 与 batch-ready 状态。

## 验收标准

- AC-1：`/sdd:tasks` 产物能表达 implementation wave 与 validation batch，不再只能表达 per-task validation command。
- AC-2：frontend-only / JSP-only task 可以声明 batch-end validation，并禁止 Maven/Gradle backend build validation。
- AC-3：`verify.md` 包含 validation batches / waves、acceptance mapping、evidence expectations，并绑定当前 tasks contract hash。
- AC-4：低风险 batchable task 完成 `/sdd:do` 后状态为 implemented pending validation，status 推荐继续 do 同 batch / wave 内下一个 task。
- AC-5：当 batch / wave 内 required tasks 都 implemented 后，status 推荐 `/sdd:test` batch / wave，而不是逐 task test。
- AC-6：`requires_verify_before_next: true`、高风险、依赖 verified behavior 的 task 仍阻断后续 implementation，直到 test / gate 满足。
- AC-7：`/sdd:test` 对 batch / wave 生成 shared validation evidence，并映射回 task + acceptance refs。
- AC-8：workflow gate 以 whole-batch / whole-wave scope 记录 decision；validation PASS 不等于 task completed。
- AC-9：test 失败修复保持待定，仅输出分类/扩展点，不把 repair 体系混入本 phase。
- AC-10：Phase 8.3-8.18 回归不被破坏，普通 UX 仍不推荐 `/sdd:syncback`。

## 可被下游引用的产物

- `phase8.19-spec.md`：三段职责与验收边界。
- `phase8.19-plan.md`：源码落点、状态模型和迁移策略。
- `phase8.19-tasks.md`：可执行任务拆分。
- `phase8.19-validation.md`：验证矩阵与回归命令。

## 后续候选

- test failure repair routing / lightweight repair run。
- `/sdd:do` 并行执行与 file/shared-resource lease。
- 更完整的 validation batch DSL 与 UI/浏览器 evidence adapter。
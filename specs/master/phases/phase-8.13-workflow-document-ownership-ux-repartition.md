# Phase 8.13 Workflow Document Ownership and UX Repartition

## 1. 定位

Phase 8.13 在 Phase 8.12 的 task-centric evidence read model 之后，先收敛普通用户工作流入口和文档 ownership。目标是让 `/sdd:tasks` 明确拥有 `tasks.md`、`verify.md`、wave/gate 声明，让 `/sdd:test` 成为验证和 evidence judgment 消费者，并将 `/sdd:syncback` 从普通 happy path UX 中降级为底层诊断/恢复/回放 CLI。

本阶段只调整 ownership、UX projection、instructions、help、next-intent 和 `/sdd:test` 的 verify safety，不引入新的 runtime gate 引擎。

## 2. 依赖

- depends_on: Phase 8.12 Latest Eligible Run and Task-centric Evidence Read Model
- blocks: Phase 8.14 Semantic Hashes and Durable Gap Substrate
- required_by: Phase 8.14, Phase 8.17, Phase 8.18

## 3. 范围

- 将 `/sdd:tasks` 定义为普通用户路径中 `tasks.md`、`verify.md`、implementation wave declarations、validation wave declarations、tasks/verify review gate declarations 的 owner。
- 保留 `verification-designer` 作为 `verify.md` author role；`/sdd:tasks` 是阶段入口，不代表 task-planner 自审。
- 将 `/sdd:test` 定义为 `verify.md` 消费者：full workflow 默认缺失、stale 或 invalid `verify.md` 时 BLOCKED，并提示回 `/sdd:tasks` 或显式 recovery command。
- 从普通 slash projection、help common workflow、status next-intent、instruction guidance 中移除 `/sdd:syncback` happy path。
- 保留低层 `sdd sync-back inspect|apply`，定位为 diagnostic / recovery / replay / legacy compatibility。
- 保留低层 `sdd verifies *` 与 `sdd verify task`，定位为 diagnostic / compatibility / repair。

## 4. 非目标

- 不删除底层 sync-back CLI、`sync_back_decisions` 或 proposal payload。
- 不实现 semantic hashes、durable gaps、agent-team substrate、hybrid workflow-gate、validation wave runner 或 semantic writeback。
- 不改变 Phase 8.11/8.12 的 runtime authority 和 latest eligible selector 语义。
- 不让 `/sdd:test` 在 full workflow 中静默生成或刷新 `verify.md`。

## 5. 交付物

- `specs/master/phase8.13-spec.md`
- `specs/master/phase8.13-plan.md`
- `specs/master/phase8.13-tasks.md`
- `specs/master/phase8.13-validation.md`
- 更新后的 AI tool projection / Claude Code slash entries / skill routing
- 更新后的 instruction/help/status next-intent 文案
- `/sdd:test` verify strict behavior 或显式 compat refresh path

## 6. 验收标准

- 普通 `/sdd` 和 generated slash workflow 不再推荐 `/sdd:syncback`。
- `sdd sync-back inspect|apply` 仍可用于诊断、恢复和旧 run replay。
- full workflow `/sdd:test` 缺失、stale 或 invalid `verify.md` 时 BLOCKED，不静默写文件。
- help/docs/instructions 清楚区分 normal workflow 与 diagnostic/recovery commands。
- status next-intent 使用 `/sdd:tasks`、`/sdd:do`、`/sdd:test`、decision card、`/sdd:ship` 等 normal path 语言。

## 7. 可被下游引用的产物

- workflow document ownership boundary
- sync-back demotion UX contract
- `/sdd:test` verify strict safety contract
- low-level diagnostic command compatibility contract

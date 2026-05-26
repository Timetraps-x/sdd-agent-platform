# Phase 8.14 Semantic Hashes and Durable Gap Substrate

## 1. 定位

Phase 8.14 在 8.13 明确文档 ownership 后，建立稳定的 semantic compatibility 和 durable gap substrate。目标是消除 raw markdown hash 震荡，让 latest eligible selector、verify staleness、future gates 和 doctor/status 基于语义契约判断，而不是基于运行时 note、proposal 顺序或格式变化。

同时，gap 从 transient command output / run JSON 数组升级为 runtime 可追踪对象，为 agent-team、review gate、validation wave 和 recovery 提供统一 blocker 输入。

## 2. 依赖

- depends_on: Phase 8.13 Workflow Document Ownership and UX Repartition
- blocks: Phase 8.15 Agent-Team Evidence / Proposal / LLM Advisor Substrate
- required_by: Phase 8.15, Phase 8.16, Phase 8.17, Phase 8.18

## 3. 范围

- 引入 doc hash 与 contract hash 双轨：`*_doc_hash` 用于审计，`*_contract_hash` 用于 stale / compatibility / gate。
- 为 spec、plan、tasks、verify 建立 semantic contract hash；优先覆盖 tasks/verify，因为它们直接影响 test 和 latest eligible。
- `tasks_contract_hash` 只包含 task id、title、acceptance refs、affected files、dependencies、risk tags、validation requirements、required artifacts、implementation/validation wave declarations、review gate declarations。
- `tasks_contract_hash` 忽略 timestamp、run id、physical payload name、generatedAt、sync-back note、runtime status、validation output、implementation note 和 formatting-only changes。
- `verify.md` 绑定 `based_on_tasks_contract_hash`，保留 `based_on_tasks_doc_hash` 作为诊断。
- 新增或升级 durable gap records，包含 partition/task/run/stage/gate/source/category/severity/status/source refs/proposal refs/evidence refs。
- 将 durable gaps 接入 status、doctor、task evidence view 和后续 gate 输入。

## 4. 非目标

- 不执行 validation waves。
- 不引入 agent-team runtime 或 LLM advisor。
- 不做 semantic writeback apply。
- 不让 gap 自动修改 specs 文档。
- 不让 search/projection/status 成为 gate truth。

## 5. 交付物

- `specs/master/phase8.14-spec.md`
- `specs/master/phase8.14-plan.md`
- `specs/master/phase8.14-tasks.md`
- `specs/master/phase8.14-validation.md`
- semantic document hash helpers
- `verify.md` v2 frontmatter / inspection support
- durable gap runtime contract / storage helpers
- status/doctor/task evidence durable gap visibility

## 6. 验收标准

- formatting-only `tasks.md` change 改变 doc hash，但不改变 `tasks_contract_hash`。
- acceptance、validation、artifact、wave 或 gate 语义变化会改变 `tasks_contract_hash`。
- `verify.md` 绑定 `based_on_tasks_contract_hash` 并能检查 stale。
- latest eligible 和 task evidence view 能区分 doc drift 与 semantic incompatibility。
- durable gap 可被 status、doctor、task evidence view 查询并解释。
- gap terminal state 不能由 agent/team/LLM 直接关闭，必须由 runtime/gate policy 后续处理。

## 7. 可被下游引用的产物

- semantic hash contract
- tasks/verify compatibility model
- durable gap record contract
- gap source/severity/status vocabulary

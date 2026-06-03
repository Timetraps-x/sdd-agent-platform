# Phase 8.12 Latest Eligible Run and Task-centric Evidence Read Model

## 1. 定位

Phase 8.12 在 Phase 8.11 的 workflow memory authority 之上建立统一读取层。目标是让 status、run inspect、sync-back inspect/apply、doctor 使用同一个 latest eligible run selector 和 task-centric evidence view，避免“最新 run”“可写回 run”“可验收 evidence”在不同命令中各自解释。

Evidence Lookup / FTS-lite 在本阶段作为 P0 evidence location 能力落地，只查询 SQLite metadata/short excerpt，不成为 PASS 或 sync-back truth。

## 2. 依赖

- depends_on: Phase 8.11 Workflow Memory Authority and Sync-back Canonicalization
- blocks: Phase 10 Code Graph Signals consumers
- required_by: future graph/compaction/retrieval consumers and workflow UX consumers

## 3. 范围

- 抽取 latest eligible run selector，按 `projectRoot + partition + taskId` 解析候选，而不是按 path-safe branchSlug 或用户记忆 runId。
- 定义 document compatibility classes：`compatible`、`soft_stale`、`strict_stale`、`incompatible`。
- 建立 task evidence read model，汇总 latest eligible run、artifacts、evidence claims、test runs、sync-back decision、agent/team/worker runtime activity、compatibility 和 gaps。
- 实现 Evidence Lookup / FTS-lite：按 partition/task/run/logical ref/role/status/kind 查询 metadata，并解析 active/candidate/rejected/superseded payload。
- Wire status、run inspect、sync-back inspect、doctor 到同一 selector/read model。

## 4. 非目标

- 不实现向量检索、图谱检索、cross-run similarity 或 semantic rerank。
- 不索引完整 raw payload body。
- 不让 Evidence Lookup 影响 PASS、verify 或 sync-back apply 判断。
- 不实现 dashboard UI、run compaction、memory promotion 或 retention scoring。

## 5. 交付物

- `specs/master/phase8.12-spec.md`
- `specs/master/phase8.12-plan.md`
- `specs/master/phase8.12-tasks.md`
- `specs/master/phase8.12-validation.md`
- latest eligible run selector
- document compatibility model
- task evidence read model
- Evidence Lookup / FTS-lite metadata query path
- UX wiring for status/run inspect/sync-back inspect/doctor

## 6. 验收标准

- status 和 sync-back inspect 对同一 task 选择同一个 latest eligible run。
- archived、failed、strict_stale、divergent runs 默认不会被选中用于 apply。
- older compatible run 可以优先于 newer strict_stale run。
- applied sync-back 造成的文档变化被分类为 compatible 或 soft_stale，而不是误判为 hard failure。
- task evidence view 展示 logical refs、resolved payloads、runtime activity、sync-back decision 和 gaps。
- Evidence Lookup 能定位 active/candidate/rejected/superseded evidence，且输出明确不参与 gate truth。
- CLI regression 覆盖输出 shape。

## 7. 可被下游引用的产物

- `specs/master/phases/phase-8.12-latest-eligible-run-task-centric-read-model.md`
- `specs/master/phase8.12-spec.md`
- `specs/master/phase8.12-plan.md`
- `specs/master/phase8.12-tasks.md`
- `specs/master/phase8.12-validation.md`
- latest eligible run selector contract
- task evidence read model contract
- evidence lookup metadata contract

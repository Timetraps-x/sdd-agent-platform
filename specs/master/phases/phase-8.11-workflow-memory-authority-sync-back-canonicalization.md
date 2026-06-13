# Phase 8.11 Workflow Memory Authority and Sync-back Canonicalization

## 1. 定位

Phase 8.11 修复 runs 输出混乱的根因：workflow memory authority 不清晰。结构化 workflow memory 以 `.sdd/runtime.sqlite` 为权威；`.sdd/runs/<branchSlug>/evidence/**` 只保存可校验 payload；projection/index/cache 只作为可重建读取层，不参与 PASS 或 sync-back 写回判断。

本阶段先修写入边界和当前状态事实源，避免继续产生 `.sdd/runs/<runId>/agent-executions/*`、`team-sessions/*`、`worker-runtimes/*` 等 per-run structured sidecars。

## 2. 依赖

- depends_on: Phase 8.10 Workflow UX and AI Host Adapter Contract
- blocks: Phase 8.12 Latest Eligible Run and Task-centric Evidence Read Model
- required_by: Phase 8.12 task evidence read model, sync-back inspect/apply, doctor trust checks

## 3. 范围

- 新增 runtime store schema/API，承载 agent executions、team sessions、worker runtimes、sync-back decisions 和 logical artifact payload metadata。
- 新写入的 agent/team/worker runtime 记录进入 SQLite；历史 sidecar 只做非破坏性 fallback/import。
- artifact 保持 task/verify 可引用的 stable logical ref，同时写入唯一 physical payload，并在 SQLite 记录 logical ref -> payload 映射。
- `sync_back_decisions` 成为 sync-back 当前状态的 canonical table；proposal markdown 是 payload，events 是 audit history，`runs.state_json.syncBack` 只保留兼容摘要。
- digest drift、missing payload、state divergence 必须阻塞 apply，并通过 inspect/doctor 可见。

## 4. 非目标

- 不实现 advanced vector/graph retrieval。
- 不做 run compaction、retention scoring 或 dashboard。
- 不索引完整 raw payload body。
- 不删除历史 sidecar 文件。
- 不把 context/memory 的 semantic memory 合并进 runtime.sqlite。

## 5. 交付物

- `specs/master/phase8.11-spec.md`
- `specs/master/phase8.11-plan.md`
- `specs/master/phase8.11-tasks.md`
- `specs/master/phase8.11-validation.md`
- SQLite runtime authority tables/APIs
- logical artifact ref -> payload metadata
- canonical sync-back decision state
- run inspect/status/doctor minimal visibility updates

## 6. 验收标准

- 新 agent/team/worker 写入只产生 SQLite 记录，不创建新的 per-run structured sidecar 目录。
- 历史 sidecar 可被读取或导入，但不成为新 truth。
- 同一 logical artifact ref 多次写入不会互相覆盖，SQLite 能解析 active accepted payload。
- sync-back inspect/apply 以 `sync_back_decisions` 为当前状态，proposal markdown 只作为 payload。
- digest drift、missing payload、state divergence 会阻塞 apply 并被 inspect/doctor 展示。
- run inspect 展示 runtime evidence source=sqlite 或 legacy fallback。

## 7. 可被下游引用的产物

- `specs/master/phases/phase-8.11-workflow-memory-authority-sync-back-canonicalization.md`
- `specs/master/phase8.11-spec.md`
- `specs/master/phase8.11-plan.md`
- `specs/master/phase8.11-tasks.md`
- `specs/master/phase8.11-validation.md`
- runtime workflow memory authority contract
- sync-back canonical decision contract

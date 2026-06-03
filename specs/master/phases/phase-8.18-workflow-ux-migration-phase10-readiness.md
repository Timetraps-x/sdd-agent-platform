# Phase 8.18 Workflow UX Consolidation, Migration, and Phase 10 Readiness

## 1. 定位

Phase 8.18 是 Phase 8.x 的收口阶段，不再引入新的基础能力。目标是完成普通 UX、legacy compatibility、doctor/status/read model、real-case validation 和 Phase 10 readiness gate 的整理，证明 post-8.12 工作流没有机械 `/sdd:syncback`、没有 raw hash 震荡、没有 agent/LLM 越权，并保留 Phase 8.3-8.12 的业务逻辑。

## 2. 依赖

- depends_on: Phase 8.17 Validation / Test / Review Gate Separation
- blocks: Phase 10 Code Graph Signals
- required_by: Phase 10 Code Graph Signals and later retrieval/graph consumers

## 3. 范围

- 固化普通 UX 路径：`/sdd:spec` -> `/sdd:plan` -> `/sdd:tasks` -> `/sdd:do` -> `/sdd:test` -> decision card if needed -> `/sdd:ship`。
- 将 `sdd verifies *`、`sdd verify task`、`sdd sync-back inspect|apply` 明确归类为 diagnostic / compatibility / recovery / replay。
- 更新 README、user guide、AI README、command IA、architecture docs、help、instructions 和 generated entries。
- 提供 legacy migration / compatibility：old verify.md、old tasks.md、old runs.state_json.syncBack、old sync-back proposal payload、legacy sidecars、old managed `/sdd:sync-back` projection、schema mismatch diagnostics。
- 更新 CLI regression 与 real-case E2E 验证，覆盖 direct-safe、full SDD、validation wave、blocked run selector、formatting-only doc drift、semantic task change、advisor high concern、hard fail override prevention、old sync-back replay、durable gap lifecycle。
- 明确 Phase 10 Code Graph Signals 的准入条件：graph signals 只能作为 optional advisory input，不能取代 Phase 8 gate truth。

## 4. 非目标

- 不实现 Phase 10 graph providers、dashboard、vector retrieval、runtime compaction 或 retention scoring。
- 不新增基础 gate/storage/agent-team 能力。
- 不删除低层 diagnostic CLI。
- 不把 old imported state 自动升级为 authoritative PASS。

## 5. 交付物

- `specs/master/phase8.18-spec.md`
- `specs/master/phase8.18-plan.md`
- `specs/master/phase8.18-tasks.md`
- `specs/master/phase8.18-validation.md`
- updated user-facing docs and command IA
- migration/doctor compatibility checks
- CLI regression updates
- installed-project and temp real-case validation reports
- Phase 10 readiness checkpoint

## 6. 验收标准

- 普通 UX 不推荐 `/sdd:syncback`，但 low-level sync-back inspect/apply 仍可 replay/repair。
- `/sdd:test` 不静默生成 `verify.md`。
- formatting-only markdown change 不导致 verify stale 或 latest eligible hard reject。
- semantic task change 正确导致 verify stale/block。
- blocked run 不被 latest eligible 选中用于 apply。
- hard fail 不能被 LLM advisor 覆盖。
- durable gap lifecycle 可被 status/doctor/explain/recover 查到。
- Phase 8.3-8.12 baseline tests and real cases remain green。
- Phase 10 readiness 明确记录：code graph signals are optional advisory inputs only。

## 7. 可被下游引用的产物

- final post-8.12 workflow UX contract
- migration compatibility matrix
- real-case E2E validation suite
- Phase 10 readiness gate

# Phase 9.12 — Truth Alignment Runtime Projection

## 定位

Phase 9.12 增加 truthAlignment runtime projection/read model，用于表示 accepted implementation/test/goal reality 与 declared SDD truth 的一致性。它不是 stage，不写 Markdown，不替代 owner-stage agent 的语义判断；runtime 只保存 refs、hashes、status、stale metadata、owner routing 和 reasons。

## 依赖

- Phase 9.11 active chain 已移除 sync-back stage。
- Goal-verify closure 能提供 accepted reality refs。
- Spec/plan/tasks/verify canonical docs 与 stage evidence refs/hash 可由 runtime projections 读取。

## 范围

- 定义 `sdd-truth-alignment-v1` projection/read model。
- 汇总 declared truth refs：`specs/<branch>/spec.md`、`plan.md`、`tasks.md`、`verify.md` 及其 accepted hashes。
- 汇总 accepted reality refs：do/test/goal-verify accepted evidence 和 source/task boundary refs。
- 记录 `aligned | drift_detected | update_required | blocked` status。
- 记录 `ownerStage`、`semanticImpact`、`staleRefs`、`invalidatesStages`、`reasons`。
- 在 status/compact JSON/full-chain diagnostic 中暴露 truthAlignment summary。

## 非目标

- 不让 runtime 判断复杂语义差异；semantic impact 由 agent/stage-manager authored evidence 提供，runtime 验证并注册 ref/hash。
- 不把 truthAlignment 建成 `runs/<branch>/sync-back/*` 的替代 Markdown surface。
- 不自动修改 canonical docs。

## 交付物

- `../phase9.12-spec.md`
- `../phase9.12-plan.md`
- `../phase9.12-tasks.md`
- `../phase9.12-validation.md`
- Runtime projection/read-model/status changes。

## 验收标准

- Partial/missing/stale refs produce `blocked` or `update_required`, never silent `aligned`。
- `aligned` requires fresh accepted declared truth and accepted reality refs。
- Projection is derived from SQLite projections plus refs/hashes, not runtime-authored Markdown bodies。
- Status can explain owner stage and reasons when declared truth and accepted reality drift。
- Runtime close remains Markdown immutable。

## 下游引用

- Phase 9.13 consumes truthAlignment drift to create reconciliation/evidence selection decisions。
- Phase 9.14 consumes truthAlignment status in ship gate。

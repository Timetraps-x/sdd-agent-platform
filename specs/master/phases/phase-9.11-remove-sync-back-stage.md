# Phase 9.11 — Remove Sync-Back Stage

## 定位

Phase 9.11 从 active Phase 9 topology 中移除 `sync-back` stage。目标不是丢掉 sync-back 的一致性理念，而是停止把它作为 `goal-verify -> sync-back -> ship` 的普通阶段，改为后续 Phase 9.12–9.14 的 truthAlignment / truthReconciliation / ship gate projection。

目标 active chain：

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
```

## 依赖

- Phase 9.10 的 historical 9-stage real LLM baseline。
- 现有 stage close CLI、full-stage chain read model、instructions/status projections。
- Runtime/Markdown 边界：runtime 只写 SQLite，不生成、不修改 Markdown。

## 范围

- 从 active stage topology、risk profiles、full-chain diagnostics、CLI close routing、status rendering、instructions/help/slash projection 中移除 sync-back happy path。
- 将 Phase 9.8/9.10 保留为历史验证 baseline，而不是当前下一步。
- 将 `goal-verify` 的 active downstream 改为 truthAlignment source / ship gate input。
- 将 `ship` 的 active upstream 从 `sync-back` handoff 改为 accepted goal verification + truthAlignment/reconciliation gate。
- 确认新入口不再出现 `.sdd/runs/<branch>/evidence/artifacts`、generic `artifacts/*.md` 或 stageRunId-derived evidence path 语义。

## 非目标

- 不实现 truthAlignment 的完整 projection schema；这属于 Phase 9.12。
- 不实现 evidence pollution isolation；这属于 Phase 9.13。
- 不完成 ship gate truth policy；这属于 Phase 9.14。
- 不删除历史 Phase 9.8/9.10 validation evidence。

## 交付物

- `../phase9.11-spec.md`
- `../phase9.11-plan.md`
- `../phase9.11-tasks.md`
- `../phase9.11-validation.md`
- Active topology / CLI / status / instruction code changes。

## 验收标准

- Full-stage active chain reports 8 stages: `spec`, `plan`, `tasks`, `verifies`, `do`, `test`, `goal-verify`, `ship`。
- Normal CLI/status/instructions do not recommend `sdd sync-back close`。
- `goal-verify` no longer claims active `ready_for_sync_back` as next happy-path health。
- `ship` no longer requires a `sync-back -> ship` handoff as active input。
- Historical 9-stage Phase 9.10 evidence remains documented and reproducible as baseline only。
- Runtime close still creates/mutates no Markdown。

## 下游引用

- Phase 9.12 adds the truthAlignment projection that receives goal-verify truth input。
- Phase 9.13 adds reconciliation and accepted evidence selection。
- Phase 9.14 wires ship gate to aligned/reconciled truth。

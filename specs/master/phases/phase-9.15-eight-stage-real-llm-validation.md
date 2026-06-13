# Phase 9.15 — Eight-Stage Real LLM Validation

## 定位

Phase 9.15 is the integration validation phase for the new active topology. It proves the chain can run with real LLM/stage-manager authored Markdown evidence from `spec` to `ship` without `sync-back` as a stage.

Active chain:

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
```

## 依赖

- Phase 9.11 removes sync-back from active topology。
- Phase 9.12 exposes truthAlignment。
- Phase 9.13 prevents evidence pollution through accepted evidence selection。
- Phase 9.14 gates ship on aligned/reconciled truth。

## 范围

- Run a clean real LLM 8-stage chain in a temp project。
- Verify every active stage has validated StageCollaborationContract projection。
- Verify canonical docs remain under `specs/<branch>/*.md` and run evidence under `runs/<branch>/<stage>/*.md`。
- Verify close commands write SQLite only and repeated close does not create/mutate Markdown。
- Verify status/full-chain summary reports 8 active stages and truthAlignment state。
- Verify old sync-back and legacy artifact path semantics do not appear in new happy-path outputs。

## 非目标

- 不接受 mock/static/unit-only validation 作为完成证据。
- 不恢复 9-stage active chain。
- 不把 test/build 结果替代真实 CLI/LLM surface validation。

## 交付物

- `../phase9.15-spec.md`
- `../phase9.15-plan.md`
- `../phase9.15-tasks.md`
- `../phase9.15-validation.md`
- Clean real LLM validation evidence and automated check results。

## 验收标准

- Clean project reaches `ship_ready` through the 8-stage active chain。
- No `sdd sync-back close` is used in the active validation sequence。
- Every close registers validated contracts and expected runtime projections。
- Markdown snapshot before/after repeated close has no file set or hash diffs。
- CLI/status/instructions outputs do not expose `.sdd/runs/<branch>/evidence/artifacts`, generic `artifacts/*.md`, or sync-back happy-path semantics。

## 下游引用

- Phase 10 may start only after Phase 9.15 validates the active 8-stage runtime chain。

# Phase 8.23 Tasks — Accepted Evidence Set and Selection Pointer

## T1 — 新增 runtime schema 与 types

- 添加 `evidence_sets`、`evidence_set_items`、`selection_pointers`。
- 添加 TypeScript contract/type。
- migration additive，不破坏旧 sqlite。

## T2 — 实现 runtime store API

- create evidence set。
- add items。
- update selection pointer。
- resolve selected evidence。
- legacy fallback resolver。

## T3 — 改造 gate packet

- `buildWorkflowGateEvidencePacket()` 从 selection pointer 读取 accepted evidence。
- selected payload health scoped check。
- 去除 gate 对 all active payloads 的依赖。

## T4 — Gate PASS 写 selection

- PASS decision 后创建 accepted set。
- BLOCKED/FAILED 不更新 accepted pointer。
- 记录 gateDecisionId。

## T5 — CLI/doctor visibility

- run inspect/status/artifact inspect 显示 accepted evidence set。
- doctor 检查 missing pointer、drift、active-selected divergence。

## T6 — Legacy migration/fallback tests

- 旧 active payload 项目仍能读取。
- rebuild 后有 stable selection pointer。

## T7 — 重复 artifact 回归

- 多个 identical digest payload 不影响 gate。
- 最新 active changed payload 不污染 accepted set。

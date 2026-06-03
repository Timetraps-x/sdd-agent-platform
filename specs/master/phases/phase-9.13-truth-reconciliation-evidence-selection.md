# Phase 9.13 — Truth Reconciliation and Evidence Selection

## 定位

Phase 9.13 解决 contract/document 变更后的最小重跑与证据污染问题。核心是把 history 与 active truth 分开：所有 do/test/goal-verify/reconciliation attempt 都 append-only 保留，但 downstream 只消费 runtime-selected accepted evidence set，不扫描全部 `runs/<branch>/<stage>/*.md`。

## 依赖

- Phase 9.12 truthAlignment 能指出 stale/drift/owner stage。
- Runtime store 已有 `artifact_payloads`、`evidence_sets`、`evidence_set_items`、`selection_pointers` 等可复用 substrate。
- Workflow gate 已有 digest/freshness hard checks。

## 范围

- 定义 stage-level `AcceptedStageEvidenceSet` read model。
- 支持 `accepted`、`partial`、`superseded`、`rejected`、`quarantined`、`stale` evidence classification。
- 定义 `sdd-truth-reconciliation-v1` decision：owner stage、changed ref、old/new hash、change kind、semantic impact、preserved/superseded refs、invalidated stages。
- 让 downstream close/read model 使用 selected evidence pointers，而不是所有 Markdown 文件。
- 将 raw hash change 与 semantic impact 分开，计算最小 invalidation frontier。
- 对 do/test/goal-verify 的 repeated attempts 保持 append-only lineage。

## 非目标

- 不删除旧 evidence 文件。
- 不让 runtime 编写 reconciliation Markdown。
- 不用 hash changed 直接触发 full-chain rerun。
- 不绕过 owner-stage agent/stage-manager 对 semantic impact 的判断。

## 交付物

- `../phase9.13-spec.md`
- `../phase9.13-plan.md`
- `../phase9.13-tasks.md`
- `../phase9.13-validation.md`
- Evidence selection / reconciliation runtime changes。

## 验收标准

- Downstream stages consume accepted evidence pointers and exclude rejected/superseded/quarantined/stale refs。
- Documentation catch-up can preserve accepted evidence when semantic impact is `none`。
- Material acceptance/scope/implementation mismatch can invalidate only the affected frontier。
- Append-only old attempts remain auditable but cannot pollute active downstream truth。
- Runtime writes SQLite projections only and does not create/modify Markdown。

## 下游引用

- Phase 9.14 uses accepted evidence selection and reconciliation decisions in ship gate。
- Phase 9.15 validates polluted-history scenarios in a clean real LLM chain where practical。

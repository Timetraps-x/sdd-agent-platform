# Phase 9.33 — Artifact Governance and Evidence Hygiene

## 定位

Phase 9.33 承接 Phase 9.31 的 document hash / metadata 边界，进一步收敛并削减 stage evidence、runtime projection、diagnostic payload、derived evidence、manager closure request 与 accepted truth 的产物面。

本 phase 的目标不是把低价值产物降权后继续保留，而是该移除的移除：默认不生成 PASS logs、test-index artifacts、capability diagnostic Markdown sections、legacy ref bridge artifacts 和其他 non-load-bearing outputs；仅保留有当前消费者、能改变诊断/决策/审计的最小产物，避免流程假 PASS、重复 evidence 噪音和下游 ship 语义漂移。

## 依赖

- Phase 9.20 Accepted Evidence Selection and Gate Authority Unification。
- Phase 9.25 Runtime Current-State Authority。
- Phase 9.27 Evidence Graph and Selection Pointer Authority。
- Phase 9.28 Manager, Team, Context, and Capability Contracts。
- Phase 9.31 Document Hash Boundary and Metadata Simplification。
- Phase 9.32 Risk Lifecycle Graph and Active Runtime Contract P0：`LifecycleRouteProjection`、`StageWorkOrderProjection`、`EvidenceSelectionProjection`、`DiagnosticProjection` 必须已可被 status/instructions/doctor/gates 消费；否则本 phase 只能做 non-behavioral docs work，不能删除或降权 active evidence writers。

## 范围

- 定义 evidence authority taxonomy：primary stage evidence、reasoning/handoff evidence、runtime projection、diagnostic payload、derived evidence、legacy diagnostic ref、manager closure request。
- 保持 `.sdd/runs/<branch>/<stage>/*.md` 为唯一 active stage evidence Markdown surface；root `runs/...` 和 `artifacts/...` 只作为 legacy diagnostic，不可自动提升为 accepted evidence。
- 规定 gate 只能消费 runtime-selected accepted evidence set / selection pointer；raw latest、directory scan、legacy fallback、derived evidence、PASS logs 和 test-index 不得满足 primary required evidence。
- 调整 PASS command output 策略：PASS 默认不生成 log artifact 或 runtime-only pseudo artifact；如需审计，仅在 runtime table/read model 保留 command summary、exit code、duration、cache status、digest/byte count。
- 移除 `test-index-*` 作为 artifact 的路径；只在 CLI/API 当前需要时作为 runtime read model 暴露。
- 将 capability health / source classification / route diagnostics 移出 validation Markdown 主体；没有当前 status/doctor/runtime consumer 时不生成独立产物。
- 明确 manager/review/context artifacts 的权威：它们可提供 reasoning、handoff、review verdict、closure request，但 stage close truth 仍由 runtime close record、gate state、accepted edge 和 selection pointer 决定。
- 明确 task-level goal/ship readiness 与 feature-level ship readiness 的语义边界，避免局部任务 PASS 被描述成完整 feature 可出货。
- 为 doctor/reporting 增加低价值产物与 legacy ref 风险提示，但不允许 repair 自动 accept、close、rewrite refs 或刷新 stale truth。

## 非目标

- 不删除有价值的 manager/review/context 合同；本 phase 删除或停止生成低价值 logs/index/derived/bridge 产物，并明确 runtime close 才是 truth。
- 不让 runtime author 或 rewrite Markdown evidence。
- 不把 root `runs/` 恢复为 active evidence surface。
- 不把 legacy `artifacts/...` 或 `.sdd/runs/<branch>/evidence/artifacts` 作为新 gate happy path。
- 不做全量旧项目迁移；旧包产物只能用于诊断和手工/显式迁移建议。
- 不用 doctor repair 自动补齐 accepted evidence、accepted edges、stage close 或 ship readiness。

## Evidence authority taxonomy

| Level | Example | Gate authority |
|---|---|---|
| accepted truth | SQLite close record, accepted dependency edge, accepted evidence selection pointer, current gate state | yes |
| primary stage evidence | `.sdd/runs/<branch>/<stage>/validation-vN.md`, implementation/review evidence selected by runtime | yes, only after selected |
| reasoning / handoff evidence | context, review, manager closure request, collaboration contract | supports closure, not sufficient alone |
| runtime projection | `test_runs`, `test_steps`, capability health, status read model | read model / status only; no standalone artifact unless currently consumed |
| diagnostic payload | FAIL/BLOCKED/TIMEOUT stdout/stderr, repair report, command debug payload | diagnostic only and retained only while useful |
| derived evidence | acceptance coverage summary, command-output summary, context package, cache/profile/index | remove by default unless a current consumer needs the summary; cannot satisfy primary required evidence |
| legacy diagnostic ref | root `runs/...`, `artifacts/...`, `.sdd/runs/<branch>/evidence/artifacts/...` | report only; no bridge artifact |

Runtime contracts:

| Contract | 责任 | 消费方 |
|---|---|---|
| Evidence Role Contract | 为 selected/reported refs 标注 primary、reasoning、projection、diagnostic、derived、legacy | gate、doctor、status |
| Selected Evidence Read Contract | 暴露当前 runtime-selected primary evidence set，避免 raw `.sdd/runs` scan | status、inspect、ship gate、AI instructions |
| Diagnostic Retention Contract | 定义 diagnostic payload 写入、查询、保留/忽略规则 | test inspect、doctor、repair/rework |

## PASS command output policy

PASS command output is usually low value because it repeats successful stdout without proving semantic acceptance beyond the structured result. The runtime should not generate PASS log artifacts by default. If auditability requires a record, keep only minimal metadata in runtime tables/read models:

- command / shell / argv or command id。
- status / exit code / signal。
- duration / timeout / truncation flag。
- cache status / cache key / unsafe reasons。
- stdout/stderr digest and byte counts。

Full stdout/stderr should be persisted only for FAIL, BLOCKED, TIMEOUT, command error, truncation, unsafe cache, or when a validation unit explicitly declares output text as primary evidence.

## Test-index removal boundary

`test-index-*` must not be written as a stage evidence artifact or runtime-only pseudo artifact. Test index data is a read model over runtime tables and projections; expose it through status, run inspect, compact JSON, or doctor only when a consumer currently needs it. It must not be added to required stage evidence or used to satisfy `required_artifacts` / gate evidence obligations.

## Remove-safe implementation order

9.33 不能先删 writer，再补 consumer。落地顺序必须是：

1. 先确认或补齐 runtime read models：test runs、test steps、acceptance maps、selected evidence pointers、diagnostic refs。
2. 增加 consumer surfaces，让 status/inspect/doctor 读取 read model，而不是依赖 `test-index-*` 或 PASS log artifacts。
3. 加强 gate selection filtering：derived、diagnostic、legacy、PASS-log、index refs 不得满足 primary evidence obligations。
4. 停止把 PASS logs 和 `test-index-*` artifacts 写入 selected evidence、handoff refs、gate outcomes、result indexes。
5. 最后删除默认 PASS log 和 `test-index-*` artifact writes，并用真实 do/test/goal-verify/ship 验证不丢 evidence 与 diagnostics。

## Consumer lookup surfaces

移除低价值产物后，用户和 AI 应通过 runtime-backed surfaces 找信息：

- status：当前 stage、gate state、selected primary evidence summary、blocker/gap summary。
- test inspect：test runs、steps、acceptance mapping、diagnostic payload refs、retained failure output。
- evidence selected / equivalent inspect projection：按 branch/stage/task/validation unit 查看 selected primary evidence。
- doctor：legacy refs、derived-as-primary misuse、diagnostic bloat、unsafe repair suggestions。

`.sdd/runs/<branch>/<stage>/*.md` 仍是可导航 evidence storage，但当前 accepted truth 必须看 runtime-selected evidence pointer。

## Manager closure authority boundary

Manager closure artifacts remain useful because they capture stage-local reasoning, review basis, boundary constraints, and closure recommendation. They must not be treated as stage completion by themselves.

The close decision is valid only when runtime can compute it from:

- active lifecycle and stage route legality。
- fresh upstream accepted contracts and accepted dependency edges。
- selected accepted evidence set。
- required primary evidence obligations。
- blocker/gap/repair state。
- manager recommendation and review verdict as non-authoritative inputs。

## Doctor / repair behavior

Doctor may report:

- root `runs/...` refs in current docs or active evidence lists。
- `artifacts/...` or `.sdd/runs/<branch>/evidence/artifacts` refs that would be legacy-only under Phase 9.33。
- PASS logs or `test-index` refs selected as primary evidence。
- derived evidence selected as primary required evidence。
- task-level readiness described as feature-level ship readiness。

Doctor repair may rebuild indexes/projections and produce suggestions, but it must not promote any of the above to accepted truth. Repair may also prune or ignore non-load-bearing diagnostics only when doing so does not erase failure evidence still needed for active rework.

## 交付物

- `../phase9.33-spec.md`。
- `../phase9.33-plan.md`。
- `../phase9.33-tasks.md`。
- `../phase9.33-validation.md`。
- Focused tests for evidence role classification, selected evidence read models, diagnostic retention, and gate filtering。
- Real CLI/stage-flow validation proving the main SDD route does not block after PASS logs/test-index artifacts and unnecessary derived outputs are removed by default。

## 验收标准

- PASS command output is not generated as a default artifact; FAIL/BLOCKED/TIMEOUT output remains available only as scoped diagnostic payload through inspect/doctor surfaces。
- `test-index-*` artifacts are removed from stage evidence/runtime-only pseudo artifact paths, handoff refs, result indexes, and gate-required evidence lists; equivalent data is exposed only as read models when needed。
- Derived evidence is removed by default unless a current consumer needs it, and it cannot satisfy primary gate obligations。
- Root `runs/...` and legacy `artifacts/...` refs are reported as legacy diagnostics and cannot be accepted by fallback or bridge artifact。
- Manager closure request remains usable for stage-local closure recommendation, but runtime close truth still requires accepted evidence and gate state。
- Test/goal/ship outputs distinguish task-level readiness from feature-level ship readiness。
- Users and AI can locate selected primary evidence and retained diagnostics without scanning raw run directories。
- Real stage-flow validation confirms the change reduces low-value evidence noise without causing normal do/test/goal-verify/ship to stall。

## 可被下游引用的产物

- Evidence authority taxonomy。
- Evidence Role Contract。
- Selected Evidence Read Contract。
- Diagnostic Retention Contract。
- Remove-safe implementation order。
- PASS command output removal/minimal-retention policy。
- Test-index removal/read-model-only boundary。
- Manager closure non-authoritative boundary。
- Legacy diagnostic ref policy for root `runs/...` and `artifacts/...`.

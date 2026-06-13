# Phase 9.32 — Risk Lifecycle Graph and Active Runtime Contract P0

## 定位

Phase 9.32 是真实 SDD/LLM 流程验证后补出的 P0-0 修复 phase。它的目标不是修一个 `sdd status` 推荐错误或某个 command 缺参数，而是把风险判定、生命周期图、stage handoff、preflight/work order、evidence schema、status/instructions/doctor 的权威边界统一到 runtime active contract。

本 phase 是 Phase 9 当前最高优先级：风险-生命周期完整闭环必须先于非 P0 evidence cleanup、UX polish、性能优化或局部 fallback 修复。没有 active lifecycle graph 时，平台不能继续推荐、执行或伪造 stage-local 工作。

## 真实问题表象

真实业务仓库验证暴露了同一底层问题的多种表象：

| 表象 | 直接症状 | 根因分类 |
|---|---|---|
| `/sdd:spec` 只写 `spec.md`，没有创建 runtime 需要的 lifecycle projection | 后续 `tasks close`、`plan close` 被 `Lifecycle risk decision projection is missing` 拒绝 | implementation drift + authority design gap |
| `sdd status` 推荐 `/sdd:tasks gaps`，但 `plan.md` 缺失且 lifecycle graph 不存在 | LLM 按 status 写了 `tasks.md` 和 tasks evidence，runtime 最后拒绝 close | status truth source design gap |
| `/sdd:tasks gaps` 在 `plan.md` 缺失时仍继续写正常 tasks evidence | skipped/required stage 未由 active graph 决定，而是靠文档缺口和 LLM 判断 | lifecycle graph gap |
| `/sdd:do` 在 route blocked 前已经创建/绑定 run 或 reconcile evidence | preflight 不是第一步，blocked state 产生正常运行噪音 | implementation ordering bug |
| do evidence schema、kind、workOrderId 不透明 | LLM 查源码、猜 schema、手算 workOrderId | work order projection design gap |
| do evidence accepted 后才暴露缺 verifies -> do handoff | earliest missing handoff 没有在 preflight 阶段暴露 | route projection gap |
| doctor 建议裸 `sdd run create`，生成 `.sdd/runs/unscoped` | diagnostic recovery 不区分 blocker 类型，裸 run create 被当作修复路径 | product boundary + diagnostic design gap |
| spec scout 文件名、frontmatter、hash 大小写等隐藏约定导致 false gap | runtime schema 与 AI instruction 不同源 | schema visibility/test coverage gap |
| `verify.md` 由 CLI 生成，冲突于 runtime 不 author Markdown 原则 | happy path、repair/scaffold path、runtime projection 边界混淆 | authority design gap |

## 底层根因

底层根因是 runtime 已经按严格状态机和结构化契约执行，但 AI entry、status、doctor、instructions 仍按“LLM 读 Markdown 后自己补流程”的旧模型运行。

具体拆分为五个 authority gap：

1. **Risk gap**：`LifecycleRiskDecision` 还像 profile/requiredStages 结果，没有完整输出 runtime-owned graph instance。
2. **Route gap**：status/instructions/doctor 自己推 next action，没有消费 runtime active graph 的 legal next action。
3. **Work order gap**：stage-local command 没有先拿 workOrderId、required inputs/outputs、artifact schemas、targetRef/hash、closure command。
4. **Evidence gap**：gate 与 close 需要结构化 evidence，但 AI 只能从源码或旧示例猜 kind/contract/hash。
5. **Diagnostic gap**：doctor/recovery 只给通用修复建议，没有按 blocker type 指向 owner stage、expected/actual、repair command。

## P0-0 目标效果

完成后必须达到以下效果：

- `/sdd` 和 `/sdd:spec` 创建或刷新 `LifecycleRiskDecision` 时，同步持久化 `LifecycleGraphInstance`。
- `direct`、`compact`、`full`、`research`、`blocked` 都是注册 graph template；required/skipped/blocked stage 与 handoff obligation 来自 graph，不来自散落 if/else。
- `status`、`instructions`、slash command、doctor、router 使用同一份 active runtime contract。
- 缺 active graph 时只能推荐 `/sdd` 或 `/sdd:spec` 修复入口，不能推荐 `/sdd:tasks gaps`、`/sdd:do` 或 close。
- stage-local entries 严格 preflight-first：blocked 时不写正常 evidence、不创建正常 run、不修改 canonical Markdown、不猜 schema。
- work order projection 暴露 schema 和 refs，LLM 不需要查源码或手算 `workOrderId`。
- earliest missing handoff 在 evidence authoring 之前暴露。
- doctor recovery 按 blocker type 输出 owner stage、expected/actual、repair command，不再建议裸 `sdd run create` 作为 workflow 修复。

## Risk decision authority boundary

| Layer | Owns | Must not own |
|---|---|---|
| LLM/orchestrator | intent extraction, ambiguity summary, candidate risk signal narration, user-facing explanation | lifecycle legality, hard gate downgrade, graph mutation |
| Specialist agent/subagent | independent code/doc/domain validation, risk evidence, feasibility findings | workflow-affecting transition decision |
| Runtime | deterministic policy, hard gate combinations, graph template selection, graph instance persistence, stage legality, next action, closure gate | Markdown authoring, semantic truth inference |
| Human/project owner | explicit approval/override for high-impact, low-confidence, irreversible, external-state, release-sensitive actions | silent bypass of policy gates |

Risk signal extraction may use LLM/agents, but runtime is the only authority that turns signals into lifecycle legality.

## Composite risk signal v1

P0 must support at least these dimensions:

- `data_metric_correctness`
- `aggregation_query`
- `business_rule_semantics`
- `ui_backend_contract`
- `api_contract`
- `database_schema`
- `state_transition`
- `security_or_permission`
- `external_system_dependency`
- `validation_oracle_unclear`
- `irreversible_or_external_side_effect`
- `multi_module_or_cross_layer`

Each signal records source, confidence, evidence refs, policy effect, and whether human approval is required.

## Lifecycle graph contract

`LifecycleGraphTemplate` is registered platform capability. `LifecycleGraphInstance` is branch/run/task scoped runtime truth.

```yaml
lifecycle_graph_instance:
  graphId: runtime-generated
  templateId: direct | compact | full | research | blocked
  branch: <partition>
  decisionRef: <lifecycle-risk-decision-ref>
  nodes:
    - id: spec | plan | tasks | verifies | do | test | goal-verify | ship
      state: required | skipped | blocked | optional
      requiredArtifacts: []
      closurePredicates: []
  edges:
    - from: spec
      to: plan
      consumes: []
      stalePolicy: block | preserve_if_unaffected | diagnostic_only
  currentNode: null
  legalNextActions: []
  blockedActions: []
  requiredHandoffs: []
  skippedNodes: []
  repairAction: null
```

A skipped node is not a missing document gap. A missing document is blocking only if the active graph says the node/artifact is required.

## Active Runtime Contract projections

| Projection | P0 fields | Required behavior |
|---|---|---|
| `LifecycleRouteProjection` | graph id/template/version, current node, legal next actions, blocked actions, earliest missing handoff, skipped nodes, repair action | status/router/doctor must use this as workflow truth |
| `StageWorkOrderProjection` | workOrderId, target stage/task, required input refs, required output kinds, artifact schemas, targetRef/targetHash, selected agents/materials, closure command | generated instructions and stage managers consume this before writing |
| `EvidenceSelectionProjection` | accepted refs, selected refs, roles, schema versions, stale/rejected/superseded/quarantined refs | gates cannot consume raw latest, derived summaries, or candidate fallback |
| `DiagnosticProjection` | blocker type, owner stage, expected/actual, repair command, legacy/candidate fallback info, doctor hints | doctor/status verbose explain and repair without mutating truth |

## Stage-local preflight-first protocol

Every stage-local entry follows this order:

```text
1. resolve branch/task/user intent
2. read LifecycleRouteProjection
3. if missing/stale/incompatible: block and recommend lifecycle repair
4. request StageWorkOrderProjection for target stage
5. if blocked: report DiagnosticProjection and stop
6. author canonical/evidence artifacts according to work order schema
7. register/reconcile evidence
8. close stage through runtime predicate
9. emit handoff or next legal action
```

Forbidden in P0:

- writing stage evidence before route/work-order explicitly allows it;
- creating normal scoped runs for blocked preflight;
- writing `verify.md` or other canonical Markdown from runtime happy path;
- guessing evidence `kind`, `contract`, `targetRef`, `targetHash`, `reviewRef`, `reviewHash`, or `workOrderId`;
- deriving legal next action from document existence alone.

## Status / instructions / doctor alignment

- `status` compact view shows the active graph node, legal next action, and first blocker only.
- `status --verbose` may show diagnostic details, but not override graph legal next.
- `instructions <stage> --json` includes the work order schema when allowed; when blocked, it includes only blocker and repair guidance.
- generated `.claude/commands/sdd/*.md` must call preflight/work-order before authoring.
- doctor maps blocker types to owner stage and repair command; it must not suggest unscoped run creation for lifecycle projection missing.

## Implementation priority

P0 order:

1. Persist graph instance on `/sdd` and `/sdd:spec` lifecycle decision.
2. Make status/instructions/slash/doctor consume `LifecycleRouteProjection` and stop independent next-intent recomputation.
3. Add `StageWorkOrderProjection` with schemas, refs, and workOrderId.
4. Enforce preflight-first in `/sdd:plan|tasks|do|test|ship` and runtime APIs.
5. Expose `EvidenceSelectionProjection` and `DiagnosticProjection` in read models.
6. Remove or block unsafe fallback paths: raw latest evidence, candidate fallback as gate truth, unscoped run recovery, hidden filename conventions.
7. Add regression tests and real LLM stage-flow validation.

P1/P2 work such as low-value evidence cleanup, UX compaction, additional adapters, or performance polish must not start if P0 graph authority is still missing for the main workflow path.

## 交付物

- `../phase9.32-spec.md`。
- `../phase9.32-plan.md`。
- `../phase9.32-tasks.md`。
- `../phase9.32-validation.md`。
- Updated Phase 9 master spec and Phase status index.


## Validation matrix

| Scenario | Expected result |
|---|---|
| fresh `/sdd:spec` on new branch | lifecycle decision and graph instance exist before status recommends next stage |
| compact graph skips plan | `plan.md` missing is not a blocking document gap; tasks work order explains skipped plan |
| full graph requires plan | status recommends `/sdd:plan`, not `/sdd:tasks gaps` |
| lifecycle projection missing | status/instructions/doctor recommend lifecycle repair only |
| `/sdd:do` while verifies->do handoff missing | preflight blocks before evidence/run creation and reports earliest missing handoff |
| do work order requested | JSON includes workOrderId, requiredOutputKinds, artifact schemas, targetRef/hash, closure command |
| old evidence schema submitted | runtime rejects with schema diagnostic and repair hint, not source-code guessing |
| doctor on lifecycle blocker | reports owner=`lifecycle`, expected active graph, actual missing/stale, repair command; no bare `run create` |
| hash casing differs | normalized hash comparison avoids false mismatch |
| legacy candidate/derived evidence exists | reported diagnostic-only and cannot satisfy gate |
| runtime-generated `verify.md` path encountered | classified as repair/scaffold path, not normal runtime Markdown authoring |
| real LLM flow | completes spec -> legal next -> work order -> stage evidence -> close without manual source-code schema lookup |

## 验收标准

- `LifecycleGraphInstance` is persisted and visible through status JSON after `/sdd` or `/sdd:spec`.
- `status`, `instructions`, slash commands, router, and doctor derive legal next action from `LifecycleRouteProjection`.
- Stage-local commands refuse to author normal artifacts or normal runs when preflight is blocked.
- Work orders expose all schema and ref fields needed by LLM/stage managers.
- Evidence gates consume only runtime-selected accepted evidence.
- Doctor recovery is blocker-specific and does not create unscoped runs as workflow repair.
- The validation matrix includes a real LLM stage-flow run, not only scans or unit simulations.

## 可被下游引用的产物

- P0-0 risk-to-lifecycle graph priority.
- Risk decision authority boundary.
- Composite risk signal v1.
- LifecycleGraphTemplate / LifecycleGraphInstance contract.
- Active Runtime Contract projection split.
- Stage-local preflight-first protocol.
- Status/instructions/doctor graph-aware alignment.
- P0 validation matrix.

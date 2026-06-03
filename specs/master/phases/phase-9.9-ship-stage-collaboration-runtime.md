# Phase 9.9 — Ship Stage Collaboration Runtime

## 定位

Phase 9.9 将 artifact/runtime 模式扩展到 ship 阶段。历史 9-stage baseline 中，ship 消费 `sync-back -> ship` handoff 并形成终态 closure；Phase 9.14 起，active ship gate 改为消费 accepted goal verification、truthAlignment/truthReconciliation projection、accepted evidence selection pointer 与 readiness evidence。Ship 是终态 runtime decision，不再生成下游 handoff。

本 phase 不做整体跨阶段调度，只实现 ship 阶段本地 closure 与 final readiness decision；后续 Phase 9.14 会替换 sync-back input 依赖。

## 依赖

- Historical Phase 9.8 `sync-back -> ship` handoff projection for the completed 9-stage baseline。
- Active Phase 9.14 gate will require goal-verify accepted evidence plus aligned/reconciled truth instead of sync-back handoff。
- 现有 ship readiness、doctor/capability health、release.md、accepted evidence、repair/migration substrate。
- Phase 9.1–9.7 的 active stage artifact registration、closure、handoff 模式。

## 范围

- 定义 ship-stage `StageWorkOrder`、`StageCollaborationContract`、artifact frontmatter contract、closure request、runtime closure decision、StageOutcome 与 final readiness projection。
- `ship-manager` 作为 stage-local coordinator；`release-drafter` 可写/更新 `specs/<branch>/release.md` when release artifact is needed。
- `ship-validator` 写 `runs/<branch>/ship/ship-readiness-vN.md`，记录 upstream refs、truthAlignment/reconciliation status、doctor/status/capability/gap summary。
- `release-reviewer` 写 `runs/<branch>/ship/release-review-vN.md`，记录 release readiness verdict、blocking findings、risk acceptance needs。
- `ship-manager` 写 `runs/<branch>/ship/ship-manager-vN.md`，记录 coordination、rework 或 final closure request basis。
- Runtime `StageWorkOrder(ship)` 只声明约束、证据义务、accepted contract kinds、closure predicates、capability surfaces、advisory signals、context refs 与 rework policy，不 hard-dispatch ship-stage agent-team、skill 或固定 Markdown 文件。
- `ship-manager + LLM` 根据 work order 产出 `StageCollaborationContract(ship)`，选择 stage-local agent roles、skills/materials、evidence strategy、checkpoints 与 rework handling；runtime 注册 ref/hash/status/projection 到 SQLite 并校验越权。
- Runtime 注册 `runs/<branch>/ship/*.md` frontmatter/hash projection；Phase 9.14 起校验 truthAlignment/reconciliation freshness、accepted upstream chain、doctor/capability/repair/gap status、release doc hash if present、review/manager freshness。
- Runtime 写 `StageRuntimeDecision(ship)`、StageOutcome、ship readiness/final decision projection、blocked/rejected next-action projection when not ready。
- 非 ready 状态只写 runtime rejection/next-action/projection，不伪造 ship ready，不生成 Markdown。

## 非目标

- 不发布 package、不 push、不创建 release、不执行外部发布 side effect。
- 不让 ship-manager、reviewer、agent-team 或 skill output 直接标记 ship ready。
- 不让 runtime 写 release Markdown 或 ship evidence Markdown。
- 不实现整体 lifecycle scheduler。
- 不让 runtime hard-dispatch ship-stage agent-team、skill、material 组合；这些由 runtime-validated `StageCollaborationContract(ship)` 决定。

## 交付物

- `../phase9.9-spec.md`
- `../phase9.9-plan.md`
- `../phase9.9-tasks.md`
- `../phase9.9-validation.md`
- Runtime contract/code changes for ship-stage registration and closure.

## 验收标准

- Ready case includes validated `StageCollaborationContract(ship)` projection, accepted upstream truth refs, optional `specs/<branch>/release.md` when required, role-separated `runs/<branch>/ship/*.md`, and SQLite final readiness projection.
- Phase 9.14 active runtime closure requires aligned/reconciled truth, validated collaboration contract, complete accepted upstream chain, no blocking doctor/capability/repair/gap issue, non-blocking release review, and manager closure artifact.
- Final decision references upstream closure projections, truthAlignment/truthReconciliation projections, accepted evidence sets, collaboration contract ref/hash, registered ship evidence refs, and release refs/hashes if present.
- Missing review, unresolved truth drift, stale accepted evidence, open blocker, capability gap, repair/migration issue, release doc drift, invalid collaboration contract, exhausted rework, or authority violation returns actionable next-action/rejection/StageOutcome with no ship-ready decision.
- Runtime does not create or modify Markdown or perform external release side effects.
- Status/doctor/ship can report compact final readiness health.

## 下游引用

- Phase 10 may consume final runtime truth and optional code graph signals as advisory inputs, but ship readiness remains runtime-owned Phase 9 truth.

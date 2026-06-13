# Phase 9.2 — Plan-to-Tasks Stage Collaboration Runtime

## 定位

Phase 9.2 将 Phase 9.1 已跑通的 spec-stage artifact/runtime 模式扩展到 plan 阶段。目标是让 `plan-manager + plan agent-team + runtime` 形成阶段本地闭环：agent/stage-manager 写计划语义与厚证据，runtime 只注册、校验、裁决、写 SQLite projection，并在 reviewed plan 可被接受时生成 plan -> tasks handoff projection。

本 phase 不做整体跨阶段调度，只实现 plan 阶段本地 closure 与 handoff 能力。

## 依赖

- Phase 9.1 spec -> plan MVP 已完成，并验证 `specs/<branch>/spec.md`、`runs/<branch>/spec/*.md`、`runtime.sqlite` 三条链路。
- Phase 9.0 的 runtime / Orchestrator / stage-manager / agent-team / skill authority boundary。
- 已存在的 lifecycle risk、active stage graph、runtime projection、handoff、doctor/status substrate。

## 范围

- 定义 plan-stage `StageWorkOrder`、`StageCollaborationContract`、artifact frontmatter contract、closure request、runtime closure decision、StageOutcome 与 handoff projection。
- `plan-manager` 作为 stage-local coordinator；`plan-drafter` 写/改 `specs/<branch>/plan.md`。
- `plan-reviewer` 写 `runs/<branch>/plan/plan-review-vN.md`，记录 target ref/hash、verdict、finding/blocking counts。
- `plan-manager` 写 `runs/<branch>/plan/plan-manager-vN.md`，记录 coordination、rework 或 closure request basis。
- 必要时 `scout` / professional capability agents 写 `runs/<branch>/plan/*.md` 厚证据。
- Runtime `StageWorkOrder(plan)` 只声明约束、证据义务、accepted contract kinds、closure predicates、capability surfaces、advisory signals、context refs 与 rework policy，不 hard-dispatch plan-stage agent-team、skill 或固定 Markdown 文件。
- `plan-manager + LLM` 根据 work order 产出 `StageCollaborationContract(plan)`，选择 stage-local agent roles、skills/materials、evidence strategy、checkpoints 与 rework handling；runtime 注册 ref/hash/status/projection 到 SQLite 并校验越权。
- Runtime 注册 `runs/<branch>/plan/*.md` frontmatter/hash projection，校验 accepted spec handoff、current plan hash、review/manager freshness、lifecycle legality。
- Runtime 接受 reviewed `specs/<branch>/plan.md` refs/hashes，并写 `StageRuntimeDecision(plan)`、StageOutcome 与 `StageHandoffPacket(plan -> tasks)` projection。
- 非 ready 状态只写 runtime rejection/next-action/projection，不伪造 accepted plan，不生成 Markdown。

## 非目标

- 不执行 tasks/verifies/do/test/ship 阶段。
- 不实现整体 stage scheduler。
- 不让 plan-manager、reviewer、agent-team 或 skill output 直接标记 gate pass / workflow truth。
- 不让 runtime 写 `plan.md`、`plan-review.md`、`plan-manager.md`、`handoff.md` 或任何 Markdown。
- 不让 runtime hard-dispatch plan-stage agent-team、skill、material 组合；这些由 runtime-validated `StageCollaborationContract(plan)` 决定。

## 交付物

- `../phase9.2-spec.md`
- `../phase9.2-plan.md`
- `../phase9.2-tasks.md`
- `../phase9.2-validation.md`
- Runtime contract/code changes for plan-stage registration and closure.

## 验收标准

- Ready case includes validated `StageCollaborationContract(plan)` projection, `specs/<branch>/plan.md`, role-separated `runs/<branch>/plan/*.md`, and SQLite projections.
- Runtime closure requires fresh accepted spec input, validated collaboration contract, current plan hash, approved plan review, and manager closure artifact.
- Handoff references accepted plan ref/hash/contract hash, accepted spec input, collaboration contract ref/hash, closure projection, and registered plan evidence refs.
- Missing review, stale spec input, stale plan hash, blocking review, invalid collaboration contract, exhausted rework, or authority violation returns actionable next-action/rejection/StageOutcome with no accepted plan.
- Runtime does not create or modify Markdown.
- Status/doctor can report compact plan collaboration/closure health.

## 下游引用

- Phase 9.3 tasks-stage collaboration runtime consumes accepted plan handoff projection.

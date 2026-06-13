# Phase 9.7 — Goal-Verify Stage Collaboration Runtime

## 定位

Phase 9.7 将 artifact/runtime 模式扩展到 goal-verify 阶段。历史实现会在 accepted goal verification 后生成 `goal-verify -> sync-back` handoff；Phase 9.11 起，active downstream 改为 truthAlignment source / ship gate input。

本 phase 不做整体跨阶段调度，只实现 goal-verify 阶段本地 closure 与 downstream truth input 能力。

## 依赖

- Phase 9.6 test -> goal-verify handoff projection。
- 现有 goal-level verify、acceptance coverage、durable gap、doctor/status substrate。
- Phase 9.1–9.6 的 stage artifact registration、closure、handoff 模式。

## 范围

- 定义 goal-verify-stage `StageWorkOrder`、`StageCollaborationContract`、artifact frontmatter contract、closure request、runtime closure decision、StageOutcome 与 handoff projection。
- `goal-verify-manager` 作为 stage-local coordinator；`goal-validator` 写 `runs/<branch>/goal-verify/goal-verification-vN.md`。
- `goal-reviewer` 写 `runs/<branch>/goal-verify/goal-review-vN.md`，记录 goal coverage verdict、missing/partial acceptance、risk findings。
- `goal-verify-manager` 写 `runs/<branch>/goal-verify/goal-verify-manager-vN.md`，记录 coordination、gap/rework 或 closure request basis。
- Runtime `StageWorkOrder(goal-verify)` 只声明约束、证据义务、accepted contract kinds、closure predicates、capability surfaces、advisory signals、context refs 与 rework policy，不 hard-dispatch goal-verify-stage agent-team、skill 或固定 Markdown 文件。
- `goal-verify-manager + LLM` 根据 work order 产出 `StageCollaborationContract(goal-verify)`，选择 stage-local agent roles、skills/materials、evidence strategy、checkpoints 与 rework handling；runtime 注册 ref/hash/status/projection 到 SQLite 并校验越权。
- Runtime 注册 `runs/<branch>/goal-verify/*.md` frontmatter/hash projection，校验 test input freshness、accepted spec/plan/tasks/verifies/do/test chain refs、acceptance coverage、review/manager freshness。
- Runtime 写 goal verification decision、durable gap/rejection if needed、`StageRuntimeDecision(goal-verify)`、StageOutcome；历史 baseline 写 `StageHandoffPacket(goal-verify -> sync-back)`，Phase 9.11 起 active path 写 truthAlignment source / ship gate input projection。
- 非 ready 状态只写 runtime rejection/gap/next-action/projection，不伪造 accepted goal verification，不生成 Markdown。

## 非目标

- 不执行 sync-back apply；Phase 9.11 起不再把 sync-back 作为 active downstream stage。
- 不让 validator/reviewer/manager 文本声明直接标记 release readiness。
- 不让 runtime 写 goal verification Markdown。
- 不实现整体 lifecycle scheduler。
- 不让 runtime hard-dispatch goal-verify-stage agent-team、skill、material 组合；这些由 runtime-validated `StageCollaborationContract(goal-verify)` 决定。

## 交付物

- `../phase9.7-spec.md`
- `../phase9.7-plan.md`
- `../phase9.7-tasks.md`
- `../phase9.7-validation.md`
- Runtime contract/code changes for goal-verify-stage registration and closure.

## 验收标准

- Ready case includes validated `StageCollaborationContract(goal-verify)` projection, role-separated `runs/<branch>/goal-verify/*.md`, accepted upstream truth refs, and SQLite projections.
- Runtime closure requires fresh test input, validated collaboration contract, complete acceptance coverage, non-blocking goal review, and manager closure artifact.
- Historical handoff references accepted goal verification decision, collaboration contract ref/hash, coverage projection refs, closure projection, and registered goal-verify evidence refs; Phase 9.11 active path feeds truthAlignment/ship gate instead.
- Missing coverage, stale test input, durable gap, blocking review, invalid collaboration contract, exhausted rework, or authority violation returns actionable next-action/rejection/StageOutcome with no accepted goal verification.
- Runtime does not create or modify Markdown.
- Status/doctor can report compact goal-verify collaboration/closure health.

## 下游引用

- Phase 9.8 historical sync-back baseline consumed `goal-verify -> sync-back`; Phase 9.11+ active topology uses Phase 9.12 truthAlignment and Phase 9.14 ship gate instead.

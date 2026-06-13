# Phase 9.3 — Tasks-to-Verifies Stage Collaboration Runtime

## 定位

Phase 9.3 将同一 artifact/runtime 模式扩展到 tasks 阶段。目标是让 `tasks-manager + task agent-team + runtime` 形成阶段本地闭环：任务拆分、边界、验收映射由 agent/team 写入 canonical task document 与厚证据，runtime 注册 refs/hashes/frontmatter 并只在 reviewed tasks 可接受时生成 tasks -> verifies handoff projection。

本 phase 不做整体跨阶段调度，只实现 tasks 阶段本地 closure 与 handoff 能力。

## 依赖

- Phase 9.2 accepted plan handoff projection。
- Phase 9.1/9.2 已验证的 stage artifact registration、closure、handoff 模式。
- 现有 task parser、task graph、verification contract、runtime truth substrate。

## 范围

- 定义 tasks-stage `StageWorkOrder`、`StageCollaborationContract`、artifact frontmatter contract、closure request、runtime closure decision、StageOutcome 与 handoff projection。
- `tasks-manager` 作为 stage-local coordinator；`tasks-drafter` 写/改 `specs/<branch>/tasks.md`。
- `task-slicer` / capability agents 可写 `runs/<branch>/tasks/task-slicing-vN.md`、风险/依赖/验收映射证据。
- `tasks-reviewer` 写 `runs/<branch>/tasks/tasks-review-vN.md`，记录 target ref/hash、verdict、finding/blocking counts。
- `tasks-manager` 写 `runs/<branch>/tasks/tasks-manager-vN.md`，记录 coordination、rework 或 closure request basis。
- Runtime `StageWorkOrder(tasks)` 只声明约束、证据义务、accepted contract kinds、closure predicates、capability surfaces、advisory signals、context refs 与 rework policy，不 hard-dispatch tasks-stage agent-team、skill 或固定 Markdown 文件。
- `tasks-manager + LLM` 根据 work order 产出 `StageCollaborationContract(tasks)`，选择 stage-local agent roles、skills/materials、evidence strategy、checkpoints 与 rework handling；runtime 注册 ref/hash/status/projection 到 SQLite 并校验越权。
- Runtime 注册 `runs/<branch>/tasks/*.md` frontmatter/hash projection，校验 accepted plan input、current tasks hash、review/manager freshness、task ids/acceptance refs 基本可计算性。
- Runtime 接受 reviewed `specs/<branch>/tasks.md` refs/hashes，并写 `StageRuntimeDecision(tasks)`、StageOutcome 与 `StageHandoffPacket(tasks -> verifies)` projection。
- 非 ready 状态只写 runtime rejection/next-action/projection，不伪造 accepted tasks，不生成 Markdown。

## 非目标

- 不执行 verifies/do/test/ship 阶段。
- 不实现 task execution scheduling 或并行 do wave。
- 不让 task reviewer 或 manager 的文本声明直接成为 accepted task truth。
- 不让 runtime 写 `tasks.md` 或任何 run evidence Markdown。
- 不让 runtime hard-dispatch tasks-stage agent-team、skill、material 组合；这些由 runtime-validated `StageCollaborationContract(tasks)` 决定。

## 交付物

- `../phase9.3-spec.md`
- `../phase9.3-plan.md`
- `../phase9.3-tasks.md`
- `../phase9.3-validation.md`
- Runtime contract/code changes for tasks-stage registration and closure.

## 验收标准

- Ready case includes validated `StageCollaborationContract(tasks)` projection, `specs/<branch>/tasks.md`, role-separated `runs/<branch>/tasks/*.md`, and SQLite projections.
- Runtime closure requires fresh accepted plan input, validated collaboration contract, current tasks hash, approved tasks review, and manager closure artifact.
- Handoff references accepted tasks ref/hash/contract hash, accepted plan input, collaboration contract ref/hash, task ids/acceptance refs summary, closure projection, and registered tasks evidence refs.
- Missing review, stale plan input, stale tasks hash, duplicate/invalid task ids, blocking review, invalid collaboration contract, exhausted rework, or authority violation returns actionable next-action/rejection/StageOutcome with no accepted tasks.
- Runtime does not create or modify Markdown.
- Status/doctor can report compact tasks collaboration/closure health.

## 下游引用

- Phase 9.4 verifies-stage collaboration runtime consumes accepted tasks handoff projection.

# Phase 9.5 — Do-to-Test Stage Collaboration Runtime

## 定位

Phase 9.5 将 artifact/runtime 模式扩展到 do 阶段。do 阶段的 canonical surface 不是 runtime-authored Markdown，而是 implementer 在工作区产生的代码/配置变更及其文件 hash、task boundary、review evidence。Runtime 只注册 agent/stage-manager evidence、校验任务边界和 freshness、写 SQLite closure truth，并在 accepted implementation state 可测试时生成 do -> test handoff projection。

本 phase 不做整体跨阶段调度，不引入并行 do wave，只实现 do 阶段本地 closure 与 handoff 能力。

## 依赖

- Phase 9.4 accepted verifies handoff projection。
- 现有 task execution、review/debug/validator evidence、affected file、latest eligible run、accepted evidence substrate。
- Phase 9.1–9.4 的 stage artifact registration、closure、handoff 模式。

## 范围

- 定义 do-stage `StageWorkOrder`、`StageCollaborationContract`、artifact frontmatter contract、closure request、runtime closure decision、StageOutcome 与 handoff projection。
- `do-manager` 作为 stage-local coordinator；`implementer` 修改工作区代码/配置并写 `runs/<branch>/do/implementation-vN.md`。
- `code-reviewer` 写 `runs/<branch>/do/code-review-vN.md`，记录 reviewed task ids、changed file refs/hashes、verdict、finding/blocking counts。
- `debugger` 在 review/validation 失败后可写 `runs/<branch>/do/debug-vN.md`。
- `do-manager` 写 `runs/<branch>/do/do-manager-vN.md`，记录 coordination、rework 或 closure request basis。
- Runtime `StageWorkOrder(do)` 只声明约束、证据义务、accepted contract kinds、closure predicates、capability surfaces、advisory signals、context refs 与 rework policy，不 hard-dispatch do-stage agent-team、skill 或固定 Markdown 文件。
- `do-manager + LLM` 根据 work order 产出 `StageCollaborationContract(do)`，选择 stage-local agent roles、skills/materials、evidence strategy、checkpoints 与 rework handling；runtime 注册 ref/hash/status/projection 到 SQLite 并校验越权。
- Runtime 注册 `runs/<branch>/do/*.md` frontmatter/hash projection，校验 accepted verifies input、task boundary、changed file hash snapshot、review/manager freshness、authority boundary。
- Runtime 写 `StageRuntimeDecision(do)`、StageOutcome、implementation state projection 与 `StageHandoffPacket(do -> test)` projection。
- 非 ready 状态只写 runtime rejection/next-action/projection，不伪造 implementation acceptance，不生成 Markdown。

## 非目标

- 不运行 test commands。
- 不引入整体 task scheduler、parallel do wave 或 worktree fleet。
- 不让 implementer/reviewer/manager 文本声明直接标记 task done 或 gate pass。
- 不让 runtime 写代码、修改 Markdown 或生成 evidence artifact。
- 不让 runtime hard-dispatch do-stage agent-team、skill、material 组合；这些由 runtime-validated `StageCollaborationContract(do)` 决定。

## 交付物

- `../phase9.5-spec.md`
- `../phase9.5-plan.md`
- `../phase9.5-tasks.md`
- `../phase9.5-validation.md`
- Runtime contract/code changes for do-stage registration and closure.

## 验收标准

- Ready case includes validated `StageCollaborationContract(do)` projection, changed workspace file hash projection, role-separated `runs/<branch>/do/*.md`, and SQLite projections.
- Runtime closure requires fresh accepted verifies input, validated collaboration contract, valid task boundary, current changed-file hashes, approved code review, and manager closure artifact.
- Handoff references accepted implementation state, task ids, changed file refs/hashes, collaboration contract ref/hash, closure projection, and registered do evidence refs.
- Missing review, stale verifies input, changed-file drift, task boundary violation, blocking review, invalid collaboration contract, exhausted rework, or authority violation returns actionable next-action/rejection/StageOutcome with no accepted implementation state.
- Runtime does not create or modify Markdown or source files.
- Status/doctor can report compact do collaboration/closure health.

## 下游引用

- Phase 9.6 test-stage collaboration runtime consumes do -> test handoff projection.

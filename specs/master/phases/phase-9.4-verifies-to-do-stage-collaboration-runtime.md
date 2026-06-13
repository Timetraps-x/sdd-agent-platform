# Phase 9.4 — Verifies-to-Do Stage Collaboration Runtime

## 定位

Phase 9.4 将 artifact/runtime 模式扩展到 verifies 阶段。目标是让 `verifies-manager + verification agent-team + runtime` 形成阶段本地闭环：验证策略和 acceptance coverage 由 agent/team 写入 canonical verification document 与厚证据，runtime 注册 refs/hashes/frontmatter 并只在 reviewed verification contract 可接受时生成 verifies -> do handoff projection。

本 phase 不做整体跨阶段调度，只实现 verifies 阶段本地 closure 与 handoff 能力。

## 依赖

- Phase 9.3 accepted tasks handoff projection。
- 现有 `specs/<branch>/verify.md`、verification contract、test runtime、acceptance evidence map substrate。
- Phase 9.1–9.3 的 stage artifact registration、closure、handoff 模式。

## 范围

- 定义 verifies-stage `StageWorkOrder`、`StageCollaborationContract`、artifact frontmatter contract、closure request、runtime closure decision、StageOutcome 与 handoff projection。
- `verifies-manager` 作为 stage-local coordinator；`verifies-drafter` 写/改 `specs/<branch>/verify.md`。
- testing/security/performance/observability capability agents 可写 `runs/<branch>/verifies/*.md` 验证设计证据。
- `verifies-reviewer` 写 `runs/<branch>/verifies/verifies-review-vN.md`，记录 target ref/hash、coverage verdict、finding/blocking counts。
- `verifies-manager` 写 `runs/<branch>/verifies/verifies-manager-vN.md`，记录 coordination、rework 或 closure request basis。
- Runtime `StageWorkOrder(verifies)` 只声明约束、证据义务、accepted contract kinds、closure predicates、capability surfaces、advisory signals、context refs 与 rework policy，不 hard-dispatch verifies-stage agent-team、skill 或固定 Markdown 文件。
- `verifies-manager + LLM` 根据 work order 产出 `StageCollaborationContract(verifies)`，选择 stage-local agent roles、skills/materials、evidence strategy、checkpoints 与 rework handling；runtime 注册 ref/hash/status/projection 到 SQLite 并校验越权。
- Runtime 注册 `runs/<branch>/verifies/*.md` frontmatter/hash projection，校验 accepted tasks input、current verify hash、review/manager freshness、acceptance coverage 可计算性。
- Runtime 接受 reviewed `specs/<branch>/verify.md` refs/hashes，并写 `StageRuntimeDecision(verifies)`、StageOutcome 与 `StageHandoffPacket(verifies -> do)` projection。
- 非 ready 状态只写 runtime rejection/next-action/projection，不伪造 accepted verification contract，不生成 Markdown。

## 非目标

- 不执行 implementation 或 test commands。
- 不实现 do/test 调度。
- 不让 verification reviewer 文本声明直接替代 runtime coverage/gate truth。
- 不让 runtime 写 `verify.md` 或任何 run evidence Markdown。
- 不让 runtime hard-dispatch verifies-stage agent-team、skill、material 组合；这些由 runtime-validated `StageCollaborationContract(verifies)` 决定。

## 交付物

- `../phase9.4-spec.md`
- `../phase9.4-plan.md`
- `../phase9.4-tasks.md`
- `../phase9.4-validation.md`
- Runtime contract/code changes for verifies-stage registration and closure.

## 验收标准

- Ready case includes validated `StageCollaborationContract(verifies)` projection, `specs/<branch>/verify.md`, role-separated `runs/<branch>/verifies/*.md`, and SQLite projections.
- Runtime closure requires fresh accepted tasks input, validated collaboration contract, current verify hash, approved verifies review, and manager closure artifact.
- Handoff references accepted verify ref/hash/contract hash, accepted tasks input, collaboration contract ref/hash, acceptance coverage summary, closure projection, and registered verifies evidence refs.
- Missing review, stale tasks input, stale verify hash, incomplete acceptance coverage, blocking review, invalid collaboration contract, exhausted rework, or authority violation returns actionable next-action/rejection/StageOutcome with no accepted verify contract.
- Runtime does not create or modify Markdown.
- Status/doctor can report compact verifies collaboration/closure health.

## 下游引用

- Phase 9.5 do-stage collaboration runtime consumes accepted verifies handoff projection.

# Phase 9.6 — Test-to-Goal-Verify Stage Collaboration Runtime

## 定位

Phase 9.6 将 artifact/runtime 模式扩展到 test 阶段。目标是让 `test-manager + test/validator agent-team + runtime` 形成阶段本地闭环：test runner/validator 写命令执行与判定证据，runtime 只登记 refs/hashes、结构化 test_runs/test_steps/acceptance evidence、裁决测试 closure，并在可进入 goal verification 时生成 test -> goal-verify handoff projection。

本 phase 不做整体跨阶段调度，只实现 test 阶段本地 closure 与 handoff 能力。

## 依赖

- Phase 9.5 do -> test handoff projection。
- 现有 test runtime、validation wave、test_steps、acceptance evidence map、capability evidence boundary substrate。
- Phase 9.1–9.5 的 stage artifact registration、closure、handoff 模式。

## 范围

- 定义 test-stage `StageWorkOrder`、`StageCollaborationContract`、artifact frontmatter contract、closure request、runtime closure decision、StageOutcome 与 handoff projection。
- `test-manager` 作为 stage-local coordinator；`test-runner` 执行/汇总命令并写 `runs/<branch>/test/test-execution-vN.md`。
- `validator` 写 `runs/<branch>/test/validation-vN.md`，记录 acceptance refs、commands、result summary、blocking failures。
- `test-reviewer` 可写 `runs/<branch>/test/test-review-vN.md`，独立审查 evidence 与 flakiness/environment risk。
- `test-manager` 写 `runs/<branch>/test/test-manager-vN.md`，记录 coordination、rerun/rework 或 closure request basis。
- Runtime `StageWorkOrder(test)` 只声明约束、证据义务、accepted contract kinds、closure predicates、capability surfaces、advisory signals、context refs 与 rework policy，不 hard-dispatch test-stage agent-team、skill 或固定 Markdown 文件。
- `test-manager + LLM` 根据 work order 产出 `StageCollaborationContract(test)`，选择 stage-local agent roles、skills/materials、evidence strategy、checkpoints 与 rework handling；runtime 注册 ref/hash/status/projection 到 SQLite 并校验越权。
- Runtime 注册 `runs/<branch>/test/*.md` frontmatter/hash projection，校验 do input freshness、test command evidence、acceptance mapping、review/manager freshness、capability gates。
- Runtime 写 test_runs/test_steps/accepted validation evidence projection、`StageRuntimeDecision(test)`、StageOutcome 与 `StageHandoffPacket(test -> goal-verify)` projection。
- 非 ready 状态只写 runtime rejection/next-action/projection，不伪造 PASS，不生成 Markdown。

## 非目标

- 不执行 goal-level verification。
- 不让 command output 或 validator text alone 成为 gate truth。
- 不让 runtime 写 test evidence Markdown。
- 不实现 daemon-first or background scheduler as default trigger。
- 不让 runtime hard-dispatch test-stage agent-team、skill、material 组合；这些由 runtime-validated `StageCollaborationContract(test)` 决定。

## 交付物

- `../phase9.6-spec.md`
- `../phase9.6-plan.md`
- `../phase9.6-tasks.md`
- `../phase9.6-validation.md`
- Runtime contract/code changes for test-stage registration and closure.

## 验收标准

- Ready case includes validated `StageCollaborationContract(test)` projection, structured test result projections, role-separated `runs/<branch>/test/*.md`, and SQLite closure truth.
- Runtime closure requires fresh do input, validated collaboration contract, mapped acceptance evidence, non-blocking test result, and manager closure artifact.
- Handoff references accepted test evidence set, test run/step projection refs, collaboration contract ref/hash, closure projection, and registered test evidence refs.
- Missing command evidence, stale do input, failed/blocking tests, unmapped acceptance, invalid collaboration contract, exhausted rework, or authority violation returns actionable next-action/rejection/StageOutcome with no test PASS closure.
- Runtime does not create or modify Markdown.
- Status/doctor can report compact test collaboration/closure health.

## 下游引用

- Phase 9.7 goal-verify stage collaboration runtime consumes test -> goal-verify handoff projection.

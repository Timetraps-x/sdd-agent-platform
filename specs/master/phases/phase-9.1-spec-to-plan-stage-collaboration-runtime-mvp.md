# Phase 9.1 — Spec-to-Plan Stage Collaboration Runtime MVP

## 定位

Phase 9.1 是 Phase 9 的第一条可执行纵切：先把 spec 阶段跑成 agent-team/stage-manager authored artifact registration + stage collaboration control loop。它必须能确认 reviewed `specs/<branch>/spec.md` 是否有效，注册 `runs/<branch>/spec/*.md` evidence refs/hashes/frontmatter，持久化 SQLite runtime truth，并通过 runtime-owned handoff projection 交给 plan。

它验证通用协议：

```text
LifecycleRiskDecision
  -> active lifecycle stage graph
  -> RuntimeNextAction.enter_stage(spec)
  -> StageWorkOrder(spec)
      carries truth refs, hard constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy
  -> spec-manager + LLM produce StageCollaborationContract(spec)
      selects stage-local agent roles, skills, materials, evidence strategy, checkpoints, and rework handling
  -> runtime registers/validates StageCollaborationContract ref/hash/projection in SQLite
  -> validated contract drives spec-stage agent-team execution
      agent-team/stage-manager write specs/<branch>/spec.md and runs/<branch>/spec/*.md evidence artifacts with frontmatter contracts
  -> runtime registers artifact refs/frontmatter/hashes into SQLite
  -> StageClosureRequest(spec) derived from registered projections
  -> RuntimeAdjudication / RuntimeClosureDecision
  -> ClarificationGate / SpecDecisionRecord / RuntimeProposalRejection / ReworkExhaustedReport classification
  -> SpecArtifactClosure
  -> accepted specs/<branch>/spec.md refs/hashes when downstream semantic consumption is active
  -> StageRuntimeDecision(spec), StageOutcome, and StageHandoffPacket(spec -> plan) SQLite projections
```

## 依赖

- Phase 9.0 总纲。
- Phase 8 runtime truth / accepted evidence / repair / capability adoption substrates。
- `../agent-team-sdd-platform-playbook.md` 的 spec-first vertical slice 判断。
- `../agent-team-skill-runtime-workflow-models.md` 的 spec 阶段模型图。

## 范围

- 新增 stage collaboration contracts，覆盖 `StageWorkOrder`、stage-manager/LLM authored `StageCollaborationContract`、runtime contract registration/validation projection、`StageClosureRequest`、`RuntimeClosureDecision`、`StageOutcome`。
- 新增/落地 spec artifact closure refs，串联 accepted spec refs/hashes、agent-authored run evidence refs/hashes、frontmatter projections、SQLite projections。
- 从 LifecycleRiskDecision 和 active lifecycle graph 派生 spec `StageWorkOrder`，但 WorkOrder 只声明约束、证据义务、accepted contract kinds、closure predicates、capability surfaces、advisory signals 与 execution-control policy，不固定具体 Markdown 文件清单或团队编排。
- 由 `spec-manager + LLM` 生成 `StageCollaborationContract`，决定 spec stage 内 agent-team、skill、material pack、evidence strategy、checkpoint 与 rework plan；runtime 只注册、校验越权并投影到 SQLite。
- 表达 1-n 专业协作参与者、parallel group、runtime fan-in，而不是固定串行调用或 runtime hard-dispatch。
- 注册并校验 `runs/<branch>/spec/*.md` evidence 的 frontmatter、refs、hashes；测试 fixture 可以使用 `scout.md`、`spec-review-vN.md`、`spec-manager-vN.md` 作为首个可运行示例，但协议不能要求固定文件名。
- 校验 current `specs/<branch>/spec.md` hash 与 review/manager artifact frontmatter 一致。
- 建立 ClarificationGate 与 SpecDecisionRecord。
- ready_for_plan 时确认 `specs/<branch>/spec.md` 已被 approved review 与 manager closure 引用且可接受，并记录 `specHash` / `specContractHash`。
- 记录 StageRuntimeDecision(spec) SQLite projection。
- 记录引用 accepted spec、hashes、projection refs、evidence refs 的 StageHandoffPacket(spec -> plan) SQLite projection。
- blocked / clarification / rejected / rework-exhausted / no-op 只写 runtime projections 与 registered evidence refs，不伪造 accepted spec，不生成 Markdown artifact。
- 在 status/doctor 中展示 compact collaboration/closure health。

## 非目标

- 不实现 plan/tasks/verifies/do/test 全阶段 control loop。
- 不执行任意 external skill。
- 不实现 code graph signals。
- 不引入 daemon-first runtime。
- 不允许 stage-manager closure request、agent-team 输出或 skill output 直接改变 gate truth、accepted evidence、repair closure 或 ship readiness。
- 不让 runtime 生成 stage-local collaboration contract；该合约由 stage-manager + LLM 产出，runtime 只注册、校验和投影。
- 不让 Orchestrator 处理 spec stage 内自动 rework；只有 rework exhaustion、human_required、redirect_required、policy/capability/runtime repair 等跨边界 outcome 才返回 Orchestrator。

## 交付物

- `../phase9.1-spec.md`
- `../phase9.1-plan.md`
- `../phase9.1-tasks.md`
- `../phase9.1-validation.md`

## 验收标准

- direct/simple 能走 no-op/lightweight spec profile，且不强制 accepted `spec.md`。
- spec `StageWorkOrder` 能把 runtime truth、约束、证据义务、accepted contract kinds、closure predicates、capability surfaces、advisory signals、context refs 与 rework policy 交给 `spec-manager`。
- `spec-manager + LLM` 能产出 runtime-registered `StageCollaborationContract`，并由该合约决定 spec stage 内 agent-team、skill、material、evidence plan、checkpoint 与 rework plan。
- runtime 能校验 StageCollaborationContract 是否越权，并把 ref/hash/status/selected agents/skills/materials/evidence plan/permission projection 写入 SQLite；runtime 不创作该合约。
- blocking ambiguity 能生成 ClarificationGate 和 registered evidence refs，不产生 spec -> plan handoff。
- answered clarification 能生成 SpecDecisionRecord，并在 resolved 后接受 reviewed spec。
- valid registered review + manager closure artifacts 能确认 accepted `spec.md` refs/hashes、StageRuntimeDecision 与 spec -> plan handoff。
- handoff 必须引用 accepted spec、spec hash/contract hash、adjudication projection、registered `runs/<branch>/spec/*.md` evidence refs。
- invalid/authority-violating closure request 能生成 actionable RuntimeProposalRejection 和 evidence refs，不接受 spec。
- stage-internal rework 达到上限时必须产生 `ReworkExhaustedReport`，runtime 分类 StageOutcome，Orchestrator 只处理用户决策、跨 stage redirect、授权/能力处理、blocked 报告、runtime repair 或手动重新进入同 stage。
- status/doctor 可见 compact collaboration/closure health。
- temp-sdd 验证能看到 `specs/<branch>/spec.md`、`runs/<branch>/spec/*.md`、`runtime.sqlite` 三条产物链被串起来，且 Phase 9.1 runtime 不写 Markdown。

## 下游引用

- Phase 9.2 extends the same protocol to plan -> tasks.
- Phase 9.3 extends the same protocol to tasks -> verifies.
- Phase 9.4 extends the same protocol to verifies -> do.
- Phase 9.5 extends the same protocol to do -> test.
- Phase 9.6 extends the same protocol to test -> goal-verify.
- Phase 9.7 extends the same protocol to goal-verify closure.
- Phase 9.8 remains the historical sync-back baseline, superseded as active topology by Phase 9.11.
- Phase 9.9 extends the same protocol to final ship readiness, with Phase 9.14 replacing sync-back handoff consumption with truthAlignment/reconciliation.

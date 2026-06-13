# Phase 9.0 — Agent-Team SDD Stage Collaboration Runtime

## 定位

Phase 9 是新的 agent-team SDD runtime 大阶段。它把 Phase 8 已经具备的 lifecycle risk、runtime truth、accepted evidence、repair、professional capability、agent-team evidence substrate、external skill source、doctor/status/ship 等能力，收束为一个可执行的阶段协作运行时。

目标不是 autonomous swarm，而是：

```text
风险驱动的 SDD workflow control plane
+ stage collaboration runtime
+ professional capability routing
+ permissioned skill execution/evidence boundary
+ runtime-owned decision/handoff/repair/gate truth
```

## 依赖

- Phase 8.21–8.28 runtime correctness、evidence、repair、performance、migration、validation cache、professional capability adoption。
- `../agent-team-skill-runtime-research-summary.md`
- `../agent-team-skill-runtime-workflow-models.md`
- `../agent-team-sdd-platform-playbook.md`

## 范围

- 定义 Phase 9 总体目标效果。
- 建立 stage collaboration runtime 的权威边界。
- 明确 lifecycle risk 如何驱动阶段路径、active stage graph、consumer edge 与 agent-team 强度。
- 定义 lifecycle-aware stage registration：不同 lifecycle profile 注册不同的 required/skipped/blocked stage、canonical artifact、runtime decision、evidence 与 stale behavior。
- 定义 stage artifact closure：每个阶段结束时把 accepted canonical artifact refs/hashes、agent-authored `runs/<branch>/<stage>/*.md` evidence refs/hashes、SQLite runtime projection 串成同一条可诊断链。
- 定义 `StageWorkOrder -> StageCollaborationContract -> StageClosureRequest -> RuntimeClosureDecision -> StageOutcome` 双层协议：runtime 给约束/义务/能力面，stage-manager + LLM 决定 stage-local agent-team、skill、materials 与 evidence strategy，runtime 注册并校验协作合约。
- 定义 Orchestrator -> runtime -> stage-manager -> runtime -> Orchestrator 握手：Orchestrator 管跨 stage 进入/退出和用户交互，stage-manager 管 stage 内协作/rework，runtime 管 legality/closure/handoff/repair truth。
- 定义 stage 内自动 rework 耗尽后的归属分类：stage-manager 停止自动重试，提交 `ReworkExhaustedReport`，runtime 分类为 human_required / redirect_required / policy_change_required / capability_unavailable / stage_blocked / runtime_repair_required，再由 Orchestrator 处理跨边界控制。
- 将旧 Phase 9 Code Graph Signals 后移到 Phase 10。
- 将 Phase 9.1 定义为 spec agent-authored artifact registration + spec -> plan MVP 纵切。

- 明确 `/sdd:*` 统一 intake、目标解析、directional stage routing 的目标效果。
- 明确自然语言参数优先匹配已有 workflow object；唯一命中时按对象边界执行，未命中才作为新 intent 路由。
- 明确后置命令可以回退到前置 truth，前置命令只能产生 handoff，不能自动向后执行。
## 非目标

- 不实现 code graph signals；该范围归 Phase 10。
- 不实现全阶段 multi-agent swarm。
- 不让 stage-manager、member agent、subagent 或 skill 拥有 lifecycle authority。
- 不改变 gate/accepted evidence/repair 的权威边界。
- 不让 runtime 生成或修改 Markdown artifact；runtime 只注册、校验、投影 refs/hashes/frontmatter。
- 不让 runtime hard-dispatch stage-local agent-team、skill、material 组合；runtime 只暴露约束、能力面、证据义务和 closure predicates。
- 不让 Orchestrator 处理 stage 内 rework；Orchestrator 只处理 runtime 分类后的用户决策、跨 stage 路由、授权/能力处理、blocked 报告或重新进入同 stage。

## 交付物

- `../phase9-spec.md`
- `../phase9.1-spec.md` / `../phase9.1-plan.md` / `../phase9.1-tasks.md` / `../phase9.1-validation.md`
- `../phase9.2-spec.md` / `../phase9.2-plan.md` / `../phase9.2-tasks.md` / `../phase9.2-validation.md`
- `../phase9.3-spec.md` / `../phase9.3-plan.md` / `../phase9.3-tasks.md` / `../phase9.3-validation.md`
- `../phase9.4-spec.md` / `../phase9.4-plan.md` / `../phase9.4-tasks.md` / `../phase9.4-validation.md`
- `../phase9.5-spec.md` / `../phase9.5-plan.md` / `../phase9.5-tasks.md` / `../phase9.5-validation.md`
- `../phase9.6-spec.md` / `../phase9.6-plan.md` / `../phase9.6-tasks.md` / `../phase9.6-validation.md`
- `../phase9.7-spec.md` / `../phase9.7-plan.md` / `../phase9.7-tasks.md` / `../phase9.7-validation.md`
- `../phase9.8-spec.md` / `../phase9.8-plan.md` / `../phase9.8-tasks.md` / `../phase9.8-validation.md`
- `../phase9.9-spec.md` / `../phase9.9-plan.md` / `../phase9.9-tasks.md` / `../phase9.9-validation.md`
- `../phase9.10-spec.md` / `../phase9.10-plan.md` / `../phase9.10-tasks.md` / `../phase9.10-validation.md`
- `../phase9.11-spec.md` / `../phase9.11-plan.md` / `../phase9.11-tasks.md` / `../phase9.11-validation.md`
- `../phase9.12-spec.md` / `../phase9.12-plan.md` / `../phase9.12-tasks.md` / `../phase9.12-validation.md`
- `../phase9.13-spec.md` / `../phase9.13-plan.md` / `../phase9.13-tasks.md` / `../phase9.13-validation.md`
- `../phase9.14-spec.md` / `../phase9.14-plan.md` / `../phase9.14-tasks.md` / `../phase9.14-validation.md`
- `../phase9.15-spec.md` / `../phase9.15-plan.md` / `../phase9.15-tasks.md` / `../phase9.15-validation.md`

## 验收标准

- Phase 9 总目标清楚描述 agent-team SDD stage collaboration runtime 的目标效果。
- Phase 9 显式引用调研、模型图、玩法文档。
- Phase 9.1 明确为 spec artifact closure + spec -> plan control loop MVP。
- Phase 9.2–9.7 顺序落到 plan/tasks/verifies/do/test/goal-verify；Phase 9.8/9.10 保留 historical sync-back baseline；Phase 9.11–9.15 落 active 8-stage truthAlignment/ship gate。
- 旧 Phase 9 Code Graph Signals 被改为 Phase 10。
- runtime authority、stage-manager closure request、agent-team evidence、skill evidence 边界保持清晰。
- lifecycle-aware stage graph、consumer edge、stale behavior 需要写入总纲，并以 SQLite projection 作为 runtime truth。
- stage artifact closure 清晰区分 `specs/<branch>/...` canonical artifact、agent-authored `runs/<branch>/<stage>/*.md` evidence、`runtime.sqlite` projection，并明确 runtime 只确认 artifact 有效，不创作语义内容、不生成 Markdown。
- `/sdd:*` 统一 intake、目标解析、自然语言匹配已有对象、缺失时路由新 intent 的目标效果清晰。
- directional routing 清晰：后置命令可回退前置 truth，前置命令不能自动向后执行。
- `StageCollaborationContract` 是 stage-manager/LLM authored artifact；runtime 注册 ref/hash/projection 到 SQLite，并校验越权，但不创作该合约。
- stage 内自动 rework 有上限；达到上限后由 runtime 做失败归因/owner classification，并通过 `StageOutcome` 返回 Orchestrator。

## 下游引用

- Phase 9.1 spec-to-plan Stage Collaboration Runtime MVP。
- Phase 9.2 plan-to-tasks Stage Collaboration Runtime。
- Phase 9.3 tasks-to-verifies Stage Collaboration Runtime。
- Phase 9.4 verifies-to-do Stage Collaboration Runtime。
- Phase 9.5 do-to-test Stage Collaboration Runtime。
- Phase 9.6 test-to-goal-verify Stage Collaboration Runtime。
- Phase 9.7 goal-verify Stage Collaboration Runtime；历史 baseline 曾生成 goal-verify -> sync-back，active path 改为 truthAlignment source。
- Phase 9.8 Superseded Sync-Back Baseline。
- Phase 9.9 ship Stage Collaboration Runtime；Phase 9.14 起消费 truthAlignment/reconciliation gate。

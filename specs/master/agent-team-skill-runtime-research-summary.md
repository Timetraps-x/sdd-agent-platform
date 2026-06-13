# Phase 8.29 Agent-Team、Skill 与 SDD Runtime 调研结论汇总

本文汇总当前会话中围绕 Phase 8.29 的 agent-team、skill、SDD runtime、阶段推进协调模型、开源 agent-team 实现、分布式协调模型类比，以及本项目现状对比形成的调研结论。

## 1. 背景与核心问题

Phase 8.21–8.28 已经补强了 runtime truth、gate correctness、terminal replay、accepted evidence set、validation cache、repair contract、professional capability adoption 等基础能力。但这些阶段更多解决的是：

- 运行态事实与门禁事实如何分层；
- evidence 如何被接受、复用、缓存、修复；
- professional capability 如何进入 SDD 生命周期；
- doctor/status/ship 如何读取 runtime state；
- skill capability metadata 如何导入并成为 capability source。

但它们还没有真正打通一个问题：

> agent-team 和 skill 在 SDD workflow 中到底是什么身份、如何参与、谁推进流程、谁协调 handoff、谁拥有状态权威。

当前问题不是单纯增加 `next_stage_agent_plan` 字段，也不是把每个 `/sdd:*` 命令包装成多 agent 调用，而是要重新明确 SDD 的运行形态：

```text
SDD runtime 负责 workflow authority、state ownership、policy/evidence/gate adjudication；
Stage chief agent 负责阶段内认知组织和 proposal；
member agent/subagent/skill 负责受控地产出 finding、artifact、candidate evidence 或 execution record；
runtime 对 proposal 逐项裁决，提交 decision，再生成 next action 或 handoff。
```

关键不变量：

```text
Chief proposes; runtime adjudicates; user clarifies; gate accepts.
```

## 2. 当前代码实现现状

### 2.1 已存在的运行态基础

当前代码并不是完全没有 agent-team 基础。已有的重要 substrate 包括：

- task routing / team-mode policy；
- foreground subagent execution；
- agent execution record；
- team session record；
- stage team runtime record types；
- capability catalog；
- capability adoption runtime；
- fan-in evidence set；
- workflow gate decision；
- doctor/status/ship 读取 runtime state。

相关模块包括：

- `packages/core/src/router/routing.ts`
  - `routeSddTask`
  - `inspectTeamModePolicy`
- `packages/core/src/router/team-mode.ts`
  - `buildTeamModePolicy`
- `packages/core/src/router/agent-runtime.ts`
  - `TeamModePolicy`
  - `AgentExecutionRecord`
  - `TeamSessionRecord`
- `packages/core/src/execution/foreground-subagents.ts`
  - `runForegroundSubagents`
- `packages/core/src/execution/agent-execution-records.ts`
  - `buildAgentExecutionRecord`
  - `buildTeamSessionRecord`
  - `writeAgentExecutionRecord`
  - `writeTeamSessionRecord`
- `packages/core/src/execution/stage-team-runtime.ts`
  - `StageTeamSessionRecord`
  - `StageRoleResultRecord`
  - `LlmAdvisorAssessmentRecord`
  - `FanInEvidenceSetRecord`
  - `describeStageTeamActivation`
- `packages/core/src/storage/runtime-store.ts`
  - `agent_executions`
  - `team_sessions`
  - `stage_team_sessions`
  - `stage_role_results`
  - `llm_advisor_assessments`
  - `fan_in_evidence_sets`
  - `workflow_gate_decisions`
  - `capability_adoptions`
- `packages/core/src/registries/agent-capability-catalog.ts`
  - professional domains、workflow domains、command mappings、lifecycle hooks、authority/evidence expectations。
- `packages/core/src/status/project-status.ts`
  - `inspectStageTeamHealth`
  - `inspectWorkflowGateHealth`
  - `inspectCapabilityHealth`
- `packages/core/src/doctor/doctor.ts`
  - stage team runtime、capability health、workflow gate runtime、repair recording。
- `packages/core/src/lifecycle/ship.ts`
  - `runShip` 使用 project status、doctor、workflow gate、open repairs。

这些说明项目已经有“记录 agent/subagent 行为”和“检查 runtime state”的基础，但还不等于完整 agent-team workflow。

### 2.2 当前实现的主要缺口

当前缺口集中在生产路径的 stage-level control loop：

1. **stage-level team session producer 不完整**
   - `stage_team_sessions`、`stage_role_results` 等类型和表存在；
   - 但非测试路径中，真正驱动 spec→plan→tasks→do→test→ship 的 stage team producer 仍偏薄。

2. **agent-team 尚未成为全生命周期的阶段协作机制**
   - task routing/team-mode 更真实；
   - command-team runtime 有 registry/inspection；
   - 但 spec、plan、tasks、test、ship 等 stage 之间没有统一的 chief proposal、runtime decision、handoff reconciliation 协议。

3. **capability adoption 已有 runtime，但缺少 stage 内的真实协作闭环**
   - Phase 8.28 引入 professional capability adoption；
   - 但 professional capability 多是 capability health / catalog / gate 层面的事实；
   - 尚未形成“stage chief 根据需求调度 professional agent/skill，再由 runtime 裁决采纳”的闭环。

4. **skill import 已解决 metadata 入口，但 skill 运行身份未完全接入 workflow**
   - 已实现 `sdd init --import-skill` 和 `sdd update --import-skill`；
   - imported skill 是 capability source / candidate evidence source，不是生命周期权威；
   - 后续需要明确 skill invocation 如何由 chief proposal 发起、由 runtime 授权、由 evidence policy 接受。

5. **handoff 仍偏 projection，不是协作协议**
   - 当前有 stage projection、handoff projection；
   - 但缺少 next-stage 读取 handoff 后的 reconciliation、accept/reject/escalate 机制。

结论：

> 当前项目具备 agent-team runtime 的底座，但没有真正形成“阶段内协作 + 阶段间 handoff + runtime 裁决”的 SDD Stage Collaboration Runtime。

## 3. Phase 8.21–8.28 对 Phase 8.29 的约束

Phase 8.29 不能破坏 Phase 8.21–8.28 已确立的 authority/evidence/gate 体系。

### 3.1 Runtime truth 分层

Phase 8.21 已经明确区分：

- observed truth；
- accepted truth；
- gate truth；
- projection truth。

因此 agent/team/skill 不能直接写 workflow truth。它们最多产出：

- finding；
- proposal；
- candidate evidence；
- execution record；
- design context；
- command output；
- browser snapshot；
- external reference。

进入 gate truth 必须经过 runtime policy/gate acceptance。

### 3.2 Accepted evidence set 是门禁输入

Phase 8.23 已经明确：

> gate packet 读取 selected accepted evidence，不读取 latest active payload。

这意味着 chief agent 或 skill 最新输出不能自动变成 gate 输入。它们必须先成为 accepted evidence set 的一部分。

### 3.3 Cache 是 evidence reuse，不是 gate shortcut

Phase 8.26 明确 validation evidence cache 只能复用 evidence，不能跳过 gate pass。

这对 agent-team 也适用：

- agent 的历史建议不能直接重放为当前通过；
- skill 的历史输出不能直接代表当前任务有效；
- runtime 必须检查 contract hash、source/target closure、accepted refs、staleness。

### 3.4 Repair 必须通过新 PASS 关闭

Phase 8.27 明确 repair closure 依赖 fresh PASS gate/accepted evidence，而不是诊断文本。

因此如果 runtime 拒绝 agent proposal，不应进入盲目循环，而应生成明确的 repair/action：

- 需要什么 evidence；
- 需要哪个 artifact contract；
- 是否需要 command output；
- 是否需要 user clarification；
- 是否打开 repair；
- retry budget 是否还允许继续。

### 3.5 Professional capability adoption 是全生命周期能力，不是单点调用

Phase 8.28 已经定义 lifecycle hooks：

- `spec.capability_review`
- `plan.capability_strategy`
- `tasks.capability_topology`
- `do.capability_execution`
- `test.capability_validation`
- `sync_back.capability_completion_policy`
- `ship.capability_release_risk`

Phase 8.29 应把 agent-team/skill 协作放入这些 lifecycle hooks，而不是只放在 `/sdd do` 或 `/sdd test`。

## 4. Agent / Subagent / Skill 在 SDD 中的身份

### 4.1 SDD runtime

SDD runtime 是 workflow authority 和 state owner。

职责：

- 读取当前 stage state；
- 生成或接收 work order；
- 接收 chief/member/subagent/skill proposal；
- 按 contract、policy、evidence type、staleness、authority scope 裁决；
- 提交 runtime decision；
- 生成 clarification、repair、next action、handoff；
- 维护 gate truth、accepted evidence、repair lifecycle、ship readiness。

runtime 不应该承担完整业务语义推理。它只裁决结构化协议：

- proposal 是否符合 contract；
- evidence 是否足够；
- source 是否可信；
- refs 是否 stale；
- proposal 是否越权；
- 是否需要 user/project owner 澄清；
- 是否可降级为 advisory。

### 4.2 Stage chief agent

Stage chief agent 是阶段内认知协调者，不是 workflow authority。

职责：

- 读取 stage 输入、上下文、约束；
- 发现需求歧义、风险、能力缺口；
- 建议 member agents、subagents、skills；
- 汇总 member/subagent findings；
- 产出 `StageChiefProposal`；
- 建议 next-stage handoff。

chief agent 可以判断语义风险，但不能直接：

- 改 workflow truth；
- 标记 gate pass；
- 宣告 ship ready；
- 接受 evidence set；
- 强制跳过 clarification；
- 绕过 runtime policy 调用 external skill。

### 4.3 Stage member agent

Stage member agent 是专业角色，例如：

- solution-design；
- architecture-design；
- backend-engineering；
- frontend-engineering；
- db-data-engineering；
- testing-quality-engineering；
- security-engineering；
- performance-engineering；
- observability-engineering；
- release-engineering；
- ui-ux-product-design。

职责：

- 在 bounded scope 内产出 finding packet；
- 对特定 domain 做 review、risk scan、proposal；
- 给出 evidence candidate；
- 不拥有 stage 推进权。

### 4.4 Subagent

Subagent 是 job-scoped delegated worker。

适合：

- 代码搜索；
- bounded implementation；
- 独立 review；
- validation；
- artifact analysis；
- external research；
- token/context 隔离。

subagent 的结果必须 artifact-first、packet-based。它不应直接改变 workflow truth。

### 4.5 Skill

Skill 是 capability source / execution adapter / projection，不是 agent，也不是 workflow authority。

skill 的主要身份：

- 提供专业能力材料；
- 提供执行入口；
- 产出 candidate evidence / design context / execution record；
- 被 runtime 记录为 capability source；
- 被 chief proposal 请求调用；
- 被 runtime 按 source trust、permission、evidence policy 授权。

外部 skill 尤其要受控：

- user-global / external skill 不能默认获得生命周期权威；
- side-effect skill 需要 permission；
- imported skill metadata 只代表“可用能力来源”，不代表“已采纳结论”。

## 5. 开源 agent-team 实现调研结论

### 5.1 AutoGen

AutoGen 的启发：

- group chat manager / speaker selection 适合多 agent 协作；
- handoff message 和 termination condition 是核心；
- manager 可以控制谁发言、何时停止、如何路由。

对 SDD 的可借鉴点：

- 可借鉴 speaker selection/handoff 的结构；
- 不应照搬自由聊天式 multi-agent；
- SDD 需要 contract-first，而不是 conversation-first。

SDD 转译：

```text
AutoGen group chat manager -> SDD runtime reconcile controller
speaker selection -> runtime work order dispatch
handoff message -> StageHandoffPacket
termination -> gate/clarification/repair decision
```

### 5.2 CrewAI

CrewAI 的启发：

- hierarchical process；
- manager agent；
- delegation tools；
- role/task/process 分离。

对 SDD 的可借鉴点：

- chief/member 角色结构有价值；
- manager agent 可以协调语义任务；
- delegation 必须有工具边界。

SDD 不能直接照搬点：

- CrewAI manager agent 更像 LLM authority；
- SDD 中 workflow authority 必须留给 runtime；
- chief agent 只能 proposal，不能最终裁决。

SDD 转译：

```text
CrewAI manager -> Stage chief agent
CrewAI process -> StageCollaborationContract
CrewAI task -> AgentWorkOrder
CrewAI delegation result -> AgentFindingPacket
```

### 5.3 LangGraph

LangGraph 的启发：

- explicit graph state；
- supervisor/swarm；
- handoff tools；
- checkpoint/resume；
- state machine 形式比自由对话更可控。

对 SDD 最重要的借鉴：

- workflow 应该是 stateful graph/controller；
- agent handoff 应显式写 state；
- checkpoint/resume 对长任务重要；
- supervisor 不一定是最终权威，状态机才是。

SDD 转译：

```text
LangGraph graph state -> SDD runtime state
supervisor -> Stage chief + runtime controller 分离
checkpoint -> runtime-store stage decision / handoff refs
handoff tool -> StageHandoffPacket + HandoffReconciliation
```

### 5.4 MetaGPT

MetaGPT 的启发：

- SOP role chain；
- PM -> Architect -> Engineer -> QA；
- artifact-driven handoff；
- roles 与 artifacts 有明确对应关系。

对 SDD 的可借鉴点：

- 前期阶段的重要性高于后期是合理的；
- spec/plan/tasks 应更重视 professional role collaboration；
- artifact handoff 比口头聊天可靠。

SDD 不能直接照搬点：

- 固定 SOP 不适合所有项目；
- SDD lifecycle 是 adaptive 的，不能每次跑完整团队；
- direct/simple 任务应是 no-op/lightweight。

SDD 转译：

```text
MetaGPT SOP -> SDD stage lifecycle profile
role chain -> stage-specific chief/member topology
artifact handoff -> accepted refs + StageHandoffPacket
```

### 5.5 Ruflo

Ruflo 值得重点深挖。它的重要性不只是“又一个 agent 框架”，而是它更接近用户想要的 agent/skill/plugin/runtime 组合形态。

Ruflo 中有价值的方向包括：

1. **agent catalog**
   - 定义大量 agent；
   - 说明 agent 能力应被 registry/catalog 化，而不是散落在 prompt 中。

2. **plugin packs / skill packs**
   - 把能力作为可安装、可组合的包；
   - 与本项目 external skill import / user-global skill import 方向一致。

3. **projection into tools/commands**
   - 能力可以投影为不同 host 的 command/skill/tool；
   - 与本项目 Phase 2 AI tool projection、`.claude/commands/sdd/update.md` 一致。

4. **swarm / team runtime claims**
   - 说明多 agent 协作不仅是 prompt 编排，还涉及 runtime route、state、memory、tooling。

5. **workflow tools**
   - agent 不只是聊天，而是通过工具参与 workflow；
   - 与 SDD 的 `AgentWorkOrder`、`AgentFindingPacket`、`StageChiefProposal` 方向一致。

6. **memory namespaces**
   - 长期协作需要 memory isolation / namespace；
   - SDD 可转译为 run/stage/task/evidence scoped refs，而不是全部塞进 prompt。

7. **routing / intelligence**
   - agent selection 不应全靠人工配置；
   - 但 SDD 的 selection 必须被 runtime policy 限制，防止越权和无限扩张。

8. **outcome learning**
   - 根据执行结果修正 route confidence；
   - 对 SDD 来说可成为后续 optimization，但 Phase 8.29 不宜先做复杂学习系统。

Ruflo 对 SDD 的核心启发：

```text
能力需要 catalog 化；
skill/plugin 需要可导入、可投影、可授权；
agent team 需要 runtime route 和 artifact-first fan-in；
但 SDD 不能把 workflow authority 交给 swarm，而应由 runtime 控制 gate/evidence/state。
```

## 6. 分布式协调模型调研结论

用户提醒：Redis 集群机制、主从模型、共识机制、数据结构集群等值得补充调研，但这些结论不是都适用于 SDD-agent workflow。

正确用法是：

> 借鉴 control-plane / state / ownership / reconciliation 思想，而不是实现 Redis/Raft。

### 6.1 Redis Cluster

Redis Cluster 的关键机制：

- slot ownership；
- gossip；
- `PFAIL` / `FAIL`；
- failover election；
- `configEpoch`；
- `MOVED` / `ASK` 重定向。

对 SDD 的启发：

- stage/task/capability 可以有 owner；
- 状态变化需要 epoch/version，避免 stale proposal 覆盖新事实；
- agent/subagent 可以提出 failure suspicion，但不能直接宣告 workflow fail；
- handoff 可以像 redirection 一样显式告诉 next stage 读取哪个 state/ref。

不适用点：

- SDD 不需要 slot hashing；
- 不需要 gossip network；
- 不需要 Redis failover election。

SDD 转译：

```text
slot owner -> StageOwnership / capability obligation owner
configEpoch -> ownershipEpoch / decision epoch
PFAIL -> subjective blocker finding
FAIL -> runtime-confirmed blocker/gate failure
MOVED/ASK -> StageHandoffPacket / temporary delegation
```

### 6.2 Redis Sentinel

Redis Sentinel 的关键机制：

- monitoring；
- subjective down (`SDOWN`)；
- objective down (`ODOWN`)；
- quorum；
- leader election；
- failover；
- configuration provider。

对 SDD 的启发：

- agent 的 blocker/risk 初始只是 subjective finding；
- runtime 可通过 evidence policy、independent validation、gate failure 或 user confirmation 转成 objective blocker；
- 多 agent 一致性可作为信号，但不是最终真理；
- runtime 可以是 configuration provider，给 next stage 提供当前 accepted refs。

不适用点：

- SDD 不需要自动 leader election；
- 不应该用多 agent 投票替代 gate/evidence；
- LLM quorum 不能等同真实共识。

SDD 转译：

```text
SDOWN -> agent-reported blocker
ODOWN -> runtime-confirmed blocker
quorum -> optional independent finding threshold
sentinel config provider -> runtime handoff/status projection
```

### 6.3 Raft

Raft 的关键机制：

- leader election；
- term；
- log replication；
- commit index；
- state machine safety。

对 SDD 的启发：

- workflow state 需要 append-only decision log；
- 每个 decision 应有 epoch/term-like version；
- 只有 committed decision 能改变 stage state；
- proposal 不是 commit；
- stale proposal 必须被拒绝或重新基于新 refs 生成。

不适用点：

- SDD 不需要强一致分布式复制；
- 不需要真实 Raft election；
- 不应让 agent 竞争 leader。

SDD 转译：

```text
Raft log -> StageRuntimeDecision log
term -> stage epoch / ownership epoch
commit index -> latest committed workflow decision
state machine -> SDD workflow stage state
```

### 6.4 Kubernetes Controller

Kubernetes Controller 是最接近 SDD runtime 的类比。

关键机制：

- desired state；
- actual state；
- reconciliation loop；
- status publication；
- controller owns state transitions。

对 SDD 的启发：

- SDD runtime 应像 controller；
- agent/skill 输出是 observed/candidate inputs；
- runtime reconcile 后写 decision/status；
- 不需要常驻 daemon，command-triggered reconcile 也可以实现。

SDD 转译：

```text
desired state -> stage contract / workflow objective
actual state -> observed artifacts/evidence/proposals
controller reconcile -> runtime adjudication
status -> project-status / doctor / handoff projection
```

### 6.5 分布式模型总判断

最适合 SDD 的不是 Redis Cluster 或 Raft 本体，而是：

```text
Kubernetes-style controller + Raft-style committed decision log + Sentinel-style subjective/objective failure distinction + Redis-style ownership epoch/redirection hints。
```

即：

- runtime 控制状态；
- agent 提 proposal；
- proposal 进入 decision log 前必须被裁决；
- blocker 先 subjective，再 objective；
- handoff 显式携带 refs 和 constraints；
- stale proposal 不能覆盖新 truth。

## 7. 流程推进协调模型

### 7.1 阶段内谁推进

阶段内不应完全由 agent/team 自由推进，也不应完全由代码硬编码业务语义。

推荐边界：

```text
runtime 推进控制流；
chief agent 推进认知流；
runtime 决定哪些 proposal 被采纳、降级、拒绝、升级为 clarification/repair/gate。
```

阶段内流程：

```text
1. runtime 读取 stage state、contract、accepted refs；
2. runtime 根据 lifecycle profile 决定 direct/simple/full；
3. runtime 发出 chief work order 或进入 no-op/lightweight；
4. chief agent 分析 ambiguity/risk/capability/team/skill/handoff；
5. member/subagent/skill 按 work order 产出 finding/evidence；
6. chief 汇总成 StageChiefProposal；
7. runtime 逐项裁决 proposal；
8. runtime 生成 decision：continue / clarify / repair / ready_for_gate / handoff / block。
```

### 7.2 阶段间谁推进

阶段间也不应由 agent 自己 handoff。

推荐边界：

```text
chief agent 可以建议 next-stage handoff；
runtime 生成权威 StageHandoffPacket；
receiving stage runtime 做 HandoffReconciliation。
```

阶段间流程：

```text
1. current stage chief 提 next-stage handoff proposal；
2. runtime 检查 accepted inputs、open items、capability gaps、repair state；
3. runtime 生成 StageHandoffPacket；
4. next stage runtime 读取 handoff；
5. next stage runtime 做 HandoffReconciliation；
6. next stage 接受、拒绝、升级 clarification、打开 repair 或继续。
```

### 7.3 agent-team 的协调器是什么

协调器不是单一 LLM agent，而是双层结构：

```text
Stage chief agent: semantic coordinator
SDD runtime: workflow controller / authority coordinator
```

- Chief 协调 agent/team 的语义理解；
- Runtime 协调 workflow state、authority、evidence、gate；
- 两者通过 proposal/decision/handoff 协议交互。

### 7.4 默认触发方式

用户倾向：

```text
A3. 默认命令触发，长任务可有 monitor/loop；能实现最好，实现不了就 A1。
```

结论：

- Phase 8.29 不应先做 daemon；
- 默认 command-triggered reconcile；
- 长任务可选 monitor/loop；
- 如果 monitor/loop 成本过高，则退回 A1：command-triggered only。

推荐实现形态：

```text
sdd spec / sdd plan / sdd tasks / sdd do / sdd test / sdd ship
  -> load stage state
  -> run stage control loop once or bounded times
  -> write decisions/projections/artifacts
  -> return next action
```

长任务场景：

```text
subagent/background validation starts
  -> runtime writes pending work order
  -> monitor/loop waits for artifact or terminal state
  -> next command/reconcile consumes result
```

## 8. Proposal-driven runtime 会不会卡死

用户担心：

> 代码 runtime 控制状态，agent 提 proposal；有些证据可能是大模型提供的，但 SDD 认为无效，然后循环重做，会不会卡死？

这是成立的风险。如果 runtime 只返回“invalid evidence”，agent 又继续生成类似文本，会形成死循环。

解决原则：

```text
拒绝 proposal 时必须产生可执行的 next action，而不是泛泛重试。
```

每个 rejected proposal 必须包含：

1. reason code；
2. accepted lower authority level if any；
3. required next action；
4. retry budget；
5. fallback route。

示例 reason code：

- `unsupported_evidence_type`
- `missing_required_artifact`
- `stale_based_on_refs`
- `external_source_not_authoritative`
- `needs_command_output`
- `needs_user_clarification`
- `needs_independent_validation`
- `exceeds_scope`
- `conflicts_with_accepted_decision`
- `would_change_workflow_truth`

示例 next action：

- `run_command`
- `produce_artifact`
- `ask_clarification`
- `dispatch_validator`
- `invoke_skill_with_permission`
- `open_repair`
- `downgrade_to_advisory`
- `stop_retrying`

证据阶梯：

```text
free text / reasoning
  -> advisory finding
  -> candidate evidence
  -> design context / external reference
  -> command output / browser snapshot / execution record
  -> accepted evidence set
  -> workflow truth
```

LLM 输出可以被接受为 advisory 或 candidate evidence，但不能直接变成 gate pass 或 ship ready。

## 9. Chief proposal 自动采纳 C2 的风险与修正

用户质疑：

> chief proposal 由 runtime 自动采纳，这个 C2 能做到么，风险能判断好么？

结论：

> 粗粒度“自动采纳 chief proposal”风险过高，不应整体采纳。应做 item-level auto-adjudication。

### 9.1 三类 proposal

1. **Advisory-level**
   - 风险提示；
   - 非阻塞建议；
   - 可自动采纳为 advisory，不改变 workflow truth。

2. **Workflow-affecting**
   - clarification_required；
   - repair_required；
   - capability required；
   - dispatch subagent；
   - invoke skill；
   - create handoff。
   - 需要 runtime 按 policy 裁决。

3. **Authority-affecting**
   - gate pass；
   - ship ready；
   - accepted evidence；
   - close repair；
   - override accepted decision。
   - 永远不能由 chief 自动采纳。

### 9.2 初步采纳矩阵

| Proposal 类型 | low risk | medium risk | high risk |
|---|---|---|---|
| advisory finding | 自动采纳 | 自动采纳 | 自动采纳但标 high-risk advisory |
| blocking clarification | runtime rule 自动确认或降级 | runtime rule + maybe ask | ask/user required |
| capability suggestion | 自动采纳为 suggestion | 可升级为 required | required 需明确 reason |
| required capability | 降级为 suggestion | runtime policy 裁决 | 需要 evidence/rule 支持 |
| agent/member selection | 自动允许 0-1 个 | runtime 限额 | 需 explicit stage policy |
| subagent dispatch | usually no | limited scope | 需 runtime 授权/预算 |
| skill invocation | internal safe 可自动 | source/trust 检查 | external/side-effect 需批准 |
| stage ready | runtime 检查后决定 | runtime 检查后决定 | gate/clarification/repair |
| handoff advisory | 自动进入 advisory refs | runtime 清理/降级 | 需要 next-stage reconciliation |
| gate pass | 不允许 | 不允许 | 不允许 |
| ship ready | 不允许 | 不允许 | 不允许 |

结论：

```text
C2 可以做，但不是 chief proposal whole-sale auto-accept；
只能做 item-level、authority-aware、risk-aware adjudication。
```

## 10. Full stage control loop 与 direct/simple no-op

用户倾向：

```text
全 stage 做，但 direct/simple 是 no-op/lightweight。
```

结论：合理。

原因：

- 如果只有复杂 stage 走 control loop，会出现两套语义；
- 全 stage 有统一 contract，doctor/status/ship 才能一致读取；
- direct/simple 不能被强迫跑 agent-team，否则性能和 UX 会崩。

推荐 profile：

### 10.1 direct / simple

- no chief LLM；
- no member agent；
- no skill invocation；
- runtime 只记录 minimal decision；
- 如果发现 ambiguity/risk 再升级。

### 10.2 normal

- 1 个 chief；
- 可选 0–1 个 member；
- bounded proposal；
- command-triggered reconcile。

### 10.3 high-risk / release-critical

- chief + required professional members；
- independent validation；
- stricter evidence requirement；
- handoff reconciliation 必须显式；
- runtime 不自动接受 workflow-affecting proposal。

## 11. Spec stage clarification gate

用户问：

> spec stage 发现需求歧义或者不清晰，没有澄清么？

结论：必须澄清。

Spec stage 是 Phase 8.29 的最佳 MVP 起点，因为它能验证：

- ambiguity detection；
- clarification gate；
- lifecycle profile selection；
- capability obligation；
- next-stage handoff。

推荐机制：

```text
spec chief 发现 load-bearing ambiguity
  -> 提 ClarificationProposal
  -> runtime 生成 ClarificationGate
  -> 如果 severity=blocking，stage 状态变为 clarification_required
  -> user/project owner 回答
  -> runtime 写 SpecDecisionRecord
  -> spec stage 继续或生成 plan handoff
```

Clarification 不应是聊天临时状态，而应成为 runtime record。

## 12. Artifact-first 与 fan-in 输出治理

本轮调研中并行 agents 曾因输出/上下文过大失败。这不是偶然问题，而是 SDD workflow 必须解决的结构性问题。

风险：

- 多 agent 输出过大；
- raw transcript 淹没主上下文；
- fan-in 时上下文爆炸；
- 大输出导致 CLI/Claude Code 看似卡死；
- parallel research/validation 结果无法可靠汇总。

根本解决方式：

```text
artifact-first, packet-based, curated fan-in, pointer-expanded。
```

规则：

1. subagent/raw output 写 artifact；
2. 主 workflow 只读 compact packet；
3. packet 必须包含 digest、artifactRef、summary、findings、proposedActions；
4. fan-in 时只汇总 decision-changing findings；
5. 需要深挖时按 pointer 读取 artifact；
6. doctor/status/ship 不消费 raw transcript。

这也是 Phase 8.29 的基础约束。

## 13. 推荐合同草案

### 13.1 StageCollaborationContract

```ts
interface StageCollaborationContract {
  contract: 'sdd-stage-collaboration-v1';

  stage: SddStage;
  branch: string;
  runId: string;

  teamNeed: {
    mode: 'single' | 'team-lite' | 'team-required' | 'scout-first' | 'blocked';
    reason: string;
    riskLevel: 'low' | 'medium' | 'high' | 'release-critical';
  };

  capabilityObligations: Array<{
    domain: string;
    required: boolean;
    reason: string;
    sourceRefs: string[];
  }>;

  currentStageTeam: {
    chiefAgent: string;
    collaborators: string[];
    subagents: string[];
    topology: 'single' | 'chief-review' | 'parallel-scouts' | 'specialist-panel';
  };

  nextStageAgentPlan: {
    toStage: SddStage;
    recommendedChiefAgent: string;
    recommendedCollaborators: string[];
    optionalSubagents: Array<{
      agent: string;
      trigger: string;
      reason: string;
    }>;
    authority: 'advisory_until_reconciled';
  };
}
```

### 13.2 AgentWorkOrder

```ts
interface AgentWorkOrder {
  contract: 'sdd-agent-work-order-v1';

  runId: string;
  stage: SddStage;
  workOrderId: string;

  role: 'chief' | 'member' | 'subagent' | 'skill-adapter';
  agentId?: string;
  skillId?: string;

  objective: string;
  scope: {
    files?: string[];
    domains?: string[];
    taskIds?: string[];
    excluded?: string[];
  };

  inputRefs: string[];
  expectedOutput: 'finding_packet' | 'implementation_patch' | 'validation_packet' | 'handoff_proposal';

  constraints: {
    maxTokens?: number;
    maxArtifacts?: number;
    mustNotDecideWorkflowState: true;
    mustWriteArtifact: boolean;
  };

  stopCondition: string;
}
```

### 13.3 AgentFindingPacket

```ts
interface AgentFindingPacket {
  contract: 'sdd-agent-finding-v1';

  workOrderId: string;
  stage: SddStage;
  agentId: string;

  artifactRef: string;

  findings: Array<{
    id: string;
    type: 'ambiguity' | 'risk' | 'blocker' | 'recommendation' | 'evidence_candidate';
    severity: 'blocking' | 'risk' | 'note';
    summary: string;
    reason: string;
    evidenceRefs: string[];
    affectedStages: SddStage[];
  }>;

  proposedActions?: Array<{
    action:
      | 'ask_clarification'
      | 'invoke_skill'
      | 'dispatch_agent'
      | 'open_repair'
      | 'continue_stage'
      | 'handoff_next_stage';
    reason: string;
    payloadRef?: string;
  }>;

  truncated: boolean;
}
```

### 13.4 StageChiefProposal

```ts
interface StageChiefProposal {
  contract: 'sdd-stage-chief-proposal-v1';

  stage: SddStage;
  chiefAgentId: string;

  clarificationProposals: ClarificationProposal[];
  capabilityObligationProposals: CapabilityObligationProposal[];
  teamSelectionProposals: TeamSelectionProposal[];
  skillInvocationProposals: SkillInvocationProposal[];
  repairProposals: RepairProposal[];
  readinessRecommendation: StageReadinessRecommendation;
  nextStageHandoffProposal?: NextStageHandoffProposal;
}
```

### 13.5 StageRuntimeDecision

```ts
interface StageRuntimeDecision {
  decisionId: string;
  stage: SddStage;
  epoch: number;
  decisionType:
    | 'clarification_required'
    | 'dispatch_work_order'
    | 'accept_finding'
    | 'reject_finding'
    | 'open_repair'
    | 'ready_for_gate'
    | 'create_handoff'
    | 'block';

  inputProposalRefs: string[];
  evidenceRefs: string[];
  reason: string;
  committedAt: string;
}
```

### 13.6 StageHandoffPacket

```ts
interface StageHandoffPacket {
  contract: 'sdd-stage-handoff-v1';

  fromStage: SddStage;
  toStage: SddStage;
  runId: string;

  status: 'ready' | 'blocked' | 'clarification_required' | 'repair_required';

  acceptedInputs: {
    specDecisionRefs: string[];
    acceptedEvidenceSetRefs: string[];
    capabilityAdoptionRefs: string[];
  };

  openItems: {
    unresolvedRisks: string[];
    deferredClarifications: string[];
    openRepairs: string[];
    capabilityGaps: string[];
  };

  recommendedNextStage: {
    chiefRole: string;
    memberRoles: string[];
    candidateSkills: string[];
    optionalSubagents: Array<{
      purpose: string;
      trigger: string;
      scopeHint: string;
    }>;
  };

  constraintsForNextStage: {
    mustPreserveDecisions: string[];
    mustValidateEvidence: string[];
    mustNotAssume: string[];
  };

  authority: {
    generatedBy: 'sdd_runtime';
    basedOnChiefProposalRef?: string;
    gateDecisionRef?: string;
  };
}
```

### 13.7 RuntimeProposalRejection

```ts
interface RuntimeProposalRejection {
  proposalId: string;
  rejectedAt: string;

  reasonCode:
    | 'unsupported_evidence_type'
    | 'missing_required_artifact'
    | 'stale_based_on_refs'
    | 'external_source_not_authoritative'
    | 'needs_command_output'
    | 'needs_user_clarification'
    | 'needs_independent_validation'
    | 'exceeds_scope'
    | 'conflicts_with_accepted_decision'
    | 'would_change_workflow_truth';

  explanation: string;

  requiredNextAction: {
    action:
      | 'run_command'
      | 'produce_artifact'
      | 'ask_clarification'
      | 'dispatch_validator'
      | 'invoke_skill_with_permission'
      | 'open_repair'
      | 'downgrade_to_advisory'
      | 'stop_retrying';
    command?: string;
    artifactContract?: string;
    requiredEvidenceTypes?: string[];
    targetStage?: SddStage;
  };

  retryAllowed: boolean;
  retryBudgetRemaining: number;
}
```

## 14. Phase 8.29 推荐 MVP 范围

Phase 8.29 不应直接实现完整多 agent 工作流。推荐 MVP：

```text
Stage Control Loop MVP:
chief proposal -> runtime decision -> clarification/handoff
```

首选从 `spec` stage 开始，因为 spec 能最早验证：

- ambiguity detection；
- clarification gate；
- direct/simple/full profile；
- capability obligation proposal；
- next-stage plan handoff。

### 14.1 MVP 应包含

1. Stage collaboration contract 最小版；
2. Chief proposal packet 最小版；
3. Runtime decision log 最小版；
4. Clarification gate；
5. SpecDecisionRecord；
6. StageHandoffPacket 最小版；
7. Item-level proposal adjudication；
8. Rejection reason + next action + retry budget；
9. Direct/simple no-op profile；
10. Doctor/status 能看见 stage collaboration health。

### 14.2 MVP 不应包含

1. 常驻 daemon；
2. 完整 swarm runtime；
3. 复杂 outcome learning；
4. 多 agent 自由聊天；
5. LLM quorum 替代 gate；
6. skill 自动获得 authority；
7. 所有阶段一次性深度改造；
8. 外部 skill side-effect 自动执行。

### 14.3 实现优先级

推荐顺序：

1. `spec` stage 的 clarification gate；
2. `StageChiefProposal` artifact contract；
3. `StageRuntimeDecision` runtime-store 记录；
4. item-level adjudication matrix；
5. `StageHandoffPacket` to plan；
6. direct/simple no-op profile；
7. status/doctor projection；
8. 后续扩展到 plan/tasks/test/ship。

## 15. 仍需继续分叉评审的问题

当前还不能完全拍板的点：

1. **Chief agent 是否必须每个 stage 都存在**
   - 当前倾向：contract 全 stage 存在，但 direct/simple 可 no-op，不启动 chief LLM。

2. **A3 monitor/loop 的实现粒度**
   - 当前倾向：默认 command-triggered；长任务可选 monitor/loop；如果复杂度高退 A1。

3. **C2 自动采纳范围**
   - 当前倾向：只做 item-level auto-adjudication，不整体采纳 chief proposal。

4. **Skill invocation permission model**
   - internal safe skill 可自动；
   - user-global/external/side-effect skill 需要 source/trust/permission 检查。

5. **Handoff reconciliation 是否从 spec->plan 开始做**
   - 当前倾向：是；spec->plan 最能验证 decision preservation 和 ambiguity closure。

6. **Stage collaboration health 与 capability health 如何合并展示**
   - 当前倾向：不要混成一个 health；stage collaboration health 关注 proposal/decision/handoff，capability health 关注 adoption/source/gate。

## 16. 当前收敛判断

当前最稳的方向不是：

- “每个命令都改成多 agent”；
- “chief agent 自动决定下一阶段”；
- “next_stage_agent_plan 单字段解决专业能力融入”；
- “照搬 AutoGen/CrewAI/LangGraph/MetaGPT/Ruflo”；
- “实现一个 Redis/Raft 式共识系统”。

当前最稳的方向是：

```text
构建 SDD Stage Collaboration Control Plane。

它以 runtime 为 workflow controller，
以 chief/member/subagent/skill 为 proposal/evidence producer，
以 contract/artifact/decision/handoff 为交互协议，
以 accepted evidence/gate/repair 为权威闭环，
以 command-triggered reconcile 为默认执行模型，
以 direct/simple no-op profile 保持轻量路径。
```

Phase 8.29 的一句话目标：

> 让 SDD 从“有 agent/subagent 记录和 capability catalog 的工作流”升级为“runtime 可控、agent-team 可协作、skill 可授权接入、阶段内外 handoff 可裁决”的 Stage Collaboration Runtime MVP。

## 17. 建议的 Phase 8.29 命名

可选命名：

```text
Phase 8.29 — Stage Collaboration Runtime MVP
```

或中文：

```text
Phase 8.29 — 阶段协作运行时 MVP
```

核心交付不是“大而全 agent-team”，而是：

```text
chief proposal -> runtime decision -> clarification/handoff
```

这条链路一旦真实打通，后续 professional agents、external skills、subagents、fan-in validation 才能稳定叠加。

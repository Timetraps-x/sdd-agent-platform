# Agent-Team SDD 平台玩法分析

本文沉淀当前关于 agent-team、skill、SDD runtime、风险决策、生命周期路由、阶段控制循环的分析结论。它不是某个 Phase 的正式命名，而是后续设计和实现 agent-team SDD 平台的玩法底稿。

## 1. 平台定位

这个平台不应该玩成“多 agent 聊天室”，也不应该玩成传统 SDD 文档流水线。更合适的定位是：

```text
风险驱动的 SDD workflow control plane
+ professional capability runtime
+ evidence/gate/repair system
+ host adapter / skill projection layer
```

它要解决的核心问题不是“怎么让多个 agent 对话”，而是：

```text
如何把 LLM 的不确定智能，转成可控、可复盘、可验证、可修复的软件交付过程。
```

因此平台分三层：

```text
1. Runtime 层
   状态机、风险决策、阶段推进、证据、gate、repair、ship。

2. Agent-team 层
   专业判断、歧义发现、方案比较、任务拆分、风险扫描、验证设计。

3. Skill/tool 层
   外部能力接入、特定工具执行、设计/验证/实现辅助。
```

核心原则：

```text
agent 可以聪明，但不能掌权；
runtime 不一定聪明，但必须掌权；
skill 可以强大，但必须被授权和证据化。
```

## 2. 总体运行方式

平台不能固定每次跑完整流程：

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
```

这会太重，真实用户会觉得烦。

也不能每次 direct：

```text
do -> test
```

这会让复杂任务失控。

真正入口应该是：

```text
User Request
  -> LifecycleRiskDecision
  -> requiredStages / skippedStages / blockedStages
  -> 每个 requiredStage 运行 Stage Control Loop
  -> accepted evidence / repair / gate
  -> ship readiness
```

也就是：

```text
风险决策决定“跑多重”；
阶段间模型决定“怎么交接”；
阶段内模型决定“agent-team 怎么协作”；
gate/evidence/repair 决定“什么能成为事实”。
```

## 3. 核心 game loop

SDD agent-team 的核心循环应定义为：

```text
1. Observe
   runtime 读取用户目标、repo 状态、已有 specs、runtime-store、历史 evidence、open repairs。

2. Route
   runtime 做 LifecycleRiskDecision：direct / compact / full / research / blocked。

3. Frame
   当前 stage chief agent 负责阶段内认知：发现歧义、风险、能力缺口、下一阶段需求。

4. Dispatch
   runtime 根据风险和 policy 派发 member agents / subagents / skills。

5. Produce
   agents / skills 输出 finding packet、proposal、candidate evidence、artifact refs。

6. Adjudicate
   runtime item-level 裁决：accept advisory / require evidence / ask clarification / open repair / reject / handoff。

7. Commit
   runtime 写 StageRuntimeDecision、accepted refs、handoff packet、repair records。

8. Advance
   下一个 stage 读取 handoff 并 reconcile，而不是盲信上一阶段文本。

9. Ship
   doctor + gates + accepted evidence + repairs + capability health 决定是否 ready。
```

一句话：

```text
runtime 是 controller；
agent-team 是 proposal/evidence producer；
stage handoff 是协议；
accepted evidence 是事实入口；
repair 是失败闭环。
```

## 4. 五种工作模式

### 4.1 Direct mode

适合：

- 小改动；
- 明确 bug；
- 无架构/数据/安全/发布风险；
- 用户明确要求直接改。

流程：

```text
do -> test
```

agent-team 行为：

```text
不启动 chief；
不启动 member；
不导入 skill；
runtime 只记录 minimal decision + evidence requirement。
```

这是速度路径。

### 4.2 Compact mode

适合：

- 中等改动；
- 已有 spec/plan 足够；
- 需要任务拆解和验证，但不需要完整方案讨论。

流程：

```text
tasks -> verifies -> do -> test -> goal-verify -> ship
```

agent-team 行为：

```text
tasks/verifies/test 可启动 team-lite；
do 阶段按风险启动 subagent；
goal-verify 做轻量语义验收。
```

这是默认主力路径。

### 4.3 Full mode

适合：

- 新功能；
- 架构边界不清；
- 涉及 DB/security/performance/frontend UX/release risk；
- 用户目标有多种实现路径。

流程：

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
```

agent-team 行为：

```text
spec/plan 阶段重 agent-team；
tasks/verifies 做专业能力拓扑；
do/test 根据任务风险调 specialist/subagent/skill；
ship 前做 release risk。
```

这是复杂交付路径。

### 4.4 Research mode

适合：

- 需求还不能实现；
- 需要调研开源方案；
- 需要比对架构路线；
- 不确定是否要改代码。

流程：

```text
spec -> plan -> verifies
```

这里的 `verifies` 不是跑测试，而是定义后续如何验证判断。

agent-team 行为：

```text
scout-first；
多 subagent 调研；
输出 artifact-first research packet；
runtime 不允许进入 do，除非用户或 policy 转换 lifecycle。
```

这是探索路径。

### 4.5 Blocked mode

适合：

- 需求关键歧义未解；
- evidence 不足；
- repo 状态冲突；
- required capability 缺失；
- 安全/发布风险不能自动裁决。

流程：

```text
stop -> clarification / repair / required next action
```

agent-team 行为：

```text
不盲目重试；
runtime 生成明确 blocker：reasonCode + requiredNextAction + retryBudget + fallback。
```

这是防死循环路径。

## 5. 每个阶段应该怎么玩

### 5.1 spec：不要做错问题

spec 阶段最重要，不是写漂亮规格，而是防止后面全错。

Chief agent 负责：

- 重述目标；
- 找 load-bearing ambiguity；
- 找 scope boundary；
- 找 success criteria；
- 判断需不需要专业 agent。

Member agents 负责：

- solution-design 看方案边界；
- ui-ux 看用户路径；
- security 看信任边界；
- backend/frontend/db 根据需求早筛风险。

Runtime 负责：

- 判断歧义是否 blocking；
- 生成 ClarificationGate；
- 记录 SpecDecisionRecord；
- 生成 spec -> plan handoff。

spec 阶段产物不应该只是 `spec.md`，而应该是：

```text
SpecDecisionRecord
ClarificationGate
CapabilityReview
StageRuntimeDecision
StageHandoffPacket(spec -> plan)
```

### 5.2 plan：选对路线

plan 阶段不是让 agent 随便给方案，而是把 spec 决策转成可执行路线。

Chief agent 负责：

- 组织方案比较；
- 找架构边界；
- 判断哪些专业能力必须进入后续阶段。

Member agents 负责：

- architecture-design 看边界；
- backend/frontend/db 看实现路径；
- security/performance/observability 看非功能风险；
- ui-ux 看交互和验收路径。

Runtime 负责：

- 拒绝违反 spec decision 的 plan；
- 把 capability suggestion 裁决成 required/optional/rejected；
- 生成 plan -> tasks handoff。

plan 的核心产物：

```text
CapabilityStrategy
ArchitectureDecisionRefs
RiskTaggedConstraints
StageHandoffPacket(plan -> tasks)
```

### 5.3 tasks：拆成可控 work units

tasks 阶段不是普通 todo list，而是 agent-team 执行拓扑。

Chief agent 负责：

- 拆任务；
- 标依赖；
- 标风险；
- 建议哪些任务需要 specialist/subagent/skill。

Member agents 负责：

- 各专业 agent 给 task boundary；
- release agent 看发布/CI/rollback 影响。

Runtime 负责：

- 判断任务是否越过 plan；
- 生成 WorkUnits；
- 绑定 required evidence；
- 生成 tasks -> verifies handoff。

关键产物：

```text
WorkUnit
TaskRiskProfile
AgentSkillTopology
RequiredCapabilityByTask
```

### 5.4 verifies：先设计验证，再实现

这是很多 agent coding workflow 缺失的一层。

Chief agent 负责：

- 把 acceptance criteria 转成 evidence matrix；
- 定义哪些命令、浏览器、artifact、人工检查有效。

QA agent 负责：

- 找覆盖缺口；
- 判断 test 是否能证明目标满足。

Runtime 负责：

- 拒绝不可执行验证命令；
- 拒绝只有 LLM 文本的 gate evidence；
- 生成 required evidence records。

verifies 的价值是避免：

```text
do 完之后才发现不知道怎么验收。
```

### 5.5 do：受控实现，不是自由发挥

do 阶段 agent-team 不应该扩大问题。

Chief agent 负责：

- 协调实现顺序；
- 判断是否需要 specialist；
- 汇总实现风险。

Main implementer 负责：

- 执行主要 patch。

Member/subagent 负责：

- 做 bounded search/review/refactor/test-prep；
- 不能直接改变 workflow truth。

Skill 负责：

- 作为工具/专业能力执行；
- external skill 必须授权。

Runtime 必须管住：

```text
scope；
files；
taskId；
artifact refs；
candidate evidence；
repair。
```

### 5.6 test：证据化

test 不是“agent 看起来觉得可以”。

Runner 负责：

- 执行命令；
- 生成 command_output；
- 生成 browser_snapshot；
- 生成 artifact validation。

Diagnostic agent 负责：

- 只在失败时做 bounded diagnosis。

Runtime 负责：

- 判断 cache 是否安全；
- 判断 evidence 是否 stale；
- 失败则开 repair；
- 成功也只是 evidence_ready，不是自动 ship。

关键规则：

```text
cache hit 是 evidence reuse，不是 gate shortcut。
```

### 5.7 goal-verify：目标是否真的满足

test 证明“命令过了”，goal-verify 判断“目标达成了吗”。

Chief agent 负责：

- 对照 spec decisions；
- 对照 accepted evidence；
- 找目标缺口。

QA/reviewer 负责：

- 独立判断 evidence sufficiency。

Runtime 负责：

- gate packet 不完整则拒绝 pass；
- LLM 说 pass 但 evidence 不够，则 reject；
- 目标不满足则 open repair。

目标是防止：

```text
测试过了，但用户目标没满足。
```

### 5.8 truthAlignment / truthReconciliation：完成事实与声明真相对齐

sync-back 不再作为 active AI coding stage。goal-verify 后由 runtime 注册 truthAlignment projection；如果目标事实和 spec/plan/tasks/verifies 声明不一致，Orchestrator 路由到 owner stage，由 agent/stage-manager 产出 reconciliation evidence。

Agent/stage-manager 负责：

- 判断 semantic impact；
- 产出 owner stage 下的 reconciliation evidence；
- 标明 preserve/supersede/invalidate 的 accepted evidence refs。

Runtime 负责：

- 计算 refs/hash freshness 和 invalidation frontier；
- 注册 truthAlignment / truthReconciliation projections；
- 阻止 stale/material unresolved truth 进入 ship。

核心是：

```text
accepted reality refs + declared truth refs -> truthAlignment -> ship gate / owner-stage reconciliation
```

而不是一个独立 sync-back stage 自行写回状态。

### 5.9 ship：发布就绪，不是总结

ship 阶段应该非常 runtime-heavy。

Doctor 负责：

- 查 stage/handoff/capability/gate health。

Gate 负责：

- 查 accepted evidence 和 open repairs。

Ship chief 负责：

- 只做 release summary 和 residual risk explanation。

Runtime 负责：

- doctor FAIL => blocked；
- open release-critical repair => blocked；
- gate missing => blocked；
- WARN 才可能让 user accept risk。

ship 不允许 chief 自动 ready。

## 6. Skill 应该怎么玩

Skill 不应该只是“Claude Code skill 投影”。在 SDD 平台里 skill 应该是：

```text
可导入的 capability source
+ 可授权的 execution adapter
+ 可证据化的 artifact producer
```

### 6.1 Material skill

只提供知识/模板/专业材料。

```text
source: built-in / project / user-global / external
authority: advisory
output: design_context / candidate_evidence
```

适合：

- UI/UX 指南；
- security checklist；
- architecture patterns；
- testing heuristics。

### 6.2 Execution skill

会调用工具或产生副作用。

```text
authority: execution_record only
needs permission: yes, especially external/side-effect
output: command_output / execution_record / artifact
```

适合：

- Figma adapter；
- browser validation；
- codegen；
- migration checker；
- performance benchmark。

### 6.3 Gate-support skill

能产生 gate evidence，但仍不能直接 gate pass。

```text
authority: gate_evidence_candidate
runtime/gate: must accept
```

适合：

- artifact validator；
- security scanner；
- test runner；
- release checklist。

关键规则：

```text
skill import 只是登记能力；
skill invocation 才是执行；
skill output 必须走 evidence policy；
skill 永远不拥有 lifecycle authority。
```

## 7. 必须避免的坑

### 7.1 不要做成 agent swarm

如果做成 swarm，问题会变成：

```text
谁说了算？
什么时候停？
输出太大怎么办？
错了怎么修？
怎么证明完成？
```

正确做法：

```text
agent-team 是 controlled workers，不是 autonomous swarm。
```

### 7.2 不要把 runtime 做成弱包装

如果 runtime 只是调用 agent，然后保存结果，那就是 prompt runner。

正确做法：

```text
runtime 必须有自己的 hard authority：
- stage state；
- evidence acceptance；
- gate truth；
- repair lifecycle；
- handoff；
- ship readiness。
```

### 7.3 不要让 professional capability 只停留在 catalog

Phase 8.28 已经有 professional capability adoption，但如果不进入 stage loop，就只是“名义上的专业能力”。

正确做法：

```text
risk tags -> capability obligations -> member/skill dispatch -> finding/evidence -> runtime adjudication。
```

### 7.4 不要让输出淹没主上下文

多 agent 最大现实风险是输出爆炸。

正确做法：

```text
artifact-first；
packet-based；
fan-in curated；
pointer-expanded。
```

主流程永远只消费 compact packet。

## 8. 产品体验应该是什么样

用户不应该手动选一堆 agent。

用户体验应该是：

```text
/sdd "我要做 X"
```

平台返回：

```text
Lifecycle: compact/full/research/blocked
Why:
- detected DB migration risk
- UI behavior affected
- validation evidence required

Next:
- run spec clarification
- approve plan
- execute tasks
```

复杂任务可以显示：

```text
Stage: plan
Team:
- chief: architecture coordinator
- required: db-data-engineering
- required: security-engineering
- optional: performance-engineering

Runtime decision:
- db-data required because migration/data-loss signal
- security required because auth/permission boundary
- performance optional because no hot path evidence yet
```

用户感受到的应该是：

```text
系统知道什么时候快，什么时候慢；
知道什么时候该问我；
知道什么时候不能继续；
知道每个 agent 为什么出现；
知道哪些证据算数。
```

而不是：

```text
一堆 agent 在聊天。
```

## 9. 先跑 spec 能不能推到全工作流

结论：

```text
能，但前提是先跑的不是“spec 文档生成器”，而是“spec 阶段控制循环的纵切实现”。
```

也就是说，spec MVP 必须验证通用 runtime 原语，而不是写一套 spec-only 特例。

### 9.1 能推广的原因

spec 阶段天然覆盖了全工作流最关键的机制：

```text
LifecycleRiskDecision
  -> StageCollaborationProfile
  -> AgentWorkOrder
  -> StageChiefProposal
  -> Runtime item-level adjudication
  -> ClarificationGate / StageDecisionRecord
  -> StageRuntimeDecision
  -> StageHandoffPacket
```

这些对象不是 spec 独有的。它们可以推广到：

```text
plan:
  chief proposal -> runtime adjudication -> capability strategy -> plan handoff

tasks:
  chief proposal -> runtime adjudication -> work units -> tasks handoff

verifies:
  chief proposal -> runtime adjudication -> required evidence -> verifies handoff

do:
  implementation outputs -> runtime adjudication -> candidate evidence -> do handoff

test:
  command/browser/artifact evidence -> runtime adjudication -> test handoff

goal-verify:
  evidence sufficiency proposal -> gate/runtime adjudication -> goal decision

truthAlignment:
  accepted reality + declared truth -> runtime projection -> ship gate / owner-stage reconciliation

ship:
  release summary proposal -> doctor/gate/runtime adjudication -> ship decision
```

所以 spec 纵切如果打通的是这些通用对象，就可以推到全工作流。

### 9.2 不能推广的情况

如果 spec MVP 做成下面这样，就不能推广：

```text
user request -> LLM 写 spec.md -> 人看一下 -> 进入 plan
```

这种只解决了文档生成，没有解决：

- 谁裁决歧义是否 blocking；
- 谁记录用户回答；
- agent proposal 如何被接受/拒绝；
- handoff 如何生成；
- 下一个阶段如何 reconcile；
- evidence/truth 边界如何保持；
- failure/retry/repair 如何闭环。

这类 spec-only 实现会导致后面每个阶段重新设计一套机制，无法推到全工作流。

### 9.3 spec 纵切必须包含的最小能力

spec 作为第一条纵切，必须至少包含：

```text
1. LifecycleRiskDecision 进入 spec 的理由
2. StageCollaborationProfile：no-op / team-lite / team-required / scout-first / blocked
3. SpecChiefWorkOrder
4. SpecChiefProposal
5. Runtime item-level adjudication
6. ClarificationGate
7. SpecDecisionRecord
8. StageRuntimeDecision(spec)
9. StageHandoffPacket(spec -> plan)
10. HandoffReconciliation 的最小读取模型
```

其中最关键的是：

```text
ClarificationGate + StageRuntimeDecision + StageHandoffPacket
```

因为这三者验证了：

```text
agent 发现问题；
runtime 决定是否阻塞；
用户回答被记录；
runtime 生成可传递的阶段事实。
```

### 9.4 spec 纵切后如何扩到全工作流

推荐扩展顺序：

```text
Step 1: spec -> plan
  验证 clarification、decision、handoff。

Step 2: plan -> tasks
  验证 capability strategy、architecture constraints、task topology。

Step 3: tasks -> verifies
  验证 work units、risk tags、required evidence。

Step 4: verifies -> do -> test
  验证 implementation artifacts、command/browser/artifact evidence、repair。

Step 5: test -> goal-verify -> truthAlignment -> ship gate
  验证 accepted evidence、目标验收、truth alignment/reconciliation。

Step 6: ship
  验证 doctor/gate/repair/capability health 的最终发布决策。
```

这不是“先做 spec，以后再想别的”，而是：

```text
先用 spec 跑通通用控制协议；
然后把同一协议扩展到后续阶段。
```

## 10. 推荐收敛路线

我建议路线收敛成三步。

### Step 1：先打通 spec -> plan 的 control loop

这是最关键的 MVP。

实现链路：

```text
LifecycleRiskDecision
  -> spec StageCollaborationProfile
  -> SpecChiefProposal
  -> Runtime item-level adjudication
  -> ClarificationGate / SpecDecisionRecord
  -> StageRuntimeDecision
  -> StageHandoffPacket(spec -> plan)
```

为什么先做这里：

```text
它验证了最核心的权威边界：
agent 发现歧义；
runtime 决定是否阻塞；
user 回答；
runtime 记录 decision；
handoff 给下一阶段。
```

这条打通后，后面所有阶段只是同一模式扩展。

### Step 2：把 tasks/verifies/do/test 接成 evidence loop

第二步不要急着全量 agent-team，而是打通证据闭环：

```text
tasks -> work units
verifies -> required evidence
do -> candidate artifacts
test -> command/browser/artifact evidence
goal-verify -> accepted evidence judgment
```

这一步决定平台是否能真正交付，而不是只会规划。

### Step 3：再把 professional agents / external skills 做成可插拔能力

最后再扩 agent/skill 市场：

```text
capability catalog
  -> imported skill sources
  -> stage trigger
  -> permission policy
  -> evidence type
  -> runtime adjudication
```

这样 Ruflo 那类 agent catalog / plugin pack / skill pack 能吸收进来，但不会污染 SDD authority。

## 11. 当前真正的设计分叉

### 11.1 Runtime 是强 controller 还是弱 orchestrator

推荐：强 controller。

否则 agent-team 会变成不可控 swarm。

强 controller 意味着：

```text
runtime 不一定理解业务最深；
但它必须掌控状态、证据、handoff、repair、ship。
```

### 11.2 Chief agent 是阶段 owner 还是认知 coordinator

推荐：只能是 cognitive coordinator。

它可以说：

```text
我建议阻塞；
我建议问用户；
我建议需要 security agent；
我建议 plan 不成立。
```

但最终写入：

```text
blocked / ready / handoff / gate pass / ship ready
```

必须是 runtime。

### 11.3 Full-stage control loop 是不是太重

推荐：全 stage 都有 contract，但不是全 stage 都跑 agent-team。

也就是：

```text
contract always on；
agent-team conditionally on。
```

这样 direct/simple 不重，复杂任务又可控。

## 12. 一句话结论

这个 agent-team SDD 平台应该这样玩：

```text
用 risk decision 决定生命周期重量，
用 stage control loop 管住每个阶段，
用 chief/member/subagent/skill 产生专业 proposal 和 evidence，
用 runtime adjudication 把不确定的 LLM 输出变成可验证、可回放、可修复的 SDD workflow truth。
```

下一步最小纵切：

```text
spec 阶段：
LifecycleRiskDecision
-> SpecChiefWorkOrder
-> SpecChiefProposal
-> RuntimeAdjudication
-> ClarificationGate / SpecDecisionRecord
-> StageRuntimeDecision
-> StageHandoffPacket(spec -> plan)
```

这条链如果成立，整个平台的 agent-team 玩法就成立；这条链如果不成立，后面加多少 agent/skill 都只是表面热闹。

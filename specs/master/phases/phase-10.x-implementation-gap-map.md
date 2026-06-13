# Phase 10.x Implementation Gap Map — Fixed Lifecycle Order

## 目标

本文件汇总代码实现与 `docs/stage/*.md`、`docs/architecture.md`、`docs/architecture/sdd-agent-platform-architecture.md`、`docs/core-models-and-algorithms.md`、`docs/evidence-coordination-model.md`、`docs/stage-manager-coordination.md` 的新治理方向不一致点，并映射到 Phase 10.1-10.8 的严格实现顺序。

原则：文档是方向，代码向文档落地；以下不一致默认是 implementation backlog，而不是降低文档目标。

## 四路调研到 Phase 10.x 的映射

Phase 10.x 的重排来自四路调研综合，不是新增 phase 编号，也不是把旧 10.x 简单改名。详见 `specs/master/phase10-research-synthesis.md`。

| 调研路线 | 关键结论 | 落到 Phase 10.x |
|---|---|---|
| 现有代码 / Phase 9 机制 | 现有 lifecycle graph、Projection Reader、Runtime Adapter/kernel、CommandObligation、KDP、accepted selection、handoff、StageWave 可复用；主要问题是旧 stage vocabulary 与 projection drift | 10.1、10.6、10.8；同时作为 10.4/10.5 的 compatibility input |
| 信号模型 | 不做动态 stage selection；用 semantic/domain/capability/risk/evidence/validation/collaboration/diagnostic signals 控制 artifact thickness、WorkOrder、agent-team、checkpoint、diagnostics | 10.2，并影响 10.3、10.4、10.7 |
| Stage 内 agent-team 协作 | agent-team 必须绑定 public stage / execute lane / CommandObligation；`/sdd:cmd`、CLI help、generated entries 不能成为 agent command menu | 10.7，并约束 10.1、10.4、10.8 |
| SQLite / runtime projection 落地 | Markdown 是 semantic contract；SQLite 是 mutable runtime truth；task/lane/checkpoint/evidence/decision 必须统一投影，供 status/instructions/doctor/ship 读取 | 10.5，并支撑 10.3、10.4、10.6、10.8 |
| 合成方案 | 固定 public lifecycle：`spec -> plan -> tasks -> execute -> ship`；旧 `verifies/do/test/goal-verify` 迁移为 tasks/execute internal material | 10.1~10.8 全部执行顺序 |

## 严格实现顺序

> Phase 10.x 编号就是实现顺序。不要再把 10.1-10.8 当作旧 runtime-kernel 基础设施主题切片；后续实现、验证、拆 PR、subagent handoff、人工阅读都应按下表顺序推进。

| Phase | 实现步骤 | 主要不一致 | 代码实现方向 |
|---|---|---|---|
| 10.1 | Fixed Lifecycle Surface + Internal Lane Boundary | Host/generated/status/help 仍可能暴露 `verifies/do/test/goal-verify` 为用户主路径 | 引入 public logical stage `spec/plan/tasks/execute/ship`，旧 stage 映射为 internal lane/substage，public next action 只输出五阶段 |
| 10.2 | Staged Signal Projection | 现有 risk/lifecycle profile 容易被理解为动态 stage 选择；domain/capability/collaboration 信号未成一等投影 | 建立 `StageSignalProjection`，覆盖 semantic/domain/capability/risk/evidence/validation/collaboration/diagnostic，信号只影响厚度/队伍/证据/检查点 |
| 10.3 | Typed `tasks.md` Execution Contract | verification-design 仍外置到 `verify.md`/`verifies`；execute 可能回看 spec/plan 补语义 | `tasks.md` 编译为 typed task units：implementation/review/verification/debug/checkpoint/evidence-judgment，并成为 execute 唯一 contract |
| 10.4 | Execute Lanes Runtime | `do/test/goal-verify` 是旧 stage，交叉验证与目标判断分散 | 建立 execute lanes：implementation、review、validation、debug、checkpoint、evidence-judgment；旧命令可暂作 alias，但 authority 绑定 logical execute |
| 10.5 | SQLite Task/Lane Projection | task、validation、checkpoint、evidence 状态散落在 run/test/validation projections | 建立 `TaskUnitProjection`、`TaskDependencyGraphProjection`、`ExecutionLaneProjection`、task state / dependency / checkpoint / evidence 热点表或 projection |
| 10.6 | Five-stage Authority FSM | accepted selection / handoff / graph advance 已实现但仍以旧 stage vocabulary 运行 | 在五阶段下保持 `candidate -> selected_for_evaluation -> accepted_selection -> proposed_handoff -> accepted_handoff -> graph_advance`，execute->ship 基于 accepted lane evidence |
| 10.7 | Stage Agent-team Coordination | StageWave/AgentAssignment/CommandObligation 已存在但 stage/team 口径仍按旧 do/test/verifies | 每个 public stage 有 manager/team；execute 根据 task unit signal 分配 lanes；AgentAssignment.allowedCommands 来自 CommandObligation |
| 10.8 | Governance Drift Closure + Final Smoke | docs、architecture、generated commands、status/instructions/doctor/ai-tools 仍混用旧路径 | 关闭五阶段 drift，更新 final smoke：spec -> plan -> tasks -> execute -> ship |

## 核心提升链路

固定 lifecycle 后，truth promotion 链路不变：

```text
Artifact exists
  -> CandidateEvidence
  -> CandidateSelectedForEvaluation
  -> AcceptedEvidenceSelection
  -> ProposedHandoff
  -> AcceptedHandoff
  -> LifecycleGraph advanced
```

变化在于 graph 节点与 public command vocabulary 收敛为：

```text
spec -> plan -> tasks -> execute -> ship
```

旧 `verifies/do/test/goal-verify` 的能力不直接删除，而是迁移到：

```text
verifies          -> tasks typed verification/checkpoint/evidence contract
do                -> execute implementation/review/debug lanes
test              -> execute validation/checkpoint lanes
goal-verify       -> execute evidence-judgment lane + ship readiness input
```

## Semantic evidence profiles / 真实 LLM-subagent 验证总原则

Phase 10.x 的测试目标不是只证明函数能跑通，也不是只做 mock、fixture、静态扫描或数据库插入断言。每个子阶段至少需要一个可复现的真实 LLM/subagent 局部验证：让 subagent 读取 Projection Reader/Renderer 输出的 authority projection、生成或处理真实 artifact、调用公开 `sdd` CLI command，观察 Runtime Adapter / Runtime kernel / SQLite projection 的真实变化。

这里必须区分两个 profile：

- `RuntimeSemanticEvidenceClaim`：生产运行时可登记、可被 close/gate 评估的 evidence claim，包含 supportRefs、verificationRefs、reviewerRefs、humanApprovalRef、deterministicChecks 等结构化支撑。
- `PhaseValidationReport`：Phase 10.x 验证报告，记录 Projection Reader 输入、subagent 实际命令、artifact/ref/hash、Adapter request、KernelDecisionPoint、SQLite/projection 变化。它可以观察 `RuntimeSemanticEvidenceClaim`，但自身不参与 accepted truth promotion。

不要求每个子阶段都跑完整 `/sdd -> ship` 链路；允许选择最小 branch、最小 stage、最小 task/lane fixture。关键是验证 agent/LLM 在真实 command surface 下是否会按设计触发 register、coordination、close、gate、checkpoint 或 projection，而不是绕过 runtime 或只消费模拟对象。

每个真实验证报告至少记录：

- Projection Reader/Renderer 提供给 subagent 的 authority projection，而不是 Host Entry 自造提示。
- subagent 输入上下文、语义理解和实际选择的命令。
- command effect type、legality 判断来源和对应 CommandObligation / KernelNextActionProjection。
- 产出的 artifact/ref/hash，以及其中的 `RuntimeSemanticEvidenceClaim` refs。
- Runtime Adapter request 或等价结构化输入。
- Runtime kernel decision / KernelDecisionPoint。
- accepted truth promotion 状态变化（如适用）。
- SQLite/projection/status/doctor/instructions 的可观察变化。
- 未跑全链路时明确说明覆盖边界和未验证部分。

## 总体目标模型

```text
Host Entry (/sdd:*)
  -> Projection Reader / Renderer
       read kernel-owned WorkflowAuthorityProjection
       render bounded result for host/status/doctor/instructions
       never construct, cache, infer, or invent truth, next action, or command menu
  -> Runtime Adapter
       parse args
       classify command effect
       read artifact/ref/hash
       build typed request
  -> Runtime kernel
       read lifecycle authority
       validate request against work order / obligations / command legality
       persist candidate evidence / coordination event
       evaluate wave / checkpoint / close / gate
       write KernelDecisionPoint
       promote accepted truth
  -> State (.sdd/runtime.sqlite)
  -> Projection Reader / Renderer
       status
       doctor
       instructions
       generated commands
       next action
       PhaseValidationReport observation surface
```

## 不做的事

- 不把 Phase 10 变成 code graph；code graph 已后移到 Phase 11。
- 不恢复 sync-back happy path。
- 不让 agent/subagent/skill/material pack 拥有 lifecycle/gate authority。
- 不把 latest Markdown、candidate evidence、legacy run artifact 当作 accepted truth。
- 不把旧 `verifies/do/test/goal-verify` 继续保留为用户主 lifecycle stage。
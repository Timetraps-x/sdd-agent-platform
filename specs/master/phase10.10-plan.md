# Phase 10.10 Plan — /sdd:plan 启动链路与 plan-stage output close

## plan-stage 目标

plan-stage 的目标是把 runtime accepted `spec.md V2` 转成一份可被 `tasks` 正确消费的 `plan.md V2` 技术方案合约。

```text
plan.md V2 要刚好足够下游正确工作：
  -> 足够具体，让 tasks 能拆 work units、依赖和边界
  -> 足够有技术判断，让 execute 不需要猜架构/API/数据/UI/验证策略
  -> 足够可审查，让 reviewer 能判断 scope leakage / task leakage / implementation leakage
  -> 足够克制，不提前替 tasks 生成任务拓扑，不替 execute 写代码或跑验证
```

因此，plan-manager / agent-team / 外部资料引用的目标不是生成更多 evidence，而是提升最终 `plan.md` 的下游可消费性。

## 定位

Phase 10.10 沉淀 `/sdd:plan -> plan-manager -> plan.md V2 -> runtime accepted -> tasks` 的最小逻辑闭环。

它不是完整 execute runtime，也不是 evidence-contract-centered plan runtime。Phase 10.10 的中心是 final `plan.md V2` 输出质量；Runtime 只负责入口 authority、accepted spec handoff、close gate 与 accepted plan ref/hash。

## 10.10 逻辑闭环主干

```text
/sdd:plan
  -> projection-backed PlanStageWorkOrderHandoff
  -> plan-manager
  -> accepted spec ref/hash intake
  -> host-side gap-based plan subagent dispatch
  -> internal PlanAgentResult intake
  -> semantic rewrite final plan.md V2
  -> section close rubric
  -> plan-review-agent quality check
  -> runtime close final plan.md ref/hash + boundary facts
  -> accepted plan.md handoff to tasks
```

闭环不变量：

```text
accepted spec ref/hash 是 plan-stage 唯一上游 truth。
PlanAgentResult 是 plan-manager 内部消息契约，不是 runtime evidence artifact。
subagent 输出不登记为 primary gate evidence。
plan-manager / plan-review-agent 不能声明 accepted truth。
latest plan.md 不是 accepted truth。
runtime close 后的 accepted plan ref/hash 才是 plan -> tasks handoff truth。
tasks 只消费 accepted spec + accepted plan ref/hash，不消费 PlanAgentResult、payload、warnings 或 stage 内部 trace。
```

## `/sdd:plan` 启动链路

```text
用户输入 /sdd:plan
  ↓
Host 读取 /sdd:plan 命令文件
  ↓
命令文件里的一段指令交给 LLM 执行
  ↓
LLM 先调用 projection/read 命令
  ↓
Runtime Adapter 封装请求
  ↓
Runtime Kernel 查 SQLite / project config / branch context
  ↓
确认当前 legal stage 是 plan，且 spec -> plan handoff 存在
  ↓
返回 StageWorkOrderProjection(plan) + acceptedSpecRef
  ↓
LLM 将 handoff 交给 plan-manager
```

## 代码细节映射

```text
/sdd:plan command file
  -> packages/core/src/ai-tools.ts
  -> generated .claude/commands/sdd/plan.md

LLM 调用 projection/read 命令
  -> sdd instructions plan --json
  -> packages/cli/src/commands/instructions.ts
  -> handleInstructionsCommand()
  -> runtimeInstructionPayload()

读取 runtime authority projection
  -> packages/core/src/workflow-authority-projection.ts
  -> readWorkflowAuthorityProjection()

读取 accepted spec handoff
  -> packages/core/src/storage/runtime-store.ts
  -> readWorkflowHandoffProjection(projectRoot, scope, 'spec', 'plan')

Runtime Adapter 封装 close 请求
  -> packages/cli/src/commands/stage-close.ts
  -> handleStageCloseCommand()
  -> buildPlanOutputCloseRequest()
  -> buildRuntimeAdapterRequest()

Runtime Kernel 执行 close
  -> packages/core/src/runtime-boundary.ts
  -> applyRuntimeKernelRequest()
  -> closeStageThroughKernel()
  -> reconcileStageClose()
  -> reconcilePlanCollaborationClosure()

Plan work order 来源
  -> packages/core/src/lifecycle-graph/kernel.ts
  -> buildStageWorkOrderProjections()
  -> buildPlanStageWorkOrder()
  -> packages/core/src/stage-collaboration.ts

Plan accepted truth 写入
  -> validateAcceptedPlanArtifact()
  -> recordPlanCollaborationAdjudicationProjection()
  -> recordWorkflowHandoffProjection(plan -> tasks)
```

## SQLite 存储映射

```text
物理存储
  -> .sdd/runtime.sqlite
  -> packages/core/src/storage/runtime-store.ts

plan-stage 必须查询/写入的核心表
  -> projections
  -> stage_artifacts / artifact_payloads 仅用于 optional side logs
  -> stage_collaboration_contracts 仅用于 optional coordination records

projections 中的 runtime truth
  -> phase8_lifecycle_risk_decision
  -> phase9_lifecycle_graph_instance
  -> phase9_lifecycle_route_projection
  -> phase9_stage_work_order_projection(plan)
  -> phase8_workflow_handoff(spec -> plan)
  -> phase9_2_plan_collaboration_adjudication
  -> phase8_stage_run(plan)
  -> phase8_workflow_handoff(plan -> tasks)

查询路径
  -> readRuntimeProjectionEnvelope()
  -> readLifecycleGraphAuthority()
  -> readWorkflowHandoffProjection(spec, plan)
  -> readWorkflowAuthorityProjection()

写入路径
  -> recordLifecycleRiskDecisionProjection()
  -> recordStageRunProjection()
  -> recordPlanCollaborationAdjudicationProjection()
  -> recordWorkflowHandoffProjection(plan -> tasks)

边界
  -> SQLite 保存 runtime authority / accepted refs / handoff truth
  -> specs/<branch>/plan.md 是 canonical document，但不是 accepted truth，直到 runtime close 成功
  -> .sdd/runs/<branch>/plan/* 是 optional side logs，不能代替 accepted plan ref/hash
```

## 必须代码化的模型 / 数据结构 / 算法

这部分不是文档约定，必须由代码模型、类型、SQLite projection 和算法函数承载。

### 模型

```text
PlanEntryBootstrap
  -> 表达 /sdd:plan 启动请求、branch/partition、host entry、projection read intent

PlanStageWorkOrderHandoff
  -> 表达 StageWorkOrderProjection(plan) + acceptedSpecRef 交给 plan-manager 的接力包

PlanOutputCloseRequest
  -> Host/CLI 提交 final plan ref 与 close boundary raw facts

PlanRuntimeCloseBoundaryFacts
  -> Runtime close 接受 final plan.md V2 的边界事实

PlanAgentResult
  -> plan-manager 内部 subagent 输出，不进入 runtime accepted truth
```

### 数据结构

```text
RuntimeAdapterRequest.outputCloseRequest
LifecycleGraphAuthority
StageWorkOrderProjection(plan)
WorkflowHandoff(spec -> plan)
WorkflowHandoff(plan -> tasks)
PlanCollaborationClosureInput
PlanCollaborationAdjudicationResult
PlanRuntimeCloseBoundaryFacts
PlanArtifactValidationResult
```

这些结构必须能从 SQLite `projections` 读写，不应只存在于 generated command 文案里。

### 算法

```text
resolvePlanEntryContext()
  -> 解析 project root / branch / partition / host entry

readPlanEntryProjection()
  -> 读取 instructions + workflow authority projection + accepted spec handoff

selectPlanWorkOrderForManager()
  -> 从 authority 中取出 StageWorkOrderProjection(plan)，并附上 acceptedSpecRef

buildOutputCenteredPlanClosureRequest()
  -> 读取 final specs/<branch>/plan.md
  -> 计算 hashDocumentContent(content)
  -> 构造 PlanRuntimeCloseBoundaryFacts
  -> 构造 StageClosureRequest，不引用 plan side logs

validateAcceptedPlanArtifact()
  -> 校验 current legal stage / accepted spec handoff / final plan ref/hash / V2 shape / boundary facts

renderPlanEntryBootstrapResult()
  -> 返回给 LLM：当前 authority、acceptedSpecRef、plan work order、下一步交给 plan-manager
```

### 验收边界

```text
没有 accepted spec -> plan handoff，不能 close plan。
没有 StageWorkOrderProjection(plan)，不能启动 plan-manager。
LLM / Host Entry 不能手工拼接 PlanStageWorkOrder。
plan-manager 不能把 plan side logs 当 close truth。
Runtime close 不扫描 .sdd/runs/<branch>/plan/* 作为默认证据。
```

## plan.md V2 输出边界

`plan.md V2` 是技术方案合约，应包含：

```text
## Architecture / Approach
## Affected Areas
## Data / API / Contract Changes
## UI / UX Impact
## Risk & Trade-offs
## Verification Strategy
## Constraints for Tasks
## Open Technical Questions
```

边界：

```text
允许：架构选择、变更面、接口/数据约束、UI/UX 影响、风险权衡、验证策略、给 tasks 的约束。
禁止：任务拓扑、逐项 TODO、代码 diff、验证执行结果、runtime gate metadata、subagent trace。
```

## PlanRuntimeCloseBoundaryFacts

```ts
export interface PlanRuntimeCloseBoundaryFacts {
  contract: 'sdd-plan-runtime-close-boundary-facts-v1';
  scope: RuntimeScope;
  acceptedSpecRef: RuntimeRef;
  finalPlanRef: RuntimeRef;
  finalPlanHash: string;
  templateContract: 'sdd-plan-doc-v2';
  blockingBeforeTasksCount: 0;
  sectionCloseDeclaration: 'present';
  reviewSignal: 'present';
  runtimeTruthOwner: 'Runtime Kernel';
}
```

Runtime close 只接受：

```text
acceptedSpecRef 来自 runtime handoff，而不是 plan-manager 自报。
finalPlanRef 必须是 specs/<partition>/plan.md。
finalPlanHash 必须等于 finalPlanRef.hash 和当前文件 hash。
templateContract 必须是 sdd-plan-doc-v2。
blockingBeforeTasksCount 必须为 0。
sectionCloseDeclaration / reviewSignal 必须 present。
runtimeTruthOwner 必须 Runtime Kernel。
```

## 内部调研结论

```text
Phase 10.9 已证明 output-centered stage close 能消除 side evidence 退化。
当前 stage-collaboration 框架可复用 close/adjudication/handoff，但 plan close 仍需要从 review artifact prerequisite 收敛到 final plan facts。
agent-design-principles-research.md 要求 agent 有 inputs/tools/outputs/stopConditions/handoff；plan-stage 不能只是角色 prompt。
agent-team-sdd-platform-playbook.md 将 plan 定位为 controlled strategy，不是 task backlog。
Phase 10 consolidation 已将后续方向收敛到 tasks -> execute；plan-stage 必须输出给 tasks，而不是兼容旧 verifies 链。
```

## 外部调研结论

```text
Spec Kit / OpenSpec 类流程通常把 plan/design 作为方案与约束层，tasks 才是执行拆分层。
GSD/BMAD 类 agent workflow 证明 plan 需要独立 review，但 review 结果不应成为 accepted truth。
多 agent 适合架构、数据/API、UI、安全/性能、测试性等专业判断分歧；简单 plan 不应默认拉满 agent-team。
外部方案常见反模式是 plan 膨胀成 implementation checklist，导致 tasks 无法承担真实拆解职责。
```

## plan-manager 最小现实版

### agent 原则

```text
agent 不是普通角色。
每个 agent 必须有：whenToUse / inputs / allowedTools / outputs / forbiddenActions / stopConditions / handoff。
subagent 不能 AskUserQuestion，不能写最终 plan.md，不能推进 stage。
```

### plan-manager

```yaml
kind: main-agent
whenToUse: 收到 PlanStageWorkOrderHandoff 后启动
inputs:
  - StageWorkOrderProjection(plan) / PlanStageWorkOrderHandoff
  - runtime accepted spec ref/hash
  - current specs/<branch>/plan.md when present
  - project architecture/code context
allowedTools:
  - read accepted spec/project context
  - write final specs/<branch>/plan.md
  - AskUserQuestion
outputs:
  - plan.md V2 skeleton / final plan.md
  - subagent assignments
  - merged technical questions
forbiddenActions:
  - bypass accepted spec handoff
  - ask subagent to write final plan.md
  - create tasks.md / task graph
  - implement code or run validation
stopConditions:
  - final plan.md V2 ready
  - blocking before tasks requires user answer
handoff: Runtime close / plan-review path
```

### architecture-planner

```yaml
kind: subagent
whenToUse: Architecture / Approach、Affected Areas 或 Risk & Trade-offs 不完整
inputs:
  - accepted spec ref/hash content
  - current plan.md draft
  - project architecture/code refs selected by plan-manager
allowedTools:
  - read-only context lookup
outputs:
  - sectionPatch: Architecture / Approach / Affected Areas / Risk & Trade-offs
  - tradeoffFindings
  - clarificationCandidates
forbiddenActions:
  - AskUserQuestion
  - write final plan.md
  - create task breakdown
stopConditions:
  - bounded approach patch produced
  - blocking technical choice found
handoff: return to plan-manager
```

### data-contract-planner

```yaml
kind: conditional-subagent
whenToUse: spec signals API/schema/database/migration/DTO/entity/contract changes
inputs:
  - accepted spec
  - current plan.md draft
  - selected data/API/code refs
allowedTools:
  - read-only context lookup
outputs:
  - sectionPatch: Data / API / Contract Changes
  - compatibilityWarnings
  - migrationRiskNotes
forbiddenActions:
  - write migration
  - change code
  - decide release gate
stopConditions:
  - contract plan patch produced
  - unknown schema/business rule blocks planning
handoff: return to plan-manager
```

### frontend-ui-planner

```yaml
kind: conditional-subagent
whenToUse: spec signals UI, interaction, design system, Figma, accessibility, or frontend state impact
inputs:
  - accepted spec
  - current plan.md draft
  - selected UI/code/design refs
allowedTools:
  - read-only context lookup
outputs:
  - sectionPatch: UI / UX Impact
  - frontendBoundaryWarnings
  - designClarificationCandidates
forbiddenActions:
  - write UI code
  - generate implementation tasks
  - bypass design permissions
stopConditions:
  - UI impact patch produced
  - missing product/design decision found
handoff: return to plan-manager
```

### testability-planner

```yaml
kind: conditional-subagent
whenToUse: verification strategy is complex, cross-module, UI-visible, or external integration dependent
inputs:
  - accepted spec
  - current plan.md draft
  - available project validation commands/patterns
allowedTools:
  - read-only context lookup
outputs:
  - sectionPatch: Verification Strategy / Constraints for Tasks
  - minimalValidationSignals
  - validationRiskWarnings
forbiddenActions:
  - run tests
  - create validation evidence
  - mark acceptance complete
stopConditions:
  - verification strategy patch produced
  - no practical validation signal exists
handoff: return to plan-manager
```

### plan-review-agent

```yaml
kind: subagent
whenToUse: plan-manager 合成 plan.md V2 后最终审查
inputs:
  - final plan.md draft
  - accepted spec ref/hash content
  - plan.md V2 section rubric
allowedTools:
  - read-only
outputs:
  - verdict: approve | revise
  - blockingFindings
  - sectionLevelFixes
forbiddenActions:
  - AskUserQuestion
  - write final plan.md
  - declare runtime accepted
stopConditions:
  - review verdict produced
handoff: return to plan-manager
```

## 最小 agent-team

默认最小队伍：

```text
plan-manager
architecture-planner
plan-review-agent
```

条件升级：

```text
data-contract-planner       -> API / DB / schema / migration / contract signals
frontend-ui-planner         -> UI / UX / design / frontend signals
security-performance-planner -> security / auth / perf / concurrency signals
testability-planner         -> validation strategy signals
```

## 10.10 最小补齐项

### 1. output-centered plan close

```text
sdd plan close --branch <branch> --json
  -> buildPlanOutputCloseRequest()
  -> RuntimeAdapterRequest.outputCloseRequest
  -> reconcilePlanCollaborationClosure(..., outputCloseRequest)
  -> buildOutputCenteredPlanClosureRequest()
  -> validateAcceptedPlanArtifact()
```

### 2. plan side logs 降级

```text
collectPlanStageEvidenceRefs()
  -> 没有显式 artifactRefs 时返回 []
  -> 不默认扫描 .sdd/runs/<branch>/plan/*
```

### 3. plan document V2 结构校验

```text
validatePlanDocumentV2(content)
  -> must include sdd-plan-doc-v2
  -> must include required sections
  -> must reject task list / code diff / runtime metadata / subagent trace leakage
```

### 4. instructions / AI projection

```text
/sdd:plan
  -> read accepted spec ref/hash
  -> handoff to plan-manager
  -> final plan.md V2 only runtime primary plan artifact
  -> run sdd plan close --branch <branch> --json after final plan.md is ready
```

## 验证目标

```powershell
node --test --import tsx "packages/core/src/stage-collaboration.test.ts" --test-name-pattern "plan"
node --test --import tsx "packages/cli/src/commands/cli-regression.test.ts" --test-name-pattern "plan"
node --test --import tsx "packages/core/src/instructions.test.ts" "packages/core/src/ai-tools.test.ts"
npm run build
```

真实 smoke：

```text
/sdd:plan --branch <branch>
sdd plan close --branch <branch> --json
sdd status --branch <branch> --json
```

期望：

```text
plan close 成功。
acceptedRef.ref == specs/<branch>/plan.md。
registeredArtifactRefs == [] when no explicit side logs。
registeredCollaborationContracts == [] when no explicit contracts。
next legal stage == tasks。
tasks instructions consume accepted spec/plan refs only。
```

# Phase 10.11 Plan — /sdd:tasks 启动链路与 tasks-stage output close

## tasks-stage 目标

tasks-stage 的目标是把 runtime accepted `spec.md V2` + `plan.md V2` 转成一份高质量、可读、可被 `/sdd:execute` 逐个任务消费的 `tasks.md V2` 执行编排文档。它不是把上游文档改造成大合约，也不是把任务拆成机器字段表。

```text
tasks.md V2 要刚好足够下游正确工作：
  -> 足够清楚，让 execute 知道每个任务为什么存在、做什么、不能做什么
  -> 足够有序，让 execute 知道先做哪个实现单元、后做哪个验证单元
  -> 足够保真，让 spec 的需求边界和 plan 的设计判断在任务拆分后不丢失
  -> 足够可交接，让 implementation task 完成后能明确交给 validation task
  -> 足够克制，不提前替 execute 写代码，不替 validation task 跑测试，不变成长期项目管理 backlog
```

因此，tasks-manager / agent-team / 外部资料引用的目标不是生成更多 evidence 或更重的 contract，而是提升最终 `tasks.md` 对人和 AI execute 的执行指导质量。

## 定位

Phase 10.11 沉淀 `/sdd:tasks -> tasks-manager -> tasks.md V2 -> runtime accepted -> execute` 的最小逻辑闭环。

它不是完整 execute runtime，也不是 legacy `tasks -> verifies -> do` 链路延续。Phase 10.11 的中心是 final `tasks.md V2` 输出质量；Runtime 只负责入口 authority、accepted spec/plan handoff、close gate、最小 task routing/read model 与 accepted tasks ref/hash。

## 10.11 逻辑闭环主干

```text
/sdd:tasks
  -> projection-backed TasksStageWorkOrderHandoff
  -> tasks-manager
  -> accepted spec + plan ref/hash intake
  -> host-side gap-based tasks subagent dispatch
  -> tasks-manager skeleton-first 生成可读执行计划
  -> codebase impact / slicing / sequencing / validation planning side input
  -> tasks-manager rewrite final tasks.md V2
  -> task-review-agent quality check
  -> runtime close final tasks.md ref/hash + boundary facts
  -> accepted tasks.md handoff to execute
```

闭环不变量：

```text
accepted spec + accepted plan ref/hash 是 tasks-stage 唯一上游 truth。
TasksAgentResult 是 tasks-manager 内部消息契约，不是 runtime evidence artifact。
subagent 输出不登记为 primary gate evidence。
tasks-manager / tasks-review-agent 不能声明 accepted truth。
latest tasks.md 不是 accepted truth。
runtime close 后的 accepted tasks ref/hash 才是 tasks -> execute handoff truth。
execute 只消费 accepted tasks ref/hash + 最小 task routing/read model，不消费 TasksAgentResult、payload、warnings 或 stage 内部 trace。
```

## `/sdd:tasks` 启动链路

```text
用户输入 /sdd:tasks
  ↓
Host 读取 /sdd:tasks 命令文件
  ↓
命令文件里的一段指令交给 LLM 执行
  ↓
LLM 先调用 projection/read 命令
  ↓
Runtime Adapter 封装请求
  ↓
Runtime Kernel 查 SQLite / project config / branch context
  ↓
确认当前 legal stage 是 tasks，且 spec/plan accepted handoff 存在
  ↓
返回 StageWorkOrderProjection(tasks) + acceptedSpecRef + acceptedPlanRef
  ↓
LLM 将 handoff 交给 tasks-manager
```

## 代码细节映射

```text
/sdd:tasks command file
  -> packages/core/src/ai-tools.ts
  -> generated .claude/commands/sdd/tasks.md

LLM 调用 projection/read 命令
  -> sdd instructions tasks --json
  -> packages/cli/src/commands/instructions.ts
  -> handleInstructionsCommand()
  -> runtimeInstructionPayload()

读取 runtime authority projection
  -> packages/core/src/workflow-authority-projection.ts
  -> readWorkflowAuthorityProjection()

读取 accepted handoff
  -> packages/core/src/storage/runtime-store.ts
  -> readWorkflowHandoffProjection(projectRoot, scope, 'spec', 'plan')
  -> readWorkflowHandoffProjection(projectRoot, scope, 'plan', 'tasks')

Runtime Adapter 封装 close 请求
  -> packages/cli/src/commands/stage-close.ts
  -> handleStageCloseCommand()
  -> buildTasksOutputCloseRequest()
  -> buildRuntimeAdapterRequest()

Runtime Kernel 执行 close
  -> packages/core/src/runtime-boundary.ts
  -> applyRuntimeKernelRequest()
  -> closeStageThroughKernel()
  -> reconcileStageClose()
  -> reconcileTasksCollaborationClosure()

Tasks work order 来源
  -> packages/core/src/lifecycle-graph/kernel.ts
  -> buildStageWorkOrderProjections()
  -> buildTasksStageWorkOrder()
  -> packages/core/src/stage-collaboration.ts

Tasks accepted truth 写入
  -> validateAcceptedTasksArtifact()
  -> recordTasksCollaborationAdjudicationProjection()
  -> recordWorkflowHandoffProjection(tasks -> execute)
  -> task parser / orchestration read model consumes accepted tasks ref/hash
```

## SQLite 存储映射

```text
物理存储
  -> .sdd/runtime.sqlite
  -> packages/core/src/storage/runtime-store.ts

tasks-stage 必须查询/写入的核心表
  -> projections
  -> stage_artifacts / artifact_payloads 仅用于 optional side logs
  -> stage_collaboration_contracts 仅用于 optional coordination records

projections 中的 runtime truth
  -> phase8_lifecycle_risk_decision
  -> phase9_lifecycle_graph_instance
  -> phase9_lifecycle_route_projection
  -> phase9_stage_work_order_projection(tasks)
  -> phase8_workflow_handoff(spec -> plan)
  -> phase8_workflow_handoff(plan -> tasks)
  -> phase9_3_tasks_collaboration_adjudication
  -> phase8_stage_run(tasks)
  -> phase8_workflow_handoff(tasks -> execute)
  -> phase9_26_task_orchestration
  -> phase9_26_validation_unit

查询路径
  -> readRuntimeProjectionEnvelope()
  -> readLifecycleGraphAuthority()
  -> readWorkflowHandoffProjection(plan, tasks)
  -> readWorkflowAuthorityProjection()

写入路径
  -> recordLifecycleRiskDecisionProjection()
  -> recordStageRunProjection()
  -> recordTasksCollaborationAdjudicationProjection()
  -> recordWorkflowHandoffProjection(tasks -> execute)
  -> recordTaskOrchestrationProjection() / existing parser projection path

边界
  -> SQLite 保存 runtime authority / accepted refs / handoff truth
  -> specs/<branch>/tasks.md 是 canonical document，但不是 accepted truth，直到 runtime close 成功
  -> .sdd/runs/<branch>/tasks/* 是 optional side logs，不能代替 accepted tasks ref/hash
  -> task orchestration projection 是 runtime read model，不是 tasks-manager 自行宣布的 truth
```

## 必须代码化的模型 / 数据结构 / 算法

这部分不是文档约定，必须由代码模型、类型、SQLite projection 和算法函数承载。

### 模型

```text
TasksEntryBootstrap
  -> 表达 /sdd:tasks 启动请求、branch/partition、host entry、projection read intent

TasksStageWorkOrderHandoff
  -> 表达 StageWorkOrderProjection(tasks) + acceptedSpecRef + acceptedPlanRef 交给 tasks-manager 的接力包

TasksOutputCloseRequest
  -> Host/CLI 提交 final tasks ref 与 close boundary raw facts

TasksRuntimeCloseBoundaryFacts
  -> Runtime close 接受 final tasks.md V2 的边界事实

TasksAgentResult
  -> tasks-manager 内部 subagent 输出，不进入 runtime accepted truth
```

### 数据结构

```text
RuntimeAdapterRequest.outputCloseRequest
LifecycleGraphAuthority
StageWorkOrderProjection(tasks)
WorkflowHandoff(plan -> tasks)
WorkflowHandoff(tasks -> execute)
TasksCollaborationClosureInput
TasksCollaborationAdjudicationResult
TasksRuntimeCloseBoundaryFacts
TasksArtifactValidationResult
TaskOrchestrationProjection
ValidationUnitProjection
```

这些结构必须能从 SQLite `projections` 读写，不应只存在于 generated command 文案里。

### 算法

```text
resolveTasksEntryContext()
  -> 解析 project root / branch / partition / host entry

readTasksEntryProjection()
  -> 读取 instructions + workflow authority projection + accepted spec/plan handoff

selectTasksWorkOrderForManager()
  -> 从 authority 中取出 StageWorkOrderProjection(tasks)，并附上 acceptedSpecRef / acceptedPlanRef

buildOutputCenteredTasksClosureRequest()
  -> 读取 final specs/<branch>/tasks.md
  -> 计算 hashDocumentContent(content)
  -> 构造 TasksRuntimeCloseBoundaryFacts
  -> 构造 StageClosureRequest，不引用 tasks side logs

validateAcceptedTasksArtifact()
  -> 校验 current legal stage / accepted plan handoff / final tasks ref/hash / V2 shape / task graph / boundary facts

materializeTaskOrchestrationFromAcceptedTasks()
  -> 只从 accepted tasks ref/hash 解析 task units、dependencies、validation signals

renderTasksEntryBootstrapResult()
  -> 返回给 LLM：当前 authority、accepted refs、tasks work order、下一步交给 tasks-manager
```

### 验收边界

```text
没有 accepted plan -> tasks handoff，不能 close tasks。
没有 StageWorkOrderProjection(tasks)，不能启动 tasks-manager。
LLM / Host Entry 不能手工拼接 TasksStageWorkOrder。
tasks-manager 不能把 tasks side logs 当 close truth。
Runtime close 不扫描 .sdd/runs/<branch>/tasks/* 作为默认证据。
execute 不能消费 latest tasks.md 或 task-agent trace，只能消费 accepted tasks ref/hash + runtime projection。
```

## tasks.md V2 输出边界

`tasks.md V2` 是人可读的执行编排文档，应包含：

```text
## 1. 拆分依据
## 2. 执行顺序总览
## 3. 实现任务
## 4. 验证任务
## 5. 任务依赖与交接
## 6. 覆盖检查
## 7. 执行前遗留问题
```

每个 implementation task 应优先写清：

```text
- 类型：implementation / <unitType>
- 执行顺序：Wave N
- 依赖：Tn / 无
- 执行提示：可能需要 runtime / cli / backend / frontend 等能力；仅作为 execute routing hint
- 为什么做这个任务
- 来自 spec.md 的关键边界
- 来自 plan.md 的设计要点
- 实现范围
- 不要做什么
- 完成判据：code review + basic code sanity，不执行完整测试验证
- 交给后续：交给哪个 validation task，解锁哪些后续任务
```

每个 validation task 应优先写清：

```text
- 类型：validation
- 执行顺序：Wave N
- 依赖：对应 implementation tasks
- 验证哪些实现任务
- 验证目标：覆盖哪些 AC、哪些 plan 设计/风险
- 验证方式：targeted tests / smoke / regression / inspection
- 通过标准
- 失败回流：失败后回到哪个 implementation task 或 debug lane
```

允许的最小结构化锚点：

```text
task id、taskClass、unitType、dependencies、execution wave、source refs、plan refs、affected areas、validation handoff、routing hints。
```

边界：

```text
允许：可读任务说明、任务类型、执行顺序、依赖、实现范围、routing hints、实现到验证的交接、覆盖检查。
禁止：代码 diff、验证执行结果、长期 backlog 状态、runtime gate metadata、subagent trace、把 tasks.md 写成 obligation/projection 大合约。
```

## Runtime 最小 close 边界

Runtime close 可以读取少量结构化锚点做兜底，但不应反向逼迫 `tasks.md` 变成大合约。最小 close 边界：

```text
acceptedPlanRef 来自 runtime handoff，而不是 tasks-manager 自报。
acceptedSpecRef 必须能从 upstream chain 追溯。
finalTasksRef 必须是 specs/<partition>/tasks.md。
finalTasksHash 必须等于 finalTasksRef.hash 和当前文件 hash。
templateContract 必须是 sdd-tasks-doc-v2。
tasks.md 必须区分 implementation task 与 validation task。
implementation task 必须有后续 validation handoff。
validation task 必须依赖其验证的 implementation task。
dependency / wave 不能明显冲突或成环。
主要 requirement / AC 与 plan 关键设计必须在覆盖检查中有对应任务。
blocking before execute 必须为 0。
runtimeTruthOwner 必须 Runtime Kernel。
```

这些检查是防止任务计划失真，不是把 tasks.md 的自然语言正文全部 schema 化解析。

## 内部调研结论

```text
Phase 10.9/10.10 的 output-centered 模式应推广到 tasks-stage，避免 side evidence 退化。
现有 task parser / task orchestration projection 是 tasks-stage 的关键资产，但应承载最小 routing/read model，不反向要求用户可见 tasks.md 成为大合约。
用户已确认 execute 明确区分 implementation task 与 validation task：实现任务做 code review / basic sanity，验证任务后置做测试、回归、验收判断。
当前旧 full-stage diagnostic/test helper 仍残留 verifies/do 链路；Phase 10.11 应明确 tasks -> execute，不恢复 tasks -> verifies -> do。
```

## 外部调研结论

```text
Spec Kit / OpenSpec 类流程中 tasks 是从 plan 派生的执行拆分层，不是自由 backlog。
GSD/BMAD 类 workflow 强调 task boundary、affected surface、validation handoff 和 reviewer/validator 映射；这些应转译成可读任务执行计划。
多 agent 在 task-stage 的价值是拆分、排序、验证规划、复核，不是提前调用 backend/frontend/database/security 等 execute 领域实现 agent。
外部方案常见反模式是 task 过细、过早绑定实现步骤、缺少验收映射，导致 execute 看似忙碌但质量不可判定。
```

## tasks-manager 最小现实版

### agent 原则

```text
agent 不是普通角色。
每个 agent 必须有：whenToUse / inputs / allowedTools / outputs / forbiddenActions / stopConditions / handoff。
subagent 不能 AskUserQuestion，不能写最终 tasks.md，不能推进 stage。
tasks-stage 不默认调 backend/frontend/database/security/performance/UI 等 execute 领域实现 agent。
task-stage 可以在 tasks.md 中留下 routing hints，供 execute 阶段选择专业能力。
```

### tasks-manager

```yaml
kind: main-agent
whenToUse: 收到 TasksStageWorkOrderHandoff 后启动
inputs:
  - StageWorkOrderProjection(tasks) / TasksStageWorkOrderHandoff
  - runtime accepted spec ref/hash
  - runtime accepted plan ref/hash
  - current specs/<branch>/tasks.md when present
allowedTools:
  - read accepted spec/plan/project context
  - write final specs/<branch>/tasks.md
  - AskUserQuestion
outputs:
  - tasks.md V2 skeleton / final tasks.md
  - subagent assignments
  - merged execution questions
forbiddenActions:
  - bypass accepted spec/plan handoff
  - ask subagent to write final tasks.md
  - implement code or run validation
  - call execute-domain specialist agents as task-stage workers
  - create release/ship judgment
stopConditions:
  - final tasks.md V2 ready
  - blocking before execute requires user answer
handoff: Runtime close / tasks-review path
```

### codebase-impact-agent

```yaml
kind: subagent
whenToUse: task split needs codebase reality check, affected areas, existing command/test surface, or current implementation topology
inputs:
  - accepted spec
  - accepted plan
  - current tasks.md draft
allowedTools:
  - read-only context lookup
outputs:
  - affectedAreaNotes
  - existingEntryAndCommandNotes
  - orderingRisks
  - routingHintSuggestions
forbiddenActions:
  - design backend/frontend implementation details
  - write final tasks.md
  - implement code
  - run validation commands
stopConditions:
  - codebase impact notes produced
  - impact cannot be assessed without user/project context
handoff: return to tasks-manager
```

### task-slicing-agent

```yaml
kind: subagent
whenToUse: task units are too large, too small, mixed between implementation/validation, or unclear in foundation/contract/core/integration/hardening/validation type
inputs:
  - accepted spec
  - accepted plan
  - current tasks.md draft
allowedTools:
  - read-only context lookup
outputs:
  - slicingSuggestions
  - oversizedTaskWarnings
  - oversplitWarnings
  - implementationValidationMixingWarnings
forbiddenActions:
  - AskUserQuestion
  - write final tasks.md
  - implement code
stopConditions:
  - bounded slicing suggestions produced
  - task cannot be bounded without user input
handoff: return to tasks-manager
```

### sequencing-agent

```yaml
kind: subagent
whenToUse: multiple tasks need ordering, dependency, wave, handoff, or serial/parallel feasibility judgment
inputs:
  - accepted plan
  - current task draft
  - codebase-impact notes when available
allowedTools:
  - read-only
outputs:
  - waveSuggestions
  - dependencySuggestions
  - orderingRationale
  - cycleOrConflictWarnings
forbiddenActions:
  - schedule execution
  - mutate task ids without manager approval
  - override execute routing
stopConditions:
  - ordering suggestions produced
  - unresolved cycle or conflict found
handoff: return to tasks-manager
```

### validation-planning-agent

```yaml
kind: subagent
whenToUse: validation tasks, implementation-to-validation handoff, AC coverage, or validation failure routing is unclear
inputs:
  - accepted spec
  - accepted plan
  - current task draft
  - project validation patterns provided by tasks-manager
allowedTools:
  - read-only context lookup
outputs:
  - validationTaskSuggestions
  - implementationToValidationHandoffSuggestions
  - acCoverageWarnings
  - failureRoutingSuggestions
forbiddenActions:
  - run validation commands
  - produce test evidence
  - mark task done
  - write final tasks.md
stopConditions:
  - validation planning suggestions produced
  - no practical validation approach exists
handoff: return to tasks-manager
```

### task-review-agent

```yaml
kind: subagent
whenToUse: tasks-manager 合成 tasks.md V2 后最终审查
inputs:
  - final tasks.md draft
  - accepted spec ref/hash content
  - accepted plan ref/hash content
  - tasks.md V2 execution-plan rubric
allowedTools:
  - read-only
outputs:
  - verdict: approve | revise
  - blockingFindings
  - taskSplitFindings
  - orderingFindings
  - validationHandoffFindings
forbiddenActions:
  - AskUserQuestion
  - write final tasks.md
  - declare runtime accepted
  - redo the task split from scratch
stopConditions:
  - review verdict produced
handoff: return to tasks-manager
```

## 最小 agent-team

默认最小队伍：

```text
tasks-manager
task-review-agent
```

通常按复杂度调用：

```text
codebase-impact-agent       -> 代码库影响面 / 已有入口和验证面不清楚
task-slicing-agent          -> 任务粒度、类型、实现/验证分离不清楚
sequencing-agent            -> 多任务依赖、先后顺序、wave 不清楚
validation-planning-agent   -> validation task、AC 覆盖、失败回流不清楚
```

不作为 task-stage agent-team 的 execute 领域 agent：

```text
backend-engineering-agent
frontend-engineering-agent
database-transaction-agent
migration-agent
security-agent
performance-agent
ui-design-agent
```

这些能力由 `/sdd:execute` 根据 tasks.md 中的 routing hints 在具体任务执行时选择。

## 10.11 最小补齐项

### 1. output-centered tasks close

```text
sdd tasks close --branch <branch> --json
  -> buildTasksOutputCloseRequest()
  -> RuntimeAdapterRequest.outputCloseRequest
  -> reconcileTasksCollaborationClosure(..., outputCloseRequest)
  -> buildOutputCenteredTasksClosureRequest()
  -> validateAcceptedTasksArtifact()
```

### 2. tasks side logs 降级

```text
collectTasksStageEvidenceRefs()
  -> 没有显式 artifactRefs 时返回 []
  -> 不默认扫描 .sdd/runs/<branch>/tasks/*
```

### 3. tasks document V2 最小结构校验

```text
validateTasksDocumentV2(content)
  -> must include sdd-tasks-doc-v2
  -> must include human-readable execution plan sections
  -> must identify implementation tasks and validation tasks
  -> must validate unique ids / dependencies / execution waves
  -> must validate implementation-to-validation handoff exists
  -> must reject code diff / runtime metadata / subagent trace leakage
```

### 4. instructions / AI projection

```text
/sdd:tasks
  -> read accepted spec + plan ref/hash
  -> handoff to tasks-manager
  -> final tasks.md V2 only runtime primary tasks artifact
  -> run sdd tasks close --branch <branch> --json after final tasks.md is ready
```

### 5. tasks -> execute handoff

```text
accepted tasks ref/hash
  -> WorkflowHandoff(tasks -> execute)
  -> minimal task routing/read model
  -> execute consumes accepted task context and routing hints, not latest tasks.md or task side logs
```

## 验证目标

```powershell
node --test --import tsx "packages/core/src/stage-collaboration.test.ts" --test-name-pattern "tasks"
node --test --import tsx "packages/cli/src/commands/cli-regression.test.ts" --test-name-pattern "tasks"
node --test --import tsx "packages/core/src/instructions.test.ts" "packages/core/src/ai-tools.test.ts"
npm run build
```

真实 smoke：

```text
/sdd:tasks --branch <branch>
sdd tasks close --branch <branch> --json
sdd status --branch <branch> --json
```

期望：

```text
tasks close 成功。
acceptedRef.ref == specs/<branch>/tasks.md。
registeredArtifactRefs == [] when no explicit side logs。
registeredCollaborationContracts == [] when no explicit contracts。
next legal stage == execute。
execute instructions consume accepted tasks ref/hash + task orchestration projection only。
```

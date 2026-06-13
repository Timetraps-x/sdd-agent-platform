# Phase 10.9 Plan — /sdd:spec 启动链路

## spec-stage 目标

spec-stage 的目标是把用户输入打磨成一份可被下游 `plan` / `tasks` 正确消费的 `spec.md V2` 需求合约。

```text
spec.md V2 要刚好足够下游正确工作：
  -> 足够清楚，让 plan 不需要猜目标、边界和约束
  -> 足够稳定，让 tasks 能引用 REQ / AC 锚点
  -> 足够可判定，让后续 execute 能知道完成标准
  -> 足够克制，不提前替 plan / tasks / execute 做技术方案、任务拆分或验证计划
```

因此，spec-manager / agent-team / 外部资料引用的目标不是生成更多 evidence，而是提升最终 `spec.md` 的下游可消费性。

## 定位

Phase 10.9 沉淀 `/sdd:spec -> spec-manager -> spec.md V2 -> runtime accepted -> plan` 的最小逻辑闭环。

它不是完整 stage runtime，也不是 evidence-contract-centered spec runtime。Phase 10.9 的中心是 final `spec.md V2` 输出质量；Runtime 只负责入口 authority、handoff、close gate 与 accepted ref/hash。

## 10.9 逻辑闭环主干

```text
/sdd:spec
  -> projection-backed SpecStageWorkOrderHandoff
  -> spec-manager
  -> host-side gap-based subagent dispatch
  -> internal SpecAgentResult intake
  -> semantic rewrite final spec.md V2
  -> section close rubric
  -> spec-review-agent quality check
  -> runtime close final spec.md ref/hash
  -> accepted spec.md handoff to plan
```

闭环不变量：

```text
SpecAgentResult 是 spec-manager 内部消息契约，不是 runtime evidence artifact。
subagent 输出不登记为 primary gate evidence。
spec-manager / review-agent 不能声明 accepted truth。
latest spec.md 不是 accepted truth。
runtime close 后的 accepted spec ref/hash 才是 spec -> plan handoff truth。
plan / tasks 只消费 accepted spec.md，不消费 SpecAgentResult、payload、warnings 或 stage 内部 trace。
```
## `/sdd:spec` 启动链路

```text
用户输入 /sdd:spec
  ↓
Host 读取 /sdd:spec 命令文件
  ↓
命令文件里的一段指令交给 LLM 执行
  ↓
LLM 先调用 projection/read 命令
  ↓
Runtime Adapter 封装请求
  ↓
Runtime Kernel 查 SQLite / project config / branch context
  ↓
若缺少当前 branch 的固定 lifecycle authority，则初始化或刷新
  ↓
返回 StageWorkOrderProjection(spec)
  ↓
LLM 将 work order 交给 spec-manager
```

## 代码细节映射

```text
/sdd:spec command file
  -> packages/core/src/ai-tools.ts
  -> generated .claude/commands/sdd/spec.md

LLM 调用 projection/read 命令
  -> sdd instructions spec --json
  -> packages/cli/src/commands/instructions.ts
  -> handleInstructionsCommand()
  -> runtimeInstructionPayload()

读取 runtime authority projection
  -> packages/core/src/workflow-authority-projection.ts
  -> readWorkflowAuthorityProjection()

sdd spec entry 读取 branch / authority
  -> packages/cli/src/commands/stage-close.ts
  -> handleStageCloseCommand()
  -> stageEntryPayload()
  -> readLifecycleGraphAuthority()

Runtime Adapter 封装请求
  -> packages/core/src/runtime-boundary.ts
  -> buildRuntimeAdapterRequest()
  -> applyRuntimeKernelRequest()

Runtime Kernel 查询 / 初始化 authority
  -> packages/core/src/runtime-boundary.ts
  -> toKernelRequest()
  -> readLifecycleActionAuthority()
  -> readLifecycleGraphAuthority()

缺 authority 时生成固定 lifecycle projections
  -> packages/core/src/lifecycle-graph/kernel.ts
  -> recordLifecycleGraphBundle()
  -> LifecycleGraphInstance
  -> LifecycleRouteProjection
  -> StageWorkOrderProjection(spec)
  -> EvidenceSelectionProjection(spec)
  -> DiagnosticProjection

返回 StageWorkOrderProjection(spec)
  -> packages/core/src/lifecycle-graph/kernel.ts
  -> buildStageWorkOrderProjections()
  -> buildSpecStageWorkOrder()
  -> packages/core/src/stage-collaboration.ts

LLM 将 work order 交给 spec-manager
  -> 后续由 spec-manager 消费 StageWorkOrderProjection(spec)
  -> 不属于 /sdd:spec 启动链路继续展开
```

## SQLite 存储映射

```text
物理存储
  -> .sdd/runtime.sqlite
  -> packages/core/src/storage/runtime-store.ts

启动链路必须查询/写入的核心表
  -> projections

projections 中的 fixed lifecycle authority
  -> LifecycleGraphInstance
  -> LifecycleRouteProjection
  -> StageWorkOrderProjection(spec)
  -> EvidenceSelectionProjection(spec)
  -> DiagnosticProjection

查询路径
  -> readRuntimeProjectionEnvelope()
  -> readLifecycleGraphAuthority()
  -> readWorkflowAuthorityProjection()

初始化/刷新路径
  -> recordRuntimeProjectionEnvelope()
  -> recordLifecycleGraphBundle()

边界
  -> SQLite 保存 runtime authority / projection truth
  -> project config / branch context 只提供初始化输入
  -> /sdd:spec 不绕过 SQLite 自己构造 StageWorkOrderProjection(spec)
```

## 必须代码化的模型 / 数据结构 / 算法

这部分不是文档约定，必须由代码模型、类型、SQLite projection 和算法函数承载。

### 模型

```text
SpecEntryBootstrap
  -> 表达 /sdd:spec 启动请求、branch/partition、host entry、projection read intent

FixedLifecycleAuthority
  -> 表达当前 branch 的固定 lifecycle authority 状态

SpecStageWorkOrderHandoff
  -> 表达 StageWorkOrderProjection(spec) 交给 spec-manager 的接力包
```

### 数据结构

```text
RuntimeAdapterRequest
RuntimeKernelRequest
LifecycleGraphAuthority
LifecycleGraphInstance
LifecycleRouteProjection
StageWorkOrderProjection(spec)
EvidenceSelectionProjection(spec)
DiagnosticProjection
ProjectionRenderResult
```

这些结构必须能从 SQLite `projections` 读写，不应只存在于 generated command 文案里。

### 算法

```text
resolveSpecEntryContext()
  -> 解析 project root / branch / partition / host entry

readSpecEntryProjection()
  -> 读取 instructions + workflow authority projection

ensureFixedLifecycleAuthority()
  -> 查询 SQLite；缺失或 stale 时初始化/刷新固定 lifecycle authority

materializeFixedLifecycleAuthority()
  -> 写入 LifecycleGraphInstance / LifecycleRouteProjection / StageWorkOrderProjection / EvidenceSelectionProjection / DiagnosticProjection

selectSpecWorkOrderForManager()
  -> 从 authority 中取出 StageWorkOrderProjection(spec)，作为 spec-manager 输入

renderSpecEntryBootstrapResult()
  -> 返回给 LLM：当前 authority、spec work order、下一步交给 spec-manager
```

### 验收边界

```text
没有 SQLite projection，不算有 authority。
没有 StageWorkOrderProjection(spec)，不能启动 spec-manager。
LLM / Host Entry 不能手工拼接 SpecStageWorkOrder。
project config / branch context 只能作为初始化输入，不能代替 runtime projection。
```

## 独立 review 结论

当前结论：设计链路成立，但当前实现还不能保证 `/sdd:spec` 正确被 `spec-manager` 接手。

```text
已有：
  - SQLite projections 机制
  - LifecycleGraph / Route / WorkOrder 模型
  - projection/read 能力
  - spec stage close / adjudication 后续链路

缺口：
  - /sdd:spec read path 不会 ensure fixed lifecycle authority
  - generated /sdd:spec 没有强制 StageWorkOrderProjection(spec) -> spec-manager
  - 缺少显式 SpecStageWorkOrderHandoff / selectSpecWorkOrderForManager() 接力结构与算法
```

## 10.9 最小补齐项

### 1. ensure fixed lifecycle authority

为 `/sdd:spec` 启动链路补代码路径：

```text
readSpecEntryProjection()
  -> read existing SQLite projections
  -> if missing/stale: ensureFixedLifecycleAuthority()
  -> materialize fixed lifecycle projections
```

产物必须落 SQLite `projections`：

```text
LifecycleGraphInstance
LifecycleRouteProjection
StageWorkOrderProjection(spec)
EvidenceSelectionProjection(spec)
DiagnosticProjection
```

### 2. generated /sdd:spec handoff instruction

更新 generated `/sdd:spec` 命令，使其只做：

```text
read projection
ensure fixed lifecycle authority if needed
select StageWorkOrderProjection(spec)
handoff to spec-manager
```

禁止 generated command 直接指导 LLM 绕过 `spec-manager` 写完整 `spec.md`。

### 3. explicit spec-manager handoff

补显式接力模型 / 算法：

```text
SpecStageWorkOrderHandoff
selectSpecWorkOrderForManager()
renderSpecEntryBootstrapResult()
```

要求：

```text
无 StageWorkOrderProjection(spec) -> 不启动 spec-manager
handoff 必须来自 SQLite projection
LLM / Host Entry 只能转交 handoff，不能手工拼接 work order
```

## spec-manager 最小现实版

> 这部分只记录 `/sdd:spec` handoff 之后，为产出 `spec.md V2` 所需的最小 agent 设计。通用 agent 设计原则见 `docs/research/agent-design-principles-research.md`。

### agent 原则

```text
agent 不是普通角色。
每个 agent 必须有：whenToUse / inputs / allowedTools / outputs / forbiddenActions / stopConditions / handoff。
subagent 不能 AskUserQuestion，不能写最终 spec.md，不能推进 stage。
```

### spec-manager

```yaml
kind: main-agent
whenToUse: 收到 SpecStageWorkOrderHandoff 后启动
inputs:
  - StageWorkOrderProjection(spec) / SpecStageWorkOrderHandoff
  - user request
  - current specs/<branch>/spec.md when present
  - templates/spec-template.md
allowedTools:
  - read spec/project context
  - write final specs/<branch>/spec.md
  - AskUserQuestion
outputs:
  - spec.md V2 skeleton / final spec.md
  - subagent assignments
  - merged clarification questions
forbiddenActions:
  - bypass StageWorkOrderProjection(spec)
  - ask subagent to write final spec.md
  - put plan/tasks/execute content into spec.md
stopConditions:
  - final spec.md V2 ready
  - Blocking Before Plan requires user answer
handoff: Runtime close / spec-review path
```

### spec-delta-agent

```yaml
kind: subagent
whenToUse: Intent / Change Delta / Scope 不完整或可能误解
inputs:
  - user request
  - current spec.md draft
  - spec.md V2 template
allowedTools:
  - read-only context lookup when provided by spec-manager
outputs:
  - sectionPatch: Intent / Change Delta / Scope
  - overloadWarnings
  - clarificationCandidates
forbiddenActions:
  - AskUserQuestion
  - write final spec.md
  - propose implementation plan
stopConditions:
  - section patch produced
  - blocking ambiguity found
handoff: return to spec-manager
```

### spec-requirement-agent

```yaml
kind: subagent
whenToUse: Requirements / Acceptance Criteria 缺失、过泛、不可判定或 REQ-AC coverage 不清
inputs:
  - spec.md draft
  - Intent / Change Delta / Scope sections
allowedTools:
  - read-only
outputs:
  - sectionPatch: Requirements / Acceptance Criteria
  - reqAcCoverageFindings
  - invalidRequirementWarnings
  - clarificationCandidates
forbiddenActions:
  - AskUserQuestion
  - create test plan or validation commands
  - create task breakdown
stopConditions:
  - REQ / AC patch produced
  - AC cannot be made verifiable without user input
handoff: return to spec-manager
```

### spec-boundary-agent

```yaml
kind: subagent
whenToUse: Definitions / Rules 或 Planning Constraints / Signals 需要补充，或草稿疑似越界成 plan/tasks
inputs:
  - spec.md draft
  - project docs / external references explicitly provided by spec-manager
allowedTools:
  - read-only reference lookup
outputs:
  - sectionPatch: Definitions / Rules / Planning Constraints / Signals
  - overloadWarnings
  - clarificationCandidates
forbiddenActions:
  - AskUserQuestion
  - decide risk control solution
  - write architecture/API/schema/transaction/test plan
stopConditions:
  - minimal boundary patch produced
  - required rule/constraint cannot be inferred
handoff: return to spec-manager
```

### spec-review-agent

```yaml
kind: subagent
whenToUse: spec-manager 合成 spec.md V2 后最终审查
inputs:
  - final spec.md draft
  - spec.md V2 template
allowedTools:
  - read-only
outputs:
  - verdict: approve | revise
  - blockingFindings
  - sectionLevelFixes
forbiddenActions:
  - AskUserQuestion
  - rewrite final spec.md directly
  - approve stage close as runtime truth
stopConditions:
  - verdict produced
handoff: return to spec-manager
```

### 运转方式

```text
1. spec-manager 先按 spec.md V2 写 skeleton。
2. 如果 Intent / Scope / Delta 根本不清楚，spec-manager 直接问人，不启动 subagent。
3. spec-manager 对 skeleton 做 section gap scan。
4. spec-manager 按缺口调度 spec-delta-agent / spec-requirement-agent / spec-boundary-agent，不默认全量运行。
5. subagent 只返回 SpecAgentResult，不返回完整 spec.md。
6. spec-manager intake subagent 结果，执行选择、裁剪、冲突处理和语义改写。
7. 如存在 Blocking Before Plan，由 spec-manager AskUserQuestion。
8. 必要时最多再运行一轮 targeted subagent。
9. spec-review-agent 做最终下游可消费性检查。
10. spec-manager 输出最终 specs/<branch>/spec.md。
```

### spec-manager 调度模型

spec-manager 调度 agent-team 采用 skeleton-first / gap-based dispatch，不采用固定全量编队。

```text
skeleton-first
  -> section gap scan
  -> bounded parallel dispatch
  -> SpecAgentResult intake
  -> optional targeted second pass
  -> final review
```

调度规则：

| 触发条件 | 调用 agent | 输入裁剪 |
|---|---|---|
| Intent / Change Delta / Scope 不清、不完整或可能误解 | spec-delta-agent | user request + skeleton 的 Intent/Delta/Scope + spec.md V2 template |
| Requirements / Acceptance Criteria 缺失、过泛、不可判定或 coverage 不清 | spec-requirement-agent | skeleton 的 Intent/Delta/Scope + Requirements/AC sections |
| Definitions / Rules / Planning Constraints / Signals 缺失，或草稿疑似越界成 plan/tasks/execute | spec-boundary-agent | skeleton + spec-manager 显式提供的 project/external references |
| final spec.md draft 完成 | spec-review-agent | final draft + section close rubric |
| before_plan 信息缺失 | 不调 subagent | spec-manager 直接 AskUserQuestion |

调度约束：

```text
subagent 不默认读取全仓库、全 docs、全 runtime。
subagent 的输入必须由 spec-manager 裁剪。
subagent 不能 AskUserQuestion。
subagent 不能写最终 spec.md。
subagent 不能推进 stage 或 close。
spec-review-agent 只在 final draft 后运行。
targeted second pass 只针对仍未闭合的 section，不能无限循环。
```

### 底层调度实现边界

Phase 10.9 的底层调度不是 spec-manager 直接请求 Runtime kernel，也不是 host LLM 自由调用任意命令。第一版调度保持在 host-side spec-manager 内部；只有入口 authority、stage close、handoff、accepted truth 走 projection-driven command path：

```text
spec-manager
  -> 读取 StageWorkOrderProjection(spec) / SpecStageWorkOrderHandoff
  -> 在 host 层规划本轮 gap-based dispatch
  -> subagent 返回 internal SpecAgentResult
  -> spec-manager 语义改写 final spec.md V2
  -> 通过 host-exposed sdd command 提交 spec close 请求
  -> Runtime Adapter 解析 final spec.md ref/hash、branch、stage、close intent
  -> Runtime Kernel 校验 authority / close gate / accepted spec ref/hash / handoff
  -> Runtime Kernel 写入 SQLite projections
  -> plan 只读取 accepted spec.md ref/hash
```

职责边界：

```text
spec-manager:
  负责语义调度、输入裁剪、subagent 编排、SpecAgentResult intake、最终 spec.md 成文。

Runtime Adapter:
  负责把 host/CLI 命令转换为结构化 request，解析 artifact refs/frontmatter/hash，不做语义判断。

Runtime Kernel:
  负责 authority、obligation、accepted selection、handoff、gate truth，不生成或改写 spec.md。

Host / CLI:
  只暴露 projection 中允许或要求的 sdd command，不让 LLM 自由选择 runtime 命令。
```

Phase 10.9 最小实现先不落完整 coordination register / StageWave runtime，也不把 subagent result artifact 化：

```text
P0: /sdd:spec 读取并选择 StageWorkOrderProjection(spec)，形成 SpecStageWorkOrderHandoff。
P1: generated /sdd:spec 强制把 handoff 交给 spec-manager。
P2: spec-manager 在 host 层执行 gap-based dispatch，subagent 返回 internal SpecAgentResult。
P3: spec-manager 基于 section close rubric 改写 final spec.md V2。
P4: Runtime Adapter / Kernel 只围绕 final spec.md ref/hash 执行 close 与 handoff。
```

因此，第一版 agent-team 调度可以由 spec-manager 在 host 层执行；只要涉及 close、handoff、accepted truth，就必须通过 Runtime Adapter 请求 Runtime Kernel。subagent 中间产物不作为 runtime primary evidence，不进入 accepted selection。

### subagent output contract

subagent 输出不是完整 `spec.md`，也不是自由散文报告。所有 spec subagent 统一返回 `SpecAgentResult`：

```yaml
SpecAgentResult:
  agentId: spec-delta-agent | spec-requirement-agent | spec-boundary-agent | spec-review-agent
  status: patch_ready | needs_clarification | no_change | rejected
  targetSections:
    - Intent | Change Delta | Scope | Requirements | Acceptance Criteria | Definitions / Rules | Planning Constraints / Signals | Open Questions
  patches:
    - section: <spec.md V2 section or subsection>
      operation: add | replace | revise | remove
      content: |
        <可直接进入 spec.md 的文本>
      rationale: |
        <为什么该内容对下游 plan/tasks 正确工作必要>
      sourceBasis:
        - user request | current spec.md | provided project reference | external reference
  warnings:
    - type: overload | ambiguity | conflict | implementation_leakage | task_leakage | validation_plan_leakage
      section: <section>
      message: |
        <问题说明>
      suggestedHandling: keep_out | ask_user | move_to_plan_candidate | discard
  clarificationCandidates:
    - question: |
        <建议由 spec-manager 问人的问题>
      whyItMatters: |
        <为什么影响 plan/tasks 正确消费 spec.md>
      candidateBlockingLevel: before_plan | before_tasks | assumption | deferred
      options:
        - label: <option>
          effect: <选择后 spec.md 应如何表达>
      recommendedOption: <label | none>
  rejectedContent:
    - content: |
        <不应进入 spec.md 的内容>
      reason: implementation_detail | task_detail | validation_plan | unsupported_claim | out_of_scope
      suggestedDestination: plan | tasks | execute | discard
  confidence: high | medium | low
  payload: <agent-specific payload>
  handoff: spec-manager
```

统一字段负责合并与审计，`payload` 负责保留各 agent 的专业判断。`patches.content` 必须保留可直接写入 `spec.md` 的原文，不能只返回摘要。

### agent-specific payload

各 subagent 共享 `SpecAgentResult` 外壳，但 `payload` 按 agent 目标分化。

#### spec-delta-agent payload

```yaml
payload:
  delta:
    intentQuality: clear | vague | missing
    currentBehavior: present | missing | inferred | not_needed
    desiredBehavior: present | missing | inferred
    deltaType: add | modify | remove | replace | unclear
    unchangedBehaviorNeeded: true | false
    nonGoalsNeeded: true | false
    scopeExpansionRisk: low | medium | high
    ambiguityPoints:
      - item: <ambiguous point>
        impact: <downstream impact>
```

`spec-delta-agent` 只处理 Intent / Change Delta / Scope，不产出架构方案、实现路径、任务拆分或验证命令。

#### spec-requirement-agent payload

```yaml
payload:
  requirements:
    findings:
      - requirementId: <REQ-x | new>
        quality: good | too_broad | duplicate | unclear | implementation_leakage
        issue: <issue>
        suggestedFix: <fix>
    acceptanceCriteria:
      - acceptanceId: <AC-x | new>
        quality: good | unverifiable | too_broad | test_plan_leakage | unclear
        issue: <issue>
        suggestedFix: <fix>
    coverage:
      - requirementId: <REQ-x>
        coveredBy:
          - <AC-x>
        status: covered | partial | uncovered
    missingCoverage:
      - requirementId: <REQ-x>
        whyItMatters: <downstream impact>
```

`spec-requirement-agent` 只让 Requirements / Acceptance Criteria 稳定、可引用、可判定，不创建 test plan、验证命令、执行步骤或任务拆分。

#### spec-boundary-agent payload

```yaml
payload:
  boundary:
    undefinedTerms:
      - term: <term>
        impact: <downstream impact>
        suggestedDefinition: <definition>
    requiredRules:
      - rule: <rule>
        appliesTo: <REQ/AC/scope>
        reason: <why needed>
    planningSignals:
      - signal: <signal>
        whyItMatters: <why plan must consider it>
        requiredConsideration: <constraint for plan, not solution>
    leakedPlanContent:
      - content: <content>
        reason: <why it is beyond spec>
        suggestedDestination: plan | tasks | execute | discard
    boundaryRisk: low | medium | high
```

`spec-boundary-agent` 可以提出 Definitions / Rules / Planning Constraints / Signals，但只能表达 plan 阶段必须考虑什么，不能替 plan 决定技术方案、API/schema/transaction 设计、风险控制方案或验证计划。

#### spec-review-agent payload

```yaml
payload:
  review:
    verdict: approve | revise
    downstreamConsumability:
      clarity: pass | fail
      stability: pass | fail
      verifiability: pass | fail
      restraint: pass | fail
    blockingFindings:
      - section: <section>
        issue: <issue>
        requiredFix: <fix>
    overSpecifiedSections:
      - section: <section>
        reason: <why it belongs to plan/tasks/execute>
    underSpecifiedSections:
      - section: <section>
        reason: <why downstream cannot consume it safely>
    sectionLevelFixes:
      - section: <section>
        fix: <fix>
```

`spec-review-agent` 只审查最终草稿是否刚好足够下游正确工作，不能直接重写最终 `spec.md`，也不能宣布 stage accepted。

### spec-manager patch intake

`spec-manager` 接收 subagent 产物时固定执行：

```text
1. validate
2. classify
3. merge patches
4. quarantine rejected content
5. collect clarification candidates
6. ask user if Blocking Before Plan
7. rewrite final spec.md
8. run spec-review-agent
```

规则：

```text
validate:
  检查 agentId / status / targetSections / patches / handoff 是否完整。

classify:
  按 spec.md V2 section 分组 patches。
  按 candidateBlockingLevel 分组 clarificationCandidates。
  按 suggestedHandling 分组 warnings。

merge:
  只合并 patches.content。
  保留 rationale / sourceBasis 用于判断，不写入 spec.md。
  冲突 patch 不自动二选一，转为 clarificationCandidates 或 spec-manager 自行裁剪。

quarantine:
  rejectedContent 不进入 spec.md。
  suggestedDestination 只作为后续 plan/tasks/execute 的参考，不改变 spec stage 输出目标。

ask:
  before_plan 的 clarificationCandidates 由 spec-manager 统一 AskUserQuestion。
  before_tasks / assumption / deferred 写入 Open Questions。
  subagent 永远不能直接问人。

rewrite:
  spec-manager 输出最终 spec.md V2。
  删除 implementation detail / task detail / validation plan leakage。

review:
  spec-review-agent 返回 approve/revise 与 section-level fixes。
  spec-manager 决定是否改写，不把 review verdict 当 runtime accepted truth。
```

spec-manager 不是 copy/paste 聚合器。它接收的是 candidate patch，而不是最终 section 文本。

```text
select:
  只选择对 spec.md V2 必要的 patches.content。

normalize:
  统一 section 风格、REQ/AC ID、粒度和措辞。

reconcile:
  处理重复、冲突、范围扩张和 unsupported claim。

rewrite:
  将候选 patch 改写成最终 spec.md 文本，不拼贴 subagent 原文。

downgrade:
  将无法确认的内容降级为 Open Questions、Assumptions 或 rejectedContent。

trace:
  保留 rationale / sourceBasis / payload 作为合成依据，不写入最终 spec.md。
```

### 信息压缩控制

```text
不允许 subagent 只输出自由文本报告。
不允许 spec-manager 只保留 subagent 摘要。
patches.content 保留可直接进入 spec.md 的原文。
rationale 保留为什么必要。
clarificationCandidates 保留问题、影响、选项和推荐项。
rejectedContent 保留被排除内容及去向建议。
payload 保留 agent-specific 专业判断，第一版可先文档化，后续再类型化。
```

### section close rubric

`SpecV2SectionCloseRubric` 用于判断 final `spec.md V2` 是否刚好足够下游正确工作。它是 spec-manager / spec-review-agent 的质量判定规则，不是 runtime evidence contract。

| Section | Close condition | Blocking rule |
|---|---|---|
| Intent | 包含 user intent、user value、observable success | 缺 user intent 或 observable success -> Blocking Before Plan |
| Change Delta | current behavior、desired behavior、delta、unchanged behavior、non-goals 足以让 plan 不重写全系统 | delta 不清或 non-goals 缺失导致 scope 扩散 -> Blocking Before Plan |
| Scope | In Scope / Out of Scope 可区分，且能约束 plan/tasks 不扩散 | scope 边界不可判定 -> Blocking Before Plan |
| Requirements | 每条 REQ 可引用、单一、稳定、非实现方案 | Must 级 REQ 缺失或不可引用 -> Blocking Before Plan |
| Acceptance Criteria | 每条 AC 可判定，并覆盖 Must 级 REQ | Must 级 REQ 无 AC 覆盖或 AC 不可判定 -> Blocking Before Plan |
| Definitions / Rules | 只保留下游会误解的术语、规则或领域约束 | 可为空；若缺失会导致 plan 误解规则 -> Blocking Before Plan 或 Assumption |
| Planning Constraints / Signals | 只表达 plan 必须考虑什么，不表达方案 | 可为空；若写成方案/任务/验证计划 -> 必须移出 spec.md |
| Open Questions | before_plan / before_tasks / assumptions / deferred 分类完整 | before_plan 未解决 -> 不 close；其他分类可 close 但必须写入 spec.md |

Open Questions close rule：

```text
Blocking Before Plan:
  spec-manager 必须 AskUserQuestion；未回答不得输出 close-ready final spec.md。

Blocking Before Tasks:
  可以输出 final spec.md，但必须写入 Open Questions，供 plan/tasks 处理。

Assumptions:
  可以输出 final spec.md，但必须写 Impact if Wrong。

Deferred:
  可以输出 final spec.md，但必须写 Reason Deferred。
```

section close rubric 只判断 final `spec.md V2` 的下游可消费性；不要求 subagent 输出完整、不要求每个 payload 被 runtime 接受。

### runtime closure boundary

Phase 10.9 的 runtime close 只围绕 final `spec.md V2` 的 accepted ref/hash，不围绕 subagent 中间产物。

```text
close-ready final spec.md V2
  -> spec-manager declares ready-to-close boundary facts
  -> spec-review-agent returns approve/revise quality signal
  -> sdd spec close submits final spec.md ref/hash
  -> Runtime Adapter builds close request
  -> Runtime Kernel validates authority / close boundary / accepted spec ref/hash
  -> Runtime Kernel records accepted spec ref/hash and spec -> plan handoff
```

Runtime close boundary facts：

```text
finalSpecRef: specs/<branch>/spec.md
finalSpecHash: <hash>
templateContract: sdd-spec-doc-v2
blockingBeforePlanCount: 0
sectionCloseDeclaration: present
reviewSignal: present
runtimeTruthOwner: Runtime Kernel
```

`sectionCloseDeclaration` 由 spec-manager 提交，表示 final `spec.md V2` 已按 `SpecV2SectionCloseRubric` 自检。Runtime 只校验声明存在、ref/hash 一致、`blockingBeforePlanCount=0`，不解释 section 语义。

`reviewSignal` 由 spec-review-agent 返回，作为 close-ready 的质量信号。Runtime 只校验信号存在和 ref/hash 指向 final `spec.md V2`，不把 `approve` 当 accepted truth。

accepted truth 只有 Runtime close 后写入 SQLite 的 accepted spec ref/hash。

禁止项：

```text
Runtime Kernel 不读取 SpecAgentResult payload 判断语义真伪。
Runtime Kernel 不选择 subagent patch 作为 accepted evidence。
Runtime Kernel 不解释 sectionCloseDeclaration 的 section 语义。
Runtime Kernel 不把 reviewSignal.approve 当 accepted truth。
Runtime Kernel 不根据 latest spec.md 自动 handoff。
spec-review-agent approve 不是 accepted truth。
spec-manager ready-to-close 不是 accepted truth。
```

因此，10.9 的 runtime close 是 output-centered close：只确认 final `spec.md V2` 的 ref/hash、close 声明完整性、`blockingBeforePlanCount=0` 与 handoff authority，不把 spec-stage 变成 evidence artifact selection workflow，也不把 Runtime kernel 变成语义裁判。

最小落地顺序：

```text
P0: SpecStageWorkOrderHandoff：打通 /sdd:spec -> projection-backed spec-manager handoff。
P1: SpecAgentResult：作为 spec-manager 内部 typed message，payload 先允许 unknown。
P2: SpecManagerDispatchState：限制 one pass + one targeted second pass。
P3: SpecManagerIntakeResult：固化 validate / classify / merge / quarantine / ask / rewrite。
P4: SpecV2SectionCloseRubric：定义 final spec.md V2 的 section close 条件。
P5: Runtime close：只接受 final spec.md ref/hash 与 close boundary facts，不接受 subagent result 作为 primary gate evidence。
```

### 不做

```text
不做 skill。
不做完整内建素材库。
除 spec.md V2 模板 / review rubric 外，其余素材只引用外部资料或项目现有资料。
不让 subagent 直接问人。
不让 subagent 写最终 spec.md。
不把 agent 当普通角色描述，必须有明确输入 / 输出 / 禁止行为。
不把 SpecAgentResult 写成 .sdd/runs/<branch>/spec/*.md 的 primary evidence artifact。
不让 Runtime kernel 校验每个 subagent patch / payload 的语义质量。
不把 accepted selection 建在 subagent outputs 上。
不把 Phase 10.9 扩成完整 StageWave / coordination register runtime。
```

## 边界

- `/sdd:spec` 负责 projection-backed entry handoff，不直接指导 LLM 写完整 `spec.md`。
- 固定 lifecycle 不在这里动态选择。
- spec-manager 负责 host-side gap-based dispatch、internal SpecAgentResult intake、最终 `spec.md V2` 成文。
- SpecAgentResult / payload / warnings / rejectedContent 是 spec-manager 内部消息，不是 plan/tasks 输入。
- Runtime Adapter 只把 close / handoff 相关 host command 转换为结构化 request，不做语义生产。
- Runtime Kernel 只拥有 authority、close gate、accepted ref/hash、handoff truth，不生成或改写 `spec.md`。
- `StageWorkOrderProjection(spec)` / `SpecStageWorkOrderHandoff` 是交给 `spec-manager` 的接力点。
- `specs/<branch>/spec.md` 只有经过 runtime close 后才成为 accepted semantic contract。

# SDD Agent Platform 架构

## 1. 架构意图

SDD Agent Platform 是依托 Claude Code、Codex、OpenCode 等现有 AI coding host 的 harness programming 平台。

它不替代这些 host，也不自建完整 CLI agent。它要做的是在 LLM 生成、agent 协作、skills 能力和 runtime 治理之间加一层工程化约束，让 Vibecoding 能更可靠地完成真实需求交付。

```text
Vibecoding 负责快。
Harness 负责控。
平台目标是高质量、高效率、可恢复地实现需求。
```

## 2. 系统上下文

平台位于用户、AI coding host、项目工作区和外部能力源之间。

```mermaid
flowchart LR
    User[用户] --> Host[AI Coding Host\nClaude Code / Codex / OpenCode]

    Host --> Entry[投影入口\ncommands / skills / instructions]
    Entry --> Platform[SDD Agent Platform]

    Platform --> Workspace[项目工作区]
    Platform --> Sources[外部能力源\nMCP / tools / skill packs / docs]

    Workspace --> Specs[SDD 语义文档\nspec / plan / tasks]
    Workspace --> RuntimeState[运行时状态]
    Workspace --> Evidence[阶段证据]

    Sources --> Skills[Skills]
    Skills --> Platform
```

AI host 继续负责模型交互、工具调用、文件编辑、shell、权限提示和用户交互。平台负责包在这些交互外面的 harness：边界、状态、证据、路由和恢复。

## 3. 核心层级

系统没有一个泛化的“Runtime”大筐。后续文档和实现必须落到明确组件上：

```text
Config
Host Entry
LLM
Agent / Stage-manager
Skills
Artifact
Runtime Adapter
Runtime kernel
State
```

```plantuml
@startuml
title Core Architecture Layers

rectangle "Config\n规则 / 能力边界 / artifact layout / policy" as Config
rectangle "Host Entry\nslash command / CLI / instructions / status / doctor" as Host
rectangle "LLM\n开放式理解 / 生成 / 推理 / 风险发现" as LLM
rectangle "Agent / Stage-manager\n语义工作 / evidence / closure proposal" as Agent
rectangle "Skills\n领域方法 / 行为约束" as Skills
folder "Artifact\nspecs/<branch>/*.md\n.sdd/runs/<branch>/<stage>/*.md" as Artifact
rectangle "Runtime Adapter\nparse / register / build request" as Adapter
rectangle "Runtime kernel\nvalidate / persist / select / route / gate / handoff / repair" as Kernel
database "State\n.sdd/runtime.sqlite" as State

Config --> Host
Config --> Adapter
Config --> Kernel
Host --> LLM
Host --> Agent
LLM --> Agent
Skills --> Agent
Kernel --> Host : projection / next action
Kernel --> Agent : work order / boundary / repair target
Agent --> Artifact : semantic work / candidate evidence
Artifact --> Adapter : refs / frontmatter / hashes
Agent --> Adapter : structured evidence / closure proposal
Adapter --> Kernel : kernel request
Kernel --> State : write workflow truth
State --> Kernel : read current truth
Kernel --> Host : accepted / blocked / repair
@enduml
```

### 3.1 职责矩阵

| 组件 | 负责 | 不负责 | 交互方式 |
|---|---|---|---|
| Config | 声明项目规则、host 配置、能力边界、artifact layout、policy | 记录运行时事实、替代用户当次判断 | 被 Host Entry、Runtime Adapter、Runtime kernel 消费 |
| Host Entry | 把 kernel projection 展示给 LLM / Agent / 用户；触发 CLI/slash command/function call；承载 `sdd-cmd` runtime side-effect command surface | 拥有 workflow truth、自己推断 next action、发明 required command | 读取 status/instructions/doctor，按 projection 执行 close/gate/register/coordination 等命令 |
| LLM | 开放式理解、生成、推理、风险发现、方案表达 | 完成裁决、gate truth、lifecycle authority | 通过 Host Entry 获得 boundary/work order/accepted context |
| Agent / Stage-manager | 角色化语义工作；生成 spec/plan/tasks、execute/ship evidence、review/closure proposal；按 projection 调用可见的 `sdd-cmd` obligation | 静默扩大 scope、绕过 kernel、直接改变 State、自由选择 lifecycle/gate command | 读取 StageWorkOrderProjection / AgentAssignment / obligation，产出 Artifact 或 structured evidence，并通过 Host Entry/CLI handler 触发 required `sdd-cmd` |
| Skills | 提供领域方法、检查清单、行为约束、输出格式 | 直接拥有 lifecycle/gate/evidence authority | 被 Agent / Stage-manager 按 capability policy 加载 |
| Artifact | 承载语义契约、执行产物、候选证据、诊断和投影产物 | 因 latest written 自动成为 accepted truth | 被 Runtime Adapter 解析和登记 |
| Runtime Adapter | 把 Artifact / evidence / frontmatter / hash / command result 转成 kernel request | 做开放式语义理解、风险裁决、gate 裁决、写 State | 由 Host Entry / CLI command handler 调用 |
| Runtime kernel | 校验结构化 request，持久化 State，选择 accepted evidence，裁决 route/gate/handoff/repair | 读懂自然语言 Markdown、创作 normal Markdown、替代用户产品判断 | 只接收 Runtime Adapter 构造的结构化 request |
| State | 记录 active route、work order、gate、selection、handoff、repair、truth alignment | 被聊天上下文、目录扫描或 agent 自述替代 | 由 Runtime kernel 读写，通过 Host Entry 投影出去 |

### 3.2 Phase 10 代码实现目标方向

Phase 10 的目标不是改写上述架构方向，而是把它落成更清晰、更少卡点的代码结构。代码实现应优先向以下 contracts 收敛：

```text
Runtime Adapter
  -> parse / register / hash / build request
Runtime kernel
  -> validate / decide / select / persist / route / repair
StageWave
  -> stage-manager 的一轮协作计划、assignment、required commands、required evidence、checkpoint、unlock conditions
StageObligation
  -> 防止漏调用、乱调用，并支撑 execute lanes checkpoint unlock
KernelDecisionPoint
  -> stage 内 next wave / repair / close / handoff / blocked / complete 的结构化裁决
AcceptedEvidenceSelection
  -> candidate evidence / candidate coordination 只有经 close/gate 选择后才成为 accepted truth
```

因此，当代码实现与 `docs/stage/*.md`、`docs/evidence-coordination-model.md`、`docs/stage-manager-coordination.md` 的方向不一致时，默认视为 Phase 10 implementation backlog；只有文档内部冲突或违反本架构职责边界时才调整文档。


## 4. 基本闭环：Host Entry / Projection / Command Surface / Runtime kernel

SDD 是 **runtime-owned workflow**。Host Entry 只把用户和 host 带入当前语境；Projection Reader/Renderer 读取 Runtime kernel / State 渲染 authority；Runtime Command Surface 只暴露由 projection 授权的 register / close / gate / handoff / repair 命令；Runtime kernel / State 拥有 workflow truth。LLM / Agent 不直接连接 Runtime kernel，也不直接读写 `.sdd/runtime.sqlite`。

四层闭环是：

```text
Host Entry
  -> Projection Reader/Renderer
  -> Runtime Command Surface
  -> Runtime Kernel/State
  -> Projection Reader/Renderer
  -> Host Entry
```

```plantuml
@startuml
title Host Entry -> Projection -> Command Surface -> Kernel/State
actor User
participant "Host Entry\n/slash / CLI / user context" as Host
participant "Projection Reader/Renderer\ninstructions / status / doctor / inspect" as Projection
database "State\n.sdd/runtime.sqlite" as State
participant "Runtime Command Surface\nregister / close / gate / handoff / repair" as Command
participant "Runtime kernel" as Kernel
participant "LLM" as LLM
participant "Agent / Skills" as Agent
folder "Artifact" as Artifact
participant "Runtime Adapter" as Adapter

User -> Host : /sdd:execute or sdd execute task
Host -> Projection : enter context, request projection-read-first
Projection -> Kernel : read authority projection
Kernel -> State : read active route, work order, gate, repair
State --> Kernel : current workflow truth
Kernel --> Projection : boundary, accepted context, next action, authorized commands
Projection --> Host : render projection, not full internal state
Host -> LLM : present bounded context
LLM -> Agent : bounded semantic work
Agent -> Artifact : write code / docs / evidence / coordination / closure proposal
Agent -> Host : request required runtime command from projection
Host -> Command : invoke authorized command only
Command -> Adapter : CLI handler invokes parser/register/request builder
Adapter -> Artifact : read refs, frontmatter, hashes
Adapter -> Kernel : structured request
Kernel -> Kernel : validate / select / gate / handoff / repair
Kernel -> State : persist accepted truth or blocker
Kernel --> Host : accepted / blocked / needs repair
Host --> User : result and next action
@enduml
```

关键点：

- Host Entry 只进入语境，不拥有 truth，也不直接展示完整 projection。
- Projection Reader/Renderer 包括 `sdd instructions`、`sdd status`、`sdd doctor`、`sdd inspect` 等 surfaces；它们读取 Runtime kernel / State 渲染 authority，但不自己裁决流程。
- LLM 的输入是 Projection Reader/Renderer 渲染后的 bounded projection，不是自由决定流程。
- Agent / Stage-manager 的命令选择必须来自 Runtime kernel projection，不是从 `/sdd:*` 暴露命令中自由挑选。
- Agent 的输出先是 Artifact / candidate evidence / coordination，不是 gate truth。
- Runtime Command Surface 只承载由 projection 授权的 side-effect commands，包括 evidence register、stage coordination register、close、gate、handoff、repair / quarantine。
- Runtime Adapter 是 CLI/command handler 内部调用的普通代码，不是 agent，也不是 function call。
- Runtime kernel 只吃结构化 request，不开放式理解整篇 Markdown。
- State 只由 Runtime kernel 写入。

### 4.1 `/sdd:cmd` 与 command obligation 硬规则

`/sdd:cmd` 是入口索引 / 协议，不是 stage agent 的命令菜单。它的职责是把 Agent / Stage-manager 带到 projection-read-first 的 runtime command protocol：先读取 projection，再执行 projection 授权的 obligation。入口本身不展示完整 projection、不发明 next action、不授予 authority。

`sdd-cmd` 不是“多暴露几个 `/sdd:cmd` 让 LLM 自由选择”，而是 command obligation projection contract。它是 Agent / Stage-manager 能看见、能执行的 runtime side-effect command surface；Runtime Adapter、Runtime kernel 和 `.sdd/runtime.sqlite` 仍然保持为内部边界，不能被 Agent / subagent 当成 tool surface 或 function-call surface。

命令选择的唯一来源是 Runtime kernel 投影出的结构化义务，包括但不限于 `StageWorkOrderProjection`、`AgentAssignment`、`StageObligation`、`CommandObligation` 和 `HostInstructionProjection`。generated commands、`sdd instructions`、status / doctor / inspect、CLI help、`ai-tools` 都只是 projection reader/renderer 或入口索引：它们可以展示 obligation、参数、诊断和下一步，但不能自己发明 required commands，也不能自己推断 next action。

Agent / Stage-manager 的标准 workflow 是：

```text
读取 projection
  -> 执行 assignment
  -> 写 Artifact / coordination
  -> 按 projection 调用 required sdd-cmd
  -> CLI handler
  -> Runtime Adapter
  -> Runtime kernel
  -> SQLite / projection
```

因此，漏调用 required `sdd-cmd` 时，相关 Artifact / coordination 只能处于 unregistered / diagnostic 状态：不能满足 obligation，不能成为 accepted evidence，不能推进 handoff 或 gate。乱调用未由 projection 授权的 `sdd-cmd` 时，Runtime kernel 必须 reject、quarantine 或降级为 diagnostic-only；不能因为 Agent / subagent 的自然语言意图而授予 lifecycle、gate 或 handoff authority。

### 4.2 Command Effect Taxonomy

Runtime command surface 必须按 effect 分类，并由 Runtime kernel 决定哪些 effect 在当前 projection 中可见。分类用于防止“能调用命令”被误解为“拥有 authority”。

| Effect | 典型命令 | 结果权威 | 规则 |
|---|---|---|---|
| read-only | `status`、`instructions`、`doctor`、`inspect` | 不写 State truth | 只能读取和渲染 projection / diagnostics，不能产生 lifecycle authority |
| candidate-write | evidence register、artifact register、stage coordination register | Candidate | 只登记候选 evidence / coordination / closure proposal；不能推进 graph、gate 或 handoff |
| coordination-write | wave checkpoint、assignment result、stage coordination update | Candidate 或 coordination state | 可以记录 stage-local 协作事实，但不能把语义完成提升为 accepted truth |
| authority-write | close、gate accept、handoff accept、ship gate | Accepted truth | 只能由 projection 授权；必须经 Runtime kernel deterministic checks / policy / selected evidence 后写入 State |
| repair / quarantine | repair open/close、quarantine malformed or unauthorized command | Repair truth / diagnostic truth | 拒绝未授权或 malformed 输入；把修复边界投影为可执行 next action |

底线：`register` 只产生 CandidateEvidence / candidate coordination。只有 `close`、`gate accept`、`handoff accept` 等 authority-write command 通过 Runtime kernel 裁决后，candidate 才能成为 accepted truth。

### 4.3 Accepted Truth Promotion

Artifact 和 candidate evidence 的提升路径必须显式、可追踪、可阻断：

```text
Artifact exists
  -> CandidateEvidence
  -> CandidateSelectedForEvaluation
  -> AcceptedEvidenceSelection
  -> ProposedHandoff
  -> AcceptedHandoff
  -> LifecycleGraph advanced
```

含义：

- `Artifact exists`：文件存在或 Markdown 写入完成，只是 payload/ref 来源。
- `CandidateEvidence`：经 Runtime Adapter 基础格式、路径、hash、frontmatter 校验并登记。
- `CandidateSelectedForEvaluation`：被 stage close / gate request 选择进入本轮评估，但还不是 truth。
- `AcceptedEvidenceSelection`：Runtime kernel 根据 required evidence、support refs、hash freshness、review / verification / approval checks 接受的 selection pointer。
- `ProposedHandoff`：stage-manager 基于 accepted evidence 提出 stage handoff。
- `AcceptedHandoff`：Runtime kernel 接受 handoff，并写入 State。
- `LifecycleGraph advanced`：graph 当前节点、next stage、blocked/complete 状态由 accepted handoff / gate 推进。

### 4.4 Semantic Evidence Contract

Runtime kernel 不读 Markdown body 的自然语言语义，也不把 latest Markdown 当 truth。但它必须校验 evidence claim 的结构化支撑关系，确保语义证据可追溯、可复核、可阻断。

一个可被接受的 claim 至少需要按 stage/policy 满足以下引用和 deterministic checks：

- `supportRefs`：声明该 claim 支撑的 spec / plan / task / code / artifact refs。
- `verificationRefs`：声明验证执行、测试结果、命令输出或可复现实验 refs。
- `reviewerRefs`：声明独立 review、validation wave、code review 或 goal verification refs。
- `humanApprovalRef` / `required`：当 lifecycle policy 或 gate 要求人类确认时，必须绑定明确批准 ref；缺失时进入 `HUMAN_REQUIRED` 或 repair。
- deterministic checks：ref 路径安全、hash freshness、required artifact kind/producer/contract、target/review linkage、verdict/recommendation、finding/blocking counts、gate hard checks。

因此，kernel 校验的是 claim 与 refs / checks 的结构化关系，而不是 Markdown 正文是否“看起来合理”。开放式语义判断仍由 LLM / Agent / reviewer 产出为 candidate evidence，再由 Runtime kernel 按 contract 接受或阻断。

## 5. SignalProjection 如何串到固定生命周期

Phase 10 后，风险识别不再决定动态增删 stage。生命周期词汇固定为 `spec -> plan -> tasks -> execute -> ship`；动态性由 staged signal projection 控制。

Signal 不只包括 risk：

```text
semantic
  目标、非目标、歧义、状态语义
domain
  frontend / backend / database / architecture / security / docs / CLI
capability
  需要的 agent、skill、tool、material
risk
  回归风险、不可逆副作用、复杂度、权限边界
evidence
  required evidence、accepted evidence、缺口、hash freshness
validation
  测试 oracle、真实运行、人工 smoke、independent validation
collaboration
  单 agent、多 agent、reviewer、parallel specialist、user checkpoint
diagnostic
  blocker、stale、drift、repair owner、root cause
```

标准链路是：

```text
LLM / Agent 识别语义、领域、能力、风险、证据和验证信号
  -> 写 signal / evidence Artifact
  -> Runtime Adapter 解析为结构化 SignalProjection / Evidence request
  -> Runtime kernel 校验 refs、hash、producer、policy
  -> StageWorkOrder / AgentAssignment / CommandObligation / EvidenceRequirement / Checkpoint
  -> State
  -> status / instructions / doctor / generated entries
```

职责边界：

| 层 | 职责 |
|---|---|
| LLM / Agent | 发现 signal，解释原因，产出结构化 signal/evidence candidate |
| Runtime Adapter | 读取 signal/evidence artifact，校验格式，组装结构化 request |
| Runtime kernel | 校验证据可信度，执行 hard gates / policy，写 runtime projection |
| Lifecycle graph | 只 materialize 固定五阶段 route、legal next actions、work order |
| State | 保存 active graph、current public stage、signal projection、blocked actions、repair target |

Signal 是调度与厚度输入，不是 authority。它可以改变 `spec.md`、`plan.md`、`tasks.md` 的厚度，改变 execute lanes、agent-team、evidence requirement 和 checkpoint strictness；但不能直接推进 lifecycle、扩大 command 权限或替代 accepted selection / handoff / gate。

## 6. 产物位置与事实源

产物位置是已有实现的一部分，由 `.sdd/project.yml` 中的 SDD 与 State 配置承载。当前实现通过以下字段表达：

```yaml
sdd:
  spec_dir: specs/<branch>
  default_branch: master
runtime:
  runtime_store: .sdd/runtime.sqlite
  stage_evidence: .sdd/runs/<branch>/<stage>/*.md
```

当前默认位置：

```text
项目配置：
  .sdd/project.yml

交付语义契约：
  <sdd.spec_dir>/spec.md
  <sdd.spec_dir>/plan.md
  <sdd.spec_dir>/tasks.md

默认展开：
  specs/<branch>/spec.md
  specs/<branch>/plan.md
  specs/<branch>/tasks.md
阶段证据与诊断：
  <runtime.stage_evidence>

默认展开：
  .sdd/runs/<branch>/<stage>/*.md

运行时事实：
  <runtime.runtime_store>

默认展开：
  .sdd/runtime.sqlite

AI host 投影：
  .claude/commands/sdd/*.md
  .claude/skills/sdd/SKILL.md
```

事实源规则：

| 内容 | 当前权威 | 说明 |
|---|---|---|
| workflow truth / gate truth / selection / repair | `.sdd/runtime.sqlite` | State 的物理存储，由 Runtime kernel 写入 |
| semantic contracts | `specs/<branch>/*.md` | 人/AI author 的语义契约，不是可变 State |
| stage evidence | `.sdd/runs/<branch>/<stage>/*.md` | candidate 或 accepted evidence 的 payload/ref 来源 |
| generated host entry | `.claude/commands/sdd/*.md`、`.claude/skills/sdd/SKILL.md` | Host Entry 投影，不拥有 truth |
| historical run files | `.sdd/runs/<run_id>/state.json`、`events.jsonl`、`artifacts/*` | historical / diagnostic，不是当前 workflow authority |
| historical evidence layout | `.sdd/runs/<branchSlug>/evidence/` | historical / attachment / diagnostic，不是当前 primary stage evidence |

底线：**latest Artifact 不等于 accepted truth**。Artifact 必须经过 Runtime Adapter 投影和 Runtime kernel selection / gate，才能进入 handoff、ship 或后续 stage。

## 7. 生命周期 stage 与用户入口

Phase 10 后的用户主生命周期固定为五阶段：

```text
/sdd:spec -> /sdd:plan -> /sdd:tasks -> /sdd:execute -> /sdd:ship
```

内部 runtime lane 与用户入口不是一一对应。当前架构应区分 public stage、execute lane 和 diagnostic helper。

| Public stage | 用户主入口 | Internal material | 说明 |
|---|---|---|---|
| spec | `/sdd`、`/sdd:spec`、`sdd spec close` | `spec` | 创建或刷新 semantic intake、signal、lifecycle authority 和 spec contract |
| plan | `/sdd:plan`、`sdd plan close` | `plan` | 技术方案、能力映射、验证策略和 tasks 输入边界 |
| tasks | `/sdd:tasks`、`sdd tasks close` | `tasks` + verification-design | `tasks.md` 是 execute 的唯一 contract；verification-design 语义并入 typed tasks |
| execute | `/sdd:execute`、`sdd execute ...` | implementation / review / validation / debug / checkpoint / evidence-judgment lanes | implementation、review、validation、debug、checkpoint、evidence-judgment 协作运行 |
| ship | `/sdd:ship`、`sdd ship close` | `ship` | final readiness / release evidence audit |

Diagnostic helper 规则：

- Task-level inspection / evidence judgment helpers are not user-facing lifecycle stages.
- `doctor` is a diagnostic surface, not a lifecycle stage.
- Removed sync repair has left the active happy path; current consistency is handled by accepted evidence, execution lane judgment, truth reconciliation projection, and ship gate.

## 8. 关键架构边界

### 8.1 Host Entry 边界

Host Entry 负责进入语境并触发命令。它可以承载 slash command、CLI、generated command、function-call bridge 等入口索引，但默认只能强制 projection-read-first：先让 Projection Reader/Renderer 读取 Runtime kernel / State，再把 bounded projection 呈现给 LLM / Agent / 用户。Host Entry 不拥有 workflow truth，不直接展示完整 projection，不从 Markdown、目录扫描或聊天上下文推断 next action，也不能自己发明 required command。

### 8.2 LLM 边界

LLM 是开放式智能能力，不是事实权威。LLM 可以识别风险、提出方案、生成代码和解释失败，但不能直接裁决完成、gate、route、ship readiness。

### 8.3 Agent / Stage-manager / Skills 边界

Agent / Stage-manager / Skills 负责候选语义工作和候选证据。Stage-manager 可以组织 stage-local collaboration contract 和 closure proposal，并必须按 projection 调用 required `sdd-cmd`；closure 是否 accepted、handoff/gate 是否推进由 Runtime kernel 裁决，不能由 Agent / subagent 直接拥有。

### 8.4 Runtime Adapter 边界

Runtime Adapter 负责解析 Artifact、登记 evidence、计算 hash、构造 kernel request。它可以拒绝 malformed input，但不能做开放式语义理解、risk/lifecycle/gate 裁决或写 State。

Runtime Adapter 不是 agent，不是 function call，也不是 host adapter。function call 只是触发 CLI/command 的一种方式。

### 8.5 Runtime kernel 边界

Runtime kernel 是结构化裁决内核，只处理结构化 request。它负责 validate、persist、select、route、gate、handoff 和 repair；不 author normal Markdown，不开放式理解自然语言，不替代用户做产品价值判断。

### 8.6 State 边界

State 承载 mutable workflow truth。当前物理存储是 `.sdd/runtime.sqlite`。status、doctor、instructions、stage close、ship、`sdd-cmd` 都必须消费同一 State projection，不能各自推断 truth。

### 8.6.1 Projection Reader/Renderer 边界

Projection Reader/Renderer 是 `sdd instructions`、`sdd status`、`sdd doctor`、`sdd inspect` 等 authority rendering surface 的集合。它只读取 Runtime kernel / State 生成的 projection，并按 host / 用户场景渲染 boundary、accepted context、repair frontier、authorized commands 和 next action。它不能绕过 Runtime kernel 做 selection、gate、handoff 或 repair 裁决。

### 8.7 Artifact 边界

Artifact 承载语义契约、执行产物、候选证据、诊断和投影产物。`release.md` 如存在，应是 ship-stage deliverable / user-authorized artifact，不是 Runtime kernel author 的 gate truth；ship readiness 仍由 State 中的 gate projection 和 accepted evidence 决定。

### 8.8 Config 边界

Config 声明规则、能力边界、host adapter 和 artifact layout，不承载运行时事实。改变物理路径不能改变 artifact role、authority boundary 或 gate policy。

## 9. 后续迭代底线

- 不引入泛化的“Runtime”层；只使用明确组件名：Host Entry、Runtime Adapter、Runtime kernel、State、Artifact、Config。
- 不为了流程完整牺牲 Vibecoding 的速度。
- 不让 LLM 自然语言输出直接变成项目事实。
- 不让 Agent / Skills 静默扩大 scope 或拥有完成权威。
- 不让 Runtime Adapter 创造新语义或绕过 kernel 裁决。
- 不让 Runtime kernel 做开放式语义理解、创作 normal Markdown 或替代用户产品判断。
- 不把 Config 当运行时事实源；Config 定义规则、能力边界和 artifact layout，State 记录事实。
- 不把 latest Artifact 当 accepted truth；Artifact 必须经过 Runtime Adapter 和 Runtime kernel selection / gate。
- 不让 status、doctor、instructions、命令入口各自推断 workflow truth。
- 不把 `sdd-cmd` 降级为自由选择的 `/sdd:*` 命令集合；required command 必须来自 kernel projection / obligation contract。
- 不让 generated commands、`sdd instructions`、status/doctor、CLI help 或 `ai-tools` 发明 required commands 或 next action。
- 不把 Host Entry 当 authority surface；入口只进入语境并强制 projection-read-first。
- 不把 Projection Reader/Renderer 当 truth owner；它只渲染 Runtime kernel / State authority。
- 不把 `register` 当 accepted truth；register 只产生 candidate，authority-write 必须来自 close/gate/handoff accept。
- 不让 Runtime kernel 读取 Markdown 自然语言语义；kernel 只校验 claim 的 refs、hash、producer、contract、review、verification、approval 和 deterministic checks。
- 不恢复 removed sync repair 作为 active stage。
- 不把 `.sdd/runs/<run_id>/artifacts/*` 或 `.sdd/runs/<branchSlug>/evidence/` 作为当前 primary gate evidence。
- 不把实现级 schema、字段、缓存和迁移细节塞回本架构大纲；这些应进入后续专门文档。

## 10. 架构非目标

平台不打算成为：

- Claude Code、Codex、OpenCode、Cursor 等 AI coding host 的替代品；
- 独立 AI IDE；
- 通用 agent OS；
- Temporal 或 LangGraph 这类通用 workflow engine；
- 通用 MCP hub 或插件市场；
- 单纯的配置平台、prompt pack 仓库或产物归档系统；
- 强制每个改动都走最大仪式感的流程框架；
- 让 Runtime kernel 做开放式语义理解的系统；
- 用 kernel 逻辑替代用户产品判断的系统。

## 11. 后续架构方向

未来架构工作应把本文的概念模型拆成更细的文档：

```text
核心概念
静态模块
Config 模型
Artifact layout 模型
Artifact taxonomy
Runtime Adapter 模型
Runtime kernel 模型
State 与事实源模型
Lifecycle graph / stage route 模型
Evidence selection / gate 模型
Truth alignment / reconciliation 模型
Failure / repair 模型
Extension points
Architecture decisions
Contributor map
```

核心原则保持不变：

```text
依托现有 AI coding host。
以 Host Entry / LLM / Agent / Skills / Artifact / Runtime Adapter / Runtime kernel / State / Config 为核心组件。
LLM 和 Agent / Skills 做开放式语义工作。
Artifact 承载语义产物和候选证据。
Runtime Adapter 把 Artifact 和 evidence 转成 kernel request。
Runtime kernel 只做结构化校验、持久化、选择和裁决。
State 承载事实，Config 声明规则和 artifact layout。
保留 Vibecoding 速度。
在质量、恢复和可信完成需要的地方加 harness 控制。
```
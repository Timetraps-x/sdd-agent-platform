# SDD Spec / Plan / Tasks Stage Artifact Depth Research

## 1. Research Context

当前讨论的核心不是单个模板是否足够详细，而是 SDD 三份核心文档 `spec.md -> plan.md -> tasks.md` 是否仍然承担传统软件迭代中“前置确认、设计沉淀、任务拆解”的职责。

用户明确反馈：

- `plan.md` 不该为了成为合约化产物而丧失内容密度和内容深度；
- `spec.md` 和 `tasks.md` 同样如此；
- 这三份文档是后续 `execute` 的执行依据；
- 能前置确认的应尽量前置确认，而不是留给后续 AI 猜测或补齐；
- 如果后续阶段都靠猜测，生成质量会明显下降。

因此，runtime contract 只能作为 gate / guardrail，不能成为 artifact 的内容目标。三份 Markdown artifact 应该是执行承载型语义文档。

## 2. Core Framing

SDD 链路应该是逐层消除猜测：

```text
spec.md  -> 消除需求猜测
plan.md  -> 消除设计猜测
tasks.md -> 消除执行猜测
execute  -> 按依据实施，不重新发明上游语义
```

如果 `execute` 仍然需要猜核心业务规则、代码落点、字段映射、SQL 口径、任务边界或验收证据，那么上游 artifact 的深度就是不够的。

更准确的原则是：

> SDD stage artifacts are execution-bearing semantic documents guarded by runtime contracts, not contract documents with prose attached.

中文表达：

> SDD 三份核心文档是承载执行依据的语义文档，runtime contract 只是护栏，不是文档目标。

## 3. Mapping to Traditional Iteration Flow

### 3.1 Overall Mapping

| SDD Stage | Traditional Iteration Equivalent | Core Question | Guesswork Reduced |
|---|---|---|---|
| `spec.md` | 需求澄清 / PRD / 需求评审 / 验收定义 | 要做什么、为什么、边界是什么、什么算成功 | 需求猜测 |
| `plan.md` | 技术方案 / 详细设计 / 影响面分析 / 风险评审 / 测试策略 | 怎么设计、影响哪里、风险如何控制 | 设计猜测 |
| `tasks.md` | 迭代拆解 / Jira ticket / 开发任务单 / 验收清单 / rollback unit 规划 | 怎么拆成可执行 work units | 执行猜测 |
| `execute` | 编码实现 / 自测 / 修复 / 提交前验证 | 按任务依据完成实现 | 不应重新猜上游 |

传统团队里，很多信息依靠会议、口头上下文、老员工经验、Jira 讨论、代码 review 前置沟通来补齐。SDD 面向 AI 执行时，这些隐性上下文必须进入 `spec.md / plan.md / tasks.md`，或者被显式标记为未决、需确认、需 scout、可安全假设或 defer 到特定阶段。

### 3.2 Alignment to the Three Core Pre-execution Links

从传统软件交付看，`spec.md / plan.md / tasks.md` 应分别对齐三个核心前置环节：

```text
需求评审充分性 -> 技术设计充分性 -> 任务拆解充分性 -> execute
```

这三个环节不是文档名称的映射，而是交付质量的前置责任。每一环都应该把本层能确认的内容确认掉，把不能确认的内容显式路由，避免把不确定性隐形传递给后续 AI。

#### 3.2.1 需求评审充分性 -> `spec.md`

传统迭代中，需求评审不是只确认“要做某功能”，而是确认需求是否足以进入技术设计。对应到 SDD，`spec.md` 应达到 AI-ready PRD / Requirement Review Record 的质量。

`spec.md` 至少要沉淀：

| Traditional review content | SDD `spec.md` content | Why it matters downstream |
|---|---|---|
| 业务目标 | Problem Reframing、真实意图、可观察成功结果 | 避免 plan 把表面请求当成真实问题。 |
| 用户/角色/场景 | Users / Actors、使用路径、触发条件 | 避免 plan/tasks 误判谁使用、何时使用、从哪里进入。 |
| 当前行为与目标行为 | Current behavior、Target behavior、Change Delta | 避免 plan 重新调查“现在是什么、要变成什么”。 |
| 范围与非目标 | In scope、Out of scope、Non-goals、Unchanged behavior | 避免后续 AI 扩 scope 或把非目标做进去。 |
| 业务规则 | 口径、状态含义、默认值、优先级、不变量 | 避免 plan/execute 猜核心业务语义。 |
| 权限/可见性 | 谁可见、谁可操作、权限边界 | 避免技术设计阶段漏权限或误开放入口。 |
| 验收口径 | Acceptance Criteria、Evidence Targets、边界样例 | 避免 tasks/execute 只做功能表面而无法判定正确性。 |
| 未决问题 | Blocking user decision、safe assumption、defer target | 避免不确定性被包装成“后续看情况”。 |

`spec.md` 的充分性判断标准不是“PRD 写得完整”，而是：

- plan 是否能直接基于它做技术设计；
- 是否还有 load-bearing 的业务规则需要 plan/execute 猜；
- 验收是否能被转成验证场景；
- 未决问题是否已经分类并路由。

#### 3.2.2 技术设计充分性 -> `plan.md`

传统迭代中，技术方案 / 详细设计不是抽象策略，而是实现前的工程推演。对应到 SDD，`plan.md` 应达到 AI-ready Technical Design / Detailed Design 的质量。

`plan.md` 至少要沉淀：

| Traditional design content | SDD `plan.md` content | Why it matters downstream |
|---|---|---|
| 现状影响面 | Current Implementation Map：文件、类、接口、表、页面、配置、测试入口 | 避免 tasks/execute 猜改哪里。 |
| 复用与变更策略 | Existing convention、Reuse / Change / Do-not-reuse | 避免生成并行实现或破坏既有风格。 |
| 接口设计 | endpoint/method、request fields、response fields、error/pagination/permission | 避免 execute 临时发明 API 形态。 |
| 数据设计 | table/entity/field、join key、index、migration/backfill、SQL owner | 避免 SQL 口径、字段、join 被猜错。 |
| 状态与流程 | state source、transition、idempotency、partial success、retry | 避免实现阶段错判状态或失败收敛。 |
| 风险控制 | 性能、安全、兼容、并发、数据一致性、UI/UX 风险 | 避免 tasks 拆分漏掉高风险 seam。 |
| 回滚策略 | rollback unit、恢复方式、兼容窗口 | 避免任务拆解撕裂同一回滚单元。 |
| 验证策略 | scenario matrix、expected result、evidence command/check | 避免 validation 只剩“跑测试/页面 smoke”。 |

`plan.md` 的充分性判断标准是：

- tasks 是否能基于它拆出高质量 work units；
- execute 是否还需要重新 scout 核心代码事实；
- 字段/API/SQL/状态/失败/回滚是否已经被工程化表达；
- 验证矩阵是否足以构造真实样例；
- 是否保留了设计 rationale，而不是只有结论。

#### 3.2.3 任务拆解充分性 -> `tasks.md`

传统迭代中，任务拆解不是把方案切成若干标题，而是把技术设计转成可执行、可验收、可回滚的 work units。对应到 SDD，`tasks.md` 应达到 AI-ready Implementation Tickets / Execution Playbook 的质量。

`tasks.md` 至少要沉淀：

| Traditional task content | SDD `tasks.md` content | Why it matters downstream |
|---|---|---|
| 任务目标 | Work-unit goal、why this task exists | 避免 execute 只看到标题不知道意图。 |
| 上游依据 | Spec refs、Plan refs、covered AC/decision/risk | 避免 execute 脱离需求和设计自行发挥。 |
| 修改边界 | Allowed files/modules、forbidden files/modules、creation rules | 避免 execute 扩大修改面。 |
| rollback unit | primary writable ownership、shared rollback rationale | 避免多个任务撕裂同一回滚单元。 |
| 依赖与顺序 | dependency rationale、unlock condition、parallel safety | 避免错误并行或先后顺序颠倒。 |
| 完成标准 | Completion evidence、observable result、acceptance mapping | 避免“代码写了”但无法判断是否完成。 |
| 验证方式 | command / SQL / UI / manual check + expected result | 避免 validation 只有命令没有判定标准。 |
| 失败路由 | failureRoute: spec / plan / tasks / execute | 避免 execute 遇到缺口时继续猜或乱补。 |

`tasks.md` 的充分性判断标准是：

- execute agent 是否能不重新读完整 spec/plan 也理解当前任务；
- 每个 task 是否有足够上下文、边界、证据和失败路由；
- validation task 是否能判断 pass/fail 和失败归因；
- 多任务是否按 rollback unit、依赖解锁点和验证闭环拆分，而不是机械按文件拆分。

#### 3.2.4 Three-link Handoff Standard

三个前置环节之间的 handoff 标准应从“文档存在”升级为“下游不再猜测”：

| Handoff | Required condition | Weak handoff symptom |
|---|---|---|
| `spec.md -> plan.md` | 业务目标、边界、规则、验收、未决问题已清楚 | plan 需要重新解释需求或猜业务规则。 |
| `plan.md -> tasks.md` | 代码事实、技术设计、字段/API/SQL、状态/失败/验证策略已清楚 | tasks 只能拆成泛泛的后端/前端/验证任务。 |
| `tasks.md -> execute` | work unit 上下文、修改边界、rollback、completion evidence、validation、failure route 已清楚 | execute 需要自己决定改哪里、怎么做、怎么算完成。 |

因此，后续对齐传统软件交付时，不应只更新三个模板，而应分别建立：

```text
需求评审充分性 rubric
技术设计充分性 rubric
任务拆解充分性 rubric
```

这三个 rubric 才是 `spec / plan / tasks` artifact depth 的真正评价标准。

## 4. Spec Stage Analysis

### 4.1 Traditional Role

`spec stage` 对应传统流程中的：

- 需求澄清；
- 需求评审；
- PRD / 需求规格说明；
- 用户故事与验收标准；
- 业务规则确认；
- 范围与非目标确认；
- 跨角色 alignment。

它的目标不是记录“用户说了什么”，而是沉淀“需求评审后足以进入技术设计的业务语义”。

### 4.2 What `spec.md` Should Carry

`spec.md` 应承担：

1. **Problem Reframing / Intent Discovery**
   - 表面请求；
   - 真实问题；
   - 用户/业务意图；
   - 可观察成功结果。

2. **Change Delta**
   - 当前行为；
   - 目标行为；
   - 改变什么；
   - 保持什么不变。

3. **Scope / Non-goals / Invariants**
   - in scope；
   - out of scope；
   - 不变量；
   - 不允许后续阶段扩展的范围。

4. **Domain Rules**
   - 业务口径；
   - 状态定义；
   - 默认规则；
   - 权限 / 可见性；
   - 数据含义；
   - 冲突规则优先级。

5. **Acceptance Criteria / Evidence Targets**
   - 每条验收能被 plan/tasks/execute 转化为验证；
   - 包含正常、异常、边界、回归风险；
   - 说明什么证据能证明验收通过。

6. **Ambiguity Ledger**
   - 已通过 scout 确认；
   - 需要用户决策；
   - 可安全假设；
   - defer 到 plan；
   - defer 到 tasks；
   - defer 到 execute-time verification。

### 4.3 What `spec.md` Should Not Carry

`spec.md` 不应承担：

- 具体代码文件修改；
- 详细 SQL；
- 任务拆分；
- execution wave；
- 实现步骤；
- runtime projection 状态；
- subagent trace。

### 4.4 Spec Stage Improvement Direction

可落地流程：

```text
spec-manager
  -> 建立 surface request / reframed problem / change delta
  -> 识别不确定性

scout
  -> 调查可调查事实
  -> 输出 evidence / inference / remaining uncertainty

spec-manager
  -> 合成高密度 spec.md
  -> 确认能确认的内容
  -> 显式路由不能确认的内容

spec-reviewer
  -> 检查 plan 是否还需要猜业务语义
  -> 检查验收是否可验证
  -> 检查是否泄漏 plan/tasks/implementation
```

Spec close 不应只检查章节，而应判断是否 `too-thin-for-plan`。如果 plan 仍需重新发明业务目标、边界、规则或验收，spec 不应 close。

## 5. Plan Stage Analysis

### 5.1 Traditional Role

`plan stage` 对应传统流程中的：

- 技术方案；
- 详细设计；
- 影响面分析；
- API / DTO / schema 设计；
- 数据模型 / SQL / migration 设计；
- 状态机 / 并发 / 事务 / 幂等设计；
- 风险评审；
- 验证策略；
- 上线与回滚方案。

它不是技术摘要，而是 spec 到 tasks 之间的工程设计卷宗。

### 5.2 What `plan.md` Should Carry

`plan.md` 应承担：

1. **Current Implementation Map**
   - 具体 controller / service / mapper / entity / JSP / JS / config / test；
   - 当前行为；
   - 可复用约定；
   - 不能复用的旧逻辑；
   - scout gap。

2. **Target Design Overview**
   - 选择的技术策略；
   - 为什么这样设计；
   - 与 accepted spec 的映射；
   - 关键 tradeoff。

3. **API / DTO / Field / SQL Mapping**
   - API surface；
   - request fields；
   - response fields；
   - source tables / fields；
   - join keys；
   - mapper ownership；
   - pagination / error / permission behavior。

4. **State / Data / Failure / Rollback Model**
   - 状态来源；
   - 状态派生；
   - 状态转换；
   - 失败场景；
   - 幂等 / 重试 / 并发；
   - 回滚策略；
   - partial success 意义。

5. **Scenario Validation Matrix**
   - 业务样例；
   - 输入数据形态；
   - 期望 API / UI / SQL 结果；
   - 自动 / 手工 / SQL / 浏览器证据；
   - 该证据证明什么、不证明什么。

6. **Task-stage Constraints**
   - 拆分约束；
   - rollback unit；
   - 风险 seams；
   - 不得扩展的范围；
   - 必须覆盖的验证。

### 5.3 What `plan.md` Should Not Carry

`plan.md` 不应承担：

- task IDs；
- execution waves；
- `sdd-task` blocks；
- 逐任务 checklist；
- 实际执行证据；
- runtime gate metadata。

### 5.4 Plan Stage Improvement Direction

可落地流程：

```text
plan-manager
  -> 读取 accepted spec
  -> 建立 plan skeleton
  -> 判断需要哪些 scout domains

plan-scout
  -> 输出 surface inventory
  -> 输出 convention inventory
  -> 输出 data model inventory
  -> 输出 risk seam inventory

plan-manager
  -> 将 scout evidence 转为 plan.md 设计事实
  -> 写字段/API/SQL/状态/失败/验证矩阵

plan-review-agent
  -> 按 0.3.0 depth rubric 审查
  -> 判断 tasks/execute 是否还需要猜
```

Plan close 不应只看 `ready_for_tasks: true`，而应检查 code fact grounding、field/API/SQL mapping、state/data/failure depth、scenario validation matrix 和 task-stage usability。

## 6. Tasks Stage Analysis

### 6.1 Traditional Role

`tasks stage` 对应传统流程中的：

- sprint backlog decomposition；
- Jira / Linear ticket 编写；
- 开发任务拆解；
- 验收 checklist；
- 代码 review slice 设计；
- validation task 设计；
- rollback unit 划分；
- 执行顺序规划。

它不是任务清单，而是 AI-ready implementation tickets / execution playbook。

### 6.2 What `tasks.md` Should Carry

每个 work unit 应承担：

1. **Upstream Trace**
   - 对应 spec requirements；
   - 对应 acceptance criteria；
   - 对应 plan section；
   - 为什么这个 task 存在。

2. **Work-unit Context**
   - 当前任务要解决什么；
   - 与上游设计的关系；
   - 关键业务/技术注意事项。

3. **Modification Boundary**
   - 允许修改哪些文件/模块；
   - 禁止修改哪些文件/模块；
   - 可创建哪些新文件；
   - 不能扩展哪些 scope。

4. **Rollback Unit**
   - 当前任务属于哪个 rollback boundary；
   - 是否和其他任务共享 rollback unit；
   - 若共享，依赖和顺序为何合理。

5. **Completion Evidence**
   - 完成后可观察结果；
   - API/UI/SQL/文件/测试证据；
   - 什么算完成，什么不算完成。

6. **Validation**
   - 命令；
   - SQL check；
   - 浏览器 smoke；
   - 手工验证；
   - expected result；
   - failure diagnosis。

7. **Failure Route**
   - 业务规则不清：回 spec；
   - 技术设计缺口：回 plan；
   - 任务边界冲突：回 tasks；
   - 实现 bug：留在 execute 修复。

### 6.3 What `tasks.md` Should Not Carry

`tasks.md` 不应承担：

- 重新解释完整 spec；
- 重新设计 plan；
- 生成具体代码 diff；
- 记录实际执行结果；
- 临时扩展需求；
- 将一个 rollback unit 无理由拆散；
- 用 validation task 替代 implementation task 的 completion evidence。

### 6.4 Tasks Stage Improvement Direction

可落地流程：

```text
tasks-manager
  -> 读取 accepted spec + accepted plan
  -> 建立 coverage map
     requirements / AC / plan decisions / risks / non-goals

task-slicer
  -> 按 rollback unit、dependency unlock、validation closure 拆任务
  -> 不按文件机械拆

tasks-manager
  -> 生成 tasks.md
  -> 每个 task 带 context / boundary / rollback / evidence / validation / failure route

task-review-agent
  -> 检查 execute 是否还需要猜
  -> 检查 AC 是否有实现 + 验证覆盖
  -> 检查 rollback unit 是否被撕裂
  -> 检查 validation 是否能判断失败归因
```

Tasks close 应阻断薄任务：只有 metadata 无正文上下文、只有 affected files 无修改边界、有 validation 命令无 expected result、open execution questions 未路由、多个任务争抢同一 rollback unit 无依赖理由。

## 7. Shared Mechanisms Across Three Stages

### 7.1 Downstream Guesswork Check

每个 stage close 前统一检查：

```text
下一阶段还需要猜什么？
```

| Guess Type | Owner Stage |
|---|---|
| business intent guess | spec |
| scope / non-goal guess | spec |
| domain rule guess | spec |
| code ownership guess | plan |
| field/API/SQL guess | plan |
| state/failure/rollback guess | plan |
| work boundary guess | tasks |
| validation evidence guess | tasks |
| failure routing guess | tasks |

Load-bearing guess 仍存在时，不应 close。

### 7.2 Forward Confirmation Ledger

三份文档都可以包含轻量 ledger：

```md
## Forward Confirmation Ledger

| Item | Confirmed at | Evidence / Basis | Downstream impact | If unresolved |
|---|---|---|---|---|
```

这不是合约表，而是显式记录哪些内容已经前置确认，哪些不能隐形传给后续阶段。

### 7.3 Uncertainty Routing

不确定内容必须显式分类：

- `blocking_user_decision`
- `needs_scout`
- `safe_assumption`
- `defer_to_plan`
- `defer_to_tasks`
- `defer_to_execute_verification`
- `non_goal`

禁止使用模糊表达：

- 后续看情况；
- 实现时决定；
- AI 根据实际情况处理；
- 视具体情况而定。

### 7.4 Anti-流水账 Principle: Reasoned Artifact Depth

内容密度不等于内容深度。SDD artifact 变厚之后仍可能失败：它可能只是记录了更多文件、字段、接口、任务和验证命令，却没有形成判断、推理、约束和可执行决策。这类“高密度流水账”与“薄合约”一样危险，因为 execute 仍然需要自己判断哪些事实重要、为什么这样设计、如何验证正确性。

真正的 artifact depth 来自显式推理链：

```text
fact -> implication -> decision -> validation / failure route
```

也就是说，文档不能只记录“看到了什么”，还必须说明：

- 这个事实意味着什么；
- 它改变了哪个业务、设计或执行决策；
- 这个决策约束了后续哪个 stage；
- 哪个验证或失败路由能证明/修正它。

#### 7.4.1 流水账症状

| Symptom | Example | Why it is shallow |
|---|---|---|
| Orphan fact | 列出 `UpmsRenewReportController`，但不说明复用什么、不复用什么 | 事实没有服务判断或决策。 |
| Unsupported decision | 决定新增 `SalesReportService`，但没有现有服务/边界依据 | 决策没有事实、约束或假设支撑。 |
| Unvalidated rule | 写 `orderState in (4,7)` 是成功续费，但没有验证样例 | 规则无法被 execute 证明。 |
| Unrouted risk | 写 join 放大风险，但没有 SQL 设计约束、任务约束或验证 | 风险没有改变设计或执行。 |
| Checklist task | `T1 后端接口 / T2 前端页面 / T3 验证` | 任务没有边界、完成证据和失败路由。 |

#### 7.4.2 Stage-specific Reasoning Chains

`spec.md` 的深度链：

```text
user request
  -> reframed problem
  -> domain rule / scope boundary
  -> acceptance criterion
  -> evidence target
```

如果缺少 problem reframing、domain rule 或 evidence target，spec 就会退化为需求清单。

`plan.md` 的深度链：

```text
code/data fact
  -> design implication
  -> technical decision
  -> risk control
  -> validation scenario
```

如果只有代码事实和接口清单，没有 implication / decision / risk control，plan 就会退化为技术流水账。

`tasks.md` 的深度链：

```text
plan decision
  -> work-unit boundary
  -> dependency / rollback rationale
  -> completion evidence
  -> failure route
```

如果只有 task title、affected files 和 validation command，tasks 就会退化为任务清单。

#### 7.4.3 Anti-流水账 Rubric

后续 depth rubric 不应只检查“有没有章节/表格/字段”，而应检查推理链是否闭合：

| Shallow check | Deep check |
|---|---|
| 是否列出文件 | 是否说明这些文件为什么是落点，哪些可复用、哪些不能复用。 |
| 是否列出字段 | 是否说明字段语义、来源、映射、冲突和错误使用后果。 |
| 是否列出接口 | 是否说明接口边界、职责分工、错误/分页/权限约定。 |
| 是否列出风险 | 是否说明风险如何改变设计、任务边界或验证策略。 |
| 是否列出验证 | 是否说明验证证明哪个规则，不能证明什么。 |
| 是否列出任务 | 是否说明任务为什么这样拆、边界是什么、失败回哪层。 |

三条基础规则：

1. Every important fact must feed a judgment or decision.
2. Every important decision must cite facts, constraints, or accepted assumptions.
3. Every important rule or risk must connect to validation or failure routing.

中文化为：

1. 每个重要事实必须服务于判断或决策；
2. 每个重要决策必须有事实、约束或已接受假设支撑；
3. 每个重要规则或风险必须连接到验证或失败路由。

#### 7.4.4 Implementation Implication

这会影响后续实现方案：`artifact-depth` 不应只做 section/table lint，而应尽量检查 reasoning chain。第一版可以采用半结构化规则：

- spec 检查 `Problem -> Rule/Boundary -> AC -> Evidence`；
- plan 检查 `Code/Data Fact -> Decision -> Risk Control -> Validation`；
- tasks 检查 `Plan Decision -> Task Boundary -> Completion Evidence -> Failure Route`。

即使 deterministic lint 不能完全理解语义，也应优先识别 orphan facts、unsupported decisions、unvalidated rules、unrouted risks 和 checklist tasks。这样才能防止从“薄 contract”滑向“厚流水账”。
### 7.5 Reviewer Role

Reviewer 不应主要审格式，而应审下一阶段可用性：

> 如果我是下一阶段 agent，我是否还需要猜 load-bearing 决策？

Reviewer 输出应包含：

- blocking fixes；
- downstream guesswork；
- section-level depth gaps；
- readiness judgment。

## 8. Implementation Direction for Later Alignment

后续对齐建议分阶段进行：

1. **Stage artifact doctrine**
   - 更新 `docs/stage/spec.md`、`docs/stage/plan.md`、`docs/stage/tasks.md`；
   - 明确 contract 是 guardrail，artifact 是 execution basis；
   - 写入 downstream guesswork taxonomy。

2. **Agent contract alignment**
   - 更新 `spec-manager / scout / spec-reviewer`；
   - 更新 `plan-manager / plan-scout / plan-review-agent`；
   - 更新 `tasks-manager / task-slicer / task-review-agent`。

3. **Template enrichment without contract-thinning**
   - 每个 section 给出最低内容单元；
   - 避免把文档变成表单；
   - 保留 prose、rationale、examples、constraints。

4. **Semantic lint + reviewer rubric**
   - deterministic lint 检查空洞章节、模板残留、未路由 open questions、无依据 `None`、缺少 expected result；
   - reviewer rubric 检查下游是否仍需猜测。

5. **Golden validation against 0.3.0 quality**
   - 准备 good / thin / borderline spec-plan-tasks 样本；
   - 用 0.3.0 高质量文档作为 benchmark；
   - 验证好文档能过、薄文档被拒、边界文档给出可修复原因。

## 9. Open Alignment Questions

后续正式对齐前，需要确认：

1. 是否将 `spec.md / plan.md / tasks.md` 定义为 `execution-bearing semantic artifacts`，并把 runtime contract 明确降级为 guardrail？
2. 是否允许 close gate 因“文档太薄、下游仍需猜测”而拒绝，即使结构字段完整？
3. 是否把 reviewer 从格式审查改为 downstream usability review？
4. 是否用 0.3.0 的高质量 plan/spec/tasks 文档作为 golden benchmark？
5. 是否接受 plan/tasks 阶段 token 成本上升，以换取 execute 质量和返工率下降？

## 10. Provisional Conclusion

从传统迭代流程看，当前 SDD 三份核心文档的正确定位应是：

```text
spec.md  = AI-ready PRD / Requirement Review Record
plan.md  = AI-ready Technical Design / Detailed Design
tasks.md = AI-ready Implementation Tickets / Execution Playbook
```

它们不应退化为 runtime contract documents。三份文档必须一环套一环地前置确认、显式路由不确定性、减少下游猜测。后续改造的重点不是继续给 contract 加字段，而是重新对齐传统软件交付中的三个充分性：

```text
需求评审充分性
技术设计充分性
任务拆解充分性
```

只有这三个充分，`execute` 才能稳定按依据实施，而不是重新猜测和重新设计。

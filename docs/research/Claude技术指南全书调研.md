# 《Claude 技术指南》全书调研

## 1. 调研目标

本次调研以整本《Claude 技术指南》为范围，不再局限于某一章。目标不是做逐页摘抄，而是从“建设自建 SDD + subagent workflow 平台”的视角回答四个问题：

1. 全书提供了哪些可复用的能力分层与方法论主线。
2. 哪些内容适合沉淀为本项目的平台级 contract、runtime、agent role、tool policy、artifact 与 governance 机制。
3. 哪些内容只是 Claude 使用教程、产品导览或场景示例，不应直接上升为平台设计结论。
4. 这本书对本项目后续 phase 路线，尤其是 Phase 2~Phase 10 的哪些方向提供了外部支撑。

本次覆盖的章节边界包括：

- 第一部分：基础篇
  - 第一章 认识 Claude
  - 第二章 提示工程核心技术
- 第二部分：工具篇
  - 第三章 工具
  - 第四章 MCP 模型上下文协议
  - 第五章 Computer Use 计算机操控
- 第三部分：进阶篇
  - 第六章 Skills 技能系统
  - 第七章 Agentic Coding 与 Claude Code
  - 第八章 Agent 架构设计
- 第四部分：实战篇
  - 第九章 企业级应用案例
  - 第十章 成本优化与性能调优
  - 第十一章 安全与伦理
- 第五部分：进阶能力
  - 第十三章 进阶能力：Claude 前沿特性与上下文工程
- 附录总览

补充说明：

- 第九章已经单独形成深挖文档：`docs/research/Claude实践第九章企业级应用案例调研.md`
- 本文负责全书视角的能力地图、主线归纳与平台转译。

## 2. 全书总结构：它其实在讲什么

如果把这本书按“平台建设”而不是“阅读顺序”重组，它讲的是一条很清晰的路线：

```text
认知 Claude
  -> 学会稳定表达任务
  -> 让模型接工具 / 接外部世界 / 接 GUI
  -> 把能力封装成 skills / coding workflow / agents
  -> 落到企业场景
  -> 再处理成本、风险、安全、上下文管理
```

换句话说，这不是一本单纯的“提示词书”，也不是一本只讲 API 的手册，而更像一套 Claude 生态的能力分层说明书：

| 层 | 章节 | 关注点 |
|---|---|---|
| 认知层 | 第 1 章 | 模型家族、能力边界、选型意识 |
| 表达层 | 第 2 章 | prompt、系统提示、结构化输入输出 |
| 接入层 | 第 3~5 章 | tool use、MCP、Computer Use |
| 封装编排层 | 第 6~8 章 | skills、agentic coding、agent architecture |
| 场景落地层 | 第 9 章 | 企业工作流案例 |
| 生产化层 | 第 10~11 章 | 成本、性能、安全、伦理、审计 |
| 系统深化层 | 第 13 章 | 上下文工程、长对话、前沿能力 |
| 参考层 | 附录 | API/FAQ/成本/竞品/快变事实索引 |

从本项目角度看，这个结构非常有价值，因为它天然对应了我们正在做的几条主线：

- lifecycle / stage / workflow
- tool / adapter / plugin / external skill projection
- runtime / context / memory / artifacts
- governance / doctor / validation / risk gate

## 3. 第一部分：基础篇

## 3.1 第一章《认识 Claude》：先建立能力地图，不要一上来就写 prompt

这一章最重要的判断，不是介绍 Claude 有多强，而是提醒读者：**Claude 是模型家族，不是一个静态聊天产品。**

这一章最值得保留的判断框架是“三类失败原因”：

1. 模型选错。
2. 能力认知不足。
3. 提示或上下文不足。

这三类失败归因，对本项目特别有价值，因为它几乎可以直接转成 runtime 诊断分类：

- route/mode 问题：该不该换模型、换运行路径。
- capability wiring 问题：工具、MCP、Computer Use、skill 是否没接上。
- context/prompt 问题：上下文不够、结构不清、边界没定义。

### 对本项目的启发

1. **模型路由应成为平台能力。**
   - 不要把模型选择永远留给用户手工决定。
   - 可以按 direct / compact / full / research profile 进一步决定默认模型强度。

2. **失败分类要比“任务失败”更细。**
   - 本书给出的“三分法”适合转译成诊断维度。

3. **平台 onboarding 要先教任务分流，而不是先教复杂指令。**
   - 这与本项目的 lifecycle decision 完全一致。

### 不应过度抽象的点

- 本章不是接口手册，不能从中推出具体模型价格、窗口、实现细节。
- 它提供的是认知框架，不是落地 contract。

## 3.2 第二章《提示工程核心技术》：prompt 是底座，但不是全部

第二章的核心价值是把“怎么说”系统化：

- 清晰表达
- 背景说明
- 结构化指令
- 系统提示词
- 少样本示例
- 分步推理
- 输出约束
- 迭代调试

这章最重要的可迁移原则不是某个写法，而是：

```text
把模型当成一个聪明但不懂你上下文的新同事。
```

### 对本项目的启发

1. **系统提示词可视为 agent 的操作规程。**
   - 与其说是 prompt，不如说是 role contract + behavior policy。

2. **结构化输入输出是 runtime contract 的前身。**
   - 书里用 XML/格式约束；平台里应进一步沉淀为 schema、artifact、field-level contract。

3. **“怎样才算做好”应显式化。**
   - 这与 spec / task / validation criteria 是同一件事。

### 与本项目边界的关系

本章重要，但不能被误用成“平台只要有 prompt 模板就够了”。它提供的是表达层，不是 workflow、tool、memory、runtime 的替代品。

## 4. 第二部分：工具篇

第二部分决定了 Claude 是否只是“会回答”，还是能真正“做事”。对本项目来说，这是最接近 runtime/adapter 的一层。

## 4.1 第三章《工具》：从能力缺口反推工具体系

第三章首页就给出一条很实用的主线：**先看模型的天然限制，再决定引入哪些工具。**

它提供的不是某个具体 API，而是 Tool Use 的能力分层意识：

- 工具定义/schema
- 调用结果处理
- 多工具编排
- 程序化调用
- 大型工具库管理 / 工具搜索
- 结构化输出

### 对本项目的启发

1. **不要先堆工具，要先识别能力缺口。**
   - 这和我们强调的 signal/risk/capability 导向一致。

2. **工具体系应分层，而不是一层“函数列表”。**
   - 定义层：schema / metadata
   - 执行层：call / result
   - 编排层：multi-tool workflow
   - 管理层：registry / search / allowlist
   - 输出层：structured result

3. **工具搜索值得做平台能力。**
   - 当外部 skill/plugin/tool 增长后，不可能每个 agent 静态绑定全部能力。

4. **structured output 不该只是 prompt 技巧。**
   - 应进入 runtime contract。

### 对当前项目的直接映射

- tool registry
- tool risk metadata
- projection adapter
- structured output contract
- skill/plugin/tool 检索与路由

## 4.2 第四章《MCP 模型上下文协议》：统一外部能力接入层

这一章把 MCP 定位为连接外部资源与工具的标准接口，类似“Claude 连接外部世界的 USB-C”。

从平台视角看，它最重要的不是某个具体 server，而是以下思路：

- 文件、数据库、第三方服务、自定义工具，都可以统一纳入接入层治理。
- Claude / Claude Code / 桌面入口都可以通过同一协议消费能力。

### 对本项目的启发

1. **接入层标准化非常关键。**
   - 平台不应为每类外部系统散落写死一套逻辑。

2. **MCP 是 connector / adapter 思想的强外部证据。**
   - 这支持我们做 AI tool adapter、instruction API、runtime projection，而不是只做 markdown 工作流。

3. **subagent 共享统一工具接入协议，比各自私有工具集更可控。**

### 需要注意的边界

- MCP 是接入层，不是 workflow engine。
- 它不能替代生命周期决策、阶段 gate、validation contract。

## 4.3 第五章《Computer Use》：GUI 是 API 不足时的补充执行层

这一章把 Computer Use 定义为让模型在图形界面层做“截图—识别—行动”闭环。

从本项目角度看，它的真正价值不是“能点鼠标”，而是：

- 证明 agent execution 不一定只能靠 API。
- 旧系统、封闭系统、人工页面都可以被纳入执行面。
- 但这必须以沙箱、安全隔离为前提。

### 对本项目的启发

1. **GUI execution 是独立能力层。**
   - 可作为 tool / API 缺失时的补充路径。

2. **适合异步、长任务、可产出截图/轨迹的验证或执行任务。**
   - 对应我们后续的 background run / artifact archive / query/status。

3. **默认安全隔离必须前置。**
   - Computer Use 本身就是高风险 side-effect surface。

### 不应误抽象的点

- 它不是通用 RPA 平台替代品。
- 不能据此推导完整恢复机制、并发模型或权限模型。

## 5. 第三部分：进阶篇

第三部分解决的是：当模型会用工具之后，如何把能力进一步封装成稳定可复用的工作流单元。

## 5.1 第六章《Skills 技能系统》：能力包而不是单条 prompt

这一章把 Skill 定义为包含：

- 指令
- 脚本
- 资源

的文件夹，并强调：

- 自动发现并应用
- 可复用
- 可组合

### 对本项目的启发

1. **能力单元应是“工作流能力包”，而不是单 prompt。**
   - 这与我们当前做 `/sdd`、generated skills/commands、external skill import 的方向直接对齐。

2. **自动发现机制很重要。**
   - 用户不应每次手工指定所有能力；平台要支持 context-aware routing。

3. **内置能力 + 自定义能力双轨制值得保留。**
   - 本项目同样需要 SDD-managed entries 与 user/project 自定义能力共存。

4. **组合性是核心，不是附加项。**
   - 这支持 agent team / stage-manager / workflow composition 方向。

### 不应误抽象的点

- Skills 本身不等于 subagent runtime。
- 目录级页面未说明权限、观测、版本治理细节，不能直接照搬实现。

## 5.2 第七章《Agentic Coding 与 Claude Code》：把 AI 放进完整软件任务闭环

这一章的主张很明确：Claude 不是代码补全工具，而是能参与完整开发任务闭环的编程代理。闭环大致是：

```text
理解代码库
  -> 读写文件
  -> 运行测试/验证
  -> 根据反馈修复
  -> 纳入版本流程
```

### 对本项目的启发

1. **任务闭环比代码生成更重要。**
   - 这和我们强调 do/test/verify orchestration 完全同向。

2. **验证必须是默认路径，而不是附加行为。**
   - 实现 agent 与验证 agent 的分层是合理的。

3. **需要多入口一致性。**
   - CLI、SDK、IDE、routine/cowork 等入口启发我们做 host-neutral projection，而不是绑定单一宿主。

4. **project-level context 是一等上下文。**
   - 代码库理解、文件、测试、git 都是 runtime context 的组成部分。

### 不应误抽象的点

- 这一章并没有自动证明任何特定 git 策略、sandbox 策略、subagent 协议就是最优。
- 但它确实证明“验证在工程型 agent 中不可缺席”。

## 5.3 第八章《Agent 架构设计》：LLM + 工具 + 记忆 + 规划

这一章首页给出的四件套非常重要：

- LLM
- 工具
- 记忆
- 规划

这几乎可以作为本项目 runtime 总抽象的外部支撑。

### 对本项目的启发

1. **统一总抽象比零散 feature 更重要。**
   - runtime kernel 可以围绕 reasoning / planning / memory / execution 组织。

2. **subagent 更适合作为职责单元，而不是“多人格 prompt”。**
   - planner / retriever / executor / reviewer / summarizer / verifier 这样的分工更稳。

3. **记忆是系统能力，不只是 prompt 技巧。**
   - 这与我们把 mutable runtime state 放 SQLite、semantic contract 放 Markdown 的方向一致。

4. **反馈回路必须内建。**
   - “根据结果调整策略”对应 gap、replan、debugger once、validator feedback 等机制。

### 不应误抽象的点

- 本章首页未定义具体状态机、通信协议、恢复算法；不能把它当成熟 blueprint。
- 但它足够支持“平台不应只是 prompt OS，而应是有记忆、规划、执行、反馈的 runtime”。

## 6. 第四部分：实战篇

第四部分负责把能力层落到企业工作流里。这一部分与本项目的相关性很高，因为本项目本质上也在做“如何把 AI 能力稳定接入真实工作流”。

## 6.1 第九章《企业级应用案例》：工作流平台化的最强证据

第九章已单独深挖，这里只保留总判断。

四个案例分别对应：

- 客服：状态机 + tool risk + handoff
- 文档处理/知识库：schema-first + citation + confidence routing
- 数据分析：execution + self-correction + event trigger + report artifact
- QA：deterministic gate vs semantic judge + review/verify layering + async validation

### 对本项目的总启发

- 企业级 AI 平台真正核心不是“会回答”，而是“如何在有状态、有工具、有风险、有工件的工作流里稳定协作”。

这与本项目方向高度重合：

- state/events
- checkpoint/gap/liveness
- canonical artifact
- validation layering
- risk-aware tool execution

## 6.2 第十章《成本优化与性能调优》：成本是架构问题，不是报表问题

第十章的核心杠杆非常清楚：

- token 计费
- prompt caching
- 上下文窗口管理
- 模型选择与成本权衡

### 对本项目的启发

1. **成本优化应前置到架构层。**
   - 这与我们已有的 frontloaded performance/token 反馈记忆完全一致。

2. **固定前缀值得缓存。**
   - 项目规则、阶段模板、角色说明、输出 contract 等，都天然适合 prompt caching。

3. **上下文是预算，而不是无限历史。**
   - 这支持摘要化、分层记忆、subagent scoped context。

4. **模型分层要内建。**
   - extract/classify/rewrite 用轻量模型；plan/synthesize/hard reasoning 再上强模型。

### 不应误抽象的点

- 本章首页没给并发、缓存失效、预算算法的具体机制。
- 但它足以证明成本不是“最后统计”，而是“前置设计”。

## 6.3 第十一章《安全与伦理》：从原则到护栏、数据、攻防、审计

第十一章的目录级结构已经很完整：

- 宪法式 AI
- 安全护栏
- 数据隐私与合规
- 负责任应用
- 对抗性攻击与防御
- 企业级审计

### 对本项目的启发

1. **安全原则应前置为平台约束，而不是事后补丁。**
2. **护栏要覆盖整个编排链路，不只覆盖最终回复。**
   - 包括任务拆解、subagent 上下文传递、工具执行、人工接管。
3. **数据分级治理要内建。**
   - 不同 artifact、memory、run log、context snapshot 不应同级处理。
4. **对抗面比单体 chat 更广。**
   - 主会话、subagent、tool return、MCP resource、外部 skill 都可能形成注入面。
5. **企业级审计是平台化分水岭。**
   - 谁调用了什么、为什么被拒绝、何时升级人工、用了哪些证据，都应可回溯。

### 与本项目的直接映射

- doctor / drift / policy
- tool permissions
- artifact boundary
- authority root cause classification
- runtime audit trail

## 7. 第五部分：进阶能力

## 7.1 第十三章《前沿特性与上下文工程》：从 prompt engineering 走向 context engineering

这章是全书对本项目最有系统设计价值的一章之一。

它最重要的范式转换是：

```text
不是继续问“怎么说”；
而是转向问“给什么”。
```

页面中给出的上下文工程四大策略是：

- 写入
- 选择
- 压缩
- 隔离

同时，它对长对话管理给出一个非常关键的判断：

- 长对话管理不是模型内建“无限记忆”，而是应用层工程模式。
- 真正长期保存发生在应用侧；每次请求应按需把相关证据重新装配回上下文。

### 对本项目的启发

1. **平台核心应是上下文编排器，而不是 prompt 拼接器。**
2. **长期状态必须应用侧持有。**
   - 这与我们对 SQLite runtime state / markdown semantic contract 的分工高度一致。
3. **分叉与线程隔离非常关键。**
   - 这直接支持 subagent 独立上下文、主会话汇总结论的模式。
4. **成本控制要嵌入上下文工程。**
   - summary、retrieve、cache、scope 都是 runtime 的核心，而不是优化补丁。
5. **可解释性研究更适合作为行为诊断参考层。**
   - 用于观测 agent 行为偏移，而不是拟人化地解释模型。

### 对本项目的意义

这章几乎为我们最近反复确认的几条路线提供了系统性外部论据：

- subagent-first context control
- mutable state 在应用层
- scope isolation
- context compaction/summarization
- token-aware orchestration

## 8. 附录：把快变事实与方法论分开

附录总览最有价值的地方，在于它提醒读者：有些内容属于方法论，有些内容属于“快变事实索引”。

附录覆盖：

- API 参考
- FAQ
- 术语表
- 资源清单
- 定价与成本参考
- Claude 与竞品对比
- 快变事实核验表

### 对本项目的启发

1. **要把稳定 contract 与快变事实分开存放。**
   - 这一点对 instruction API、doctor、adapter projection 很重要。

2. **快变信息应具备核验机制。**
   - 价格、模型 availability、能力边界、外部 skill/adapter 状态都可能快速变化。

3. **参考索引不应被误写成平台方法论。**
   - 这提醒我们不要把附录类材料硬上升为架构结论。

## 9. 贯穿全书的真正主线

把全书合起来看，可以提炼出七条真正值得平台化的主线。

### 9.1 先选对模型，再谈技巧

第一章与第十章反复强调：模型选型是第一性问题。本项目不应把模型选择留给用户纯手工决策，而应结合：

- lifecycle decision
- task type
- risk level
- context size
- validation depth

做默认路由。

### 9.2 prompt 重要，但 context 更重要

第二章解决表达，十三章解决上下文管理。两者合起来的结论是：

- prompt 是任务说明层
- context engineering 是系统稳定层

平台真正应做的是后者。

### 9.3 外部能力接入必须标准化

第三、四、五章共同说明：

- Tool Use
- MCP
- Computer Use

分别覆盖 API、协议接入、GUI 操作三个执行面。平台不应只做其中之一。

### 9.4 可复用能力应包成 workflow capability，而不是长 prompt

第六章与第七章共同支持：

- skills/commands/automation routines
- coding workflow
- reusable capability packs

这与我们坚持不做“大 prompt 工程”完全同向。

### 9.5 agent 系统的核心不是“多角色”，而是规划、记忆、执行、反馈

第八章与第九章共同支持：

- planner
- executor
- retriever
- reviewer
- validator
- summarizer/handoff writer

这样的角色分层比“人格堆叠”更稳，也更适合 contract 化。

### 9.6 成本、安全、审计必须前置

第十章和第十一章说明：

- cost
- performance
- privacy
- guardrails
- adversarial defense
- audit

都不是上线前最后补的“非功能项”，而是系统设计主约束。

### 9.7 全书真正收束在“平台是工作流系统，不是聊天壳”

这是本次全书调研的最终判断。

这本书虽然是 Claude 指南，但它反复证明了一个事实：

```text
越往生产环境走，
越不能把 AI 系统理解成聊天界面；
而必须把它理解成
有模型、有上下文、有工具、有状态、有风险、有工件的工作流系统。
```

## 10. 对本项目最直接的落地建议

结合全书内容，最值得在本项目里继续强化的方向如下。

### 10.1 runtime contract

优先补齐并强化：

- tool risk contract
- structured result contract
- checkpoint / handoff contract
- validation result contract
- context pack contract
- citation / evidence contract

### 10.2 上下文工程

优先建设：

- scoped context assembly
- summary / compaction
- retrieval-based recall
- branch/thread isolation
- cached stable prefix

### 10.3 agent role library

建议围绕能力角色收敛，而不是围绕场景人格堆叠：

- planner
- retriever
- extractor
- executor
- reviewer
- validator
- debugger
- scorer
- summarizer
- watcher

### 10.4 adapter / projection

继续推进：

- AI tool adapter
- runtime projection
- generated skills/commands
- external skill import / dedupe
- doctor/drift check

### 10.5 governance

继续加强：

- risk-aware tool execution
- human escalation gate
- audit trail
- prompt / context / capability failure classification
- fast-changing fact verification

## 11. 最终结论

全书视角下，这本《Claude 技术指南》对本项目最有价值的，不是某一章里的某个技巧，而是它构成了一套完整的外部论据链：

- 第一章和第十章支撑模型路由与成本前置。
- 第二章支撑 role/prompt/格式约束的表达底座。
- 第三到第五章支撑 tool/MCP/GUI 的执行面分层。
- 第六到第八章支撑 skill/agent/runtime 的封装与编排。
- 第九章支撑企业级工作流化落地。
- 第十一章支撑 guardrail、data、audit 的治理层。
- 第十三章支撑上下文工程、长对话应用层管理、分支隔离与成本-aware orchestration。

如果把它翻译成对本项目的一句话建议，就是：

```text
继续把平台做成“以 context + contract + tool/runtime + workflow governance 为核心”的系统，
而不是把能力继续堆在 prompt 或单次会话层。
```

从这个意义上说，这本书不是单纯的 Claude 使用教程，而是本项目继续推进 runtime、adapter、workflow、artifact、guardrail 设计的一套外部参考坐标系。
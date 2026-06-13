# Phase 10.12 Execute Stage Host Executor 改造方案

## 1. 目标

本阶段目标不是把 `/sdd:execute` 做成多 agent 自动实现平台，而是把 execute 收敛为：

```text
tasks.md execute-ready task brief
  -> runtime selected task
  -> ExecutionWorkOrder
  -> HostExecutorProfile
  -> host main session implementation
  -> optional read-only support
  -> runtime close / route back
```

核心原则：

- implementation 只能由 host main session 完成。
- 不存在 implementation subagent。
- support agents 只能做只读发现、审查、验证判断。
- skills/material packs 是 host executor 的方法增强，不是 hard gate。
- Runtime Kernel 继续拥有 task state、stale check、failure route、close authority。

## 2. 当前落差

当前 execute runtime 已经有 `ExecuteStageWorkOrder`，但它仍把 `implementer` 放进 `agentTeam`，并要求 implementation/code-review/validation/evidence-judgment 等输出同时成为 work order 的默认结构。这会带来三个问题：

1. **authority 混乱**：`implementer` 看起来是 execute-stage agent，而用户明确要求实现类不能是 subagent。
2. **流程过重**：每次 execute 默认包含完整 implementation/review/validation/judgment team，容易让简单任务变成阻塞式编排。
3. **ACI 不清晰**：work order 更像 collaboration contract，而不是给 host main session 的可执行界面。

因此本轮改造应优先保留现有 runtime/stage-collaboration 基础，但把 execute work order 的语义从“agent team 编排”调整为“host executor work order”。

## 3. 目标架构

### 3.1 ExecutionWorkOrder

`ExecutionWorkOrder` 是 `/sdd:execute` 消费 `tasks.md` 后给 host main session 的执行接口，重点表达：

- task kind / primary lane / execute mode。
- host executor profile。
- where to start。
- what to change first。
- allowed surfaces。
- forbidden surfaces。
- completion evidence。
- suggested checks。
- failure routes。
- optional support profile。

它不重新规划 spec/plan，不复制完整 `tasks.md`，只投影当前 task 的执行必要信息。

### 3.2 HostExecutorProfile

`HostExecutorProfile` 是 agent-like profile，但不是 spawnable agent。

它可以表达：

- role。
- applicable task kinds / lanes / modes。
- operating rules。
- default skills。
- default material packs。
- preferred support agents。

它必须固定：

```text
kind = host-executor-profile
mayEdit = true
implementationDelegation = forbidden
maySpawnImplementationAgent = false
mayCloseRuntimeTask = false
```

推荐内置 profile：

- `host-frontend-executor`
- `host-backend-executor`
- `host-database-executor`
- `host-docs-executor`
- `host-validation-executor`
- `host-investigation-executor`
- `host-generic-executor`

### 3.3 Support Agents

第一轮只定义三类 read-only support：

| Agent | 用途 | 权限 |
|---|---|---|
| `execute-scout` | 入口、调用链、相关文件定位 | read-only |
| `execute-reviewer` | diff、边界、回归风险审查 | read-only |
| `execute-validator` | 验证证据、失败路由判断 | read-only |

共同禁令：

```text
mayEdit = false
mayCloseTask = false
mayDeclareRuntimeTruth = false
mayOverrideHostExecutor = false
```

### 3.4 Skills / Material Packs

Skills/material packs 挂在 `supportProfile` 或 `HostExecutorProfile`，不写进用户项目的 `tasks.md` 正文。

示例路由：

| Signal | Preferred skill/material |
|---|---|
| frontend + ui/design | `/ui-ux-pro-max` |
| backend + debugging | systematic debugging |
| validation | verification-before-completion |
| docs | documentation guidance |

如果 skill 不存在，fallback 到 host profile baseline，不阻塞 execute。

## 4. 防卡死规则

1. support agents 不是默认硬门禁。
2. skill/material pack 缺失不阻塞 execute。
3. negative review/validation finding 必须带 failure route。
4. `ExecutionWorkOrder` 缺少 where-to-start、allowed surfaces、completion evidence 时 route to `tasks-revise`，不要让 execute 猜。
5. implementation completion evidence 和 acceptance validation 分离。
6. execute repair loop 必须有上限；超出后 route to tasks/plan/spec revise。

## 5. 分阶段落地

### Phase A: Work order 最小闭环

- 在现有 execute 投影层定义 host-bound `ExecutionWorkOrder` / ACI 字段。
- 从 accepted tasks projection 推导 task kind、lane、profile、boundary、evidence、failure route。
- `/sdd:execute --json` 输出 work order 摘要。
- 当任务缺少执行必要信息时给出 `tasks-revise` route。

### Phase B: HostExecutorProfile registry

- 新增 host executor profile 类型和内置 profile。
- 用 `Execution Signal` 选择 profile。
- 明确 profile 不是 agent registry entry，不可 spawn。

### Phase C: Read-only support contracts

- 新增 `execute-scout`、`execute-reviewer`、`execute-validator` agent contract。
- registry 中标记为 execute support，read-only。
- supportProfile 自适应选择，默认不拉满。

### Phase D: Skills/material routing

- 根据 task kind / primary lane / supporting lanes 选择 skill/material packs。
- 缺失时 fallback，不阻塞。

## 6. 本轮实现边界

本轮优先落 Phase A + Phase B 的最小闭环：

- 增加 host-bound execute work order 模型。
- 增加 host executor profile 选择。
- 移除 execute work order 对 implementation subagent 的默认依赖。
- 更新 `/sdd:execute` 输出，让它展示 work order、profile、support policy、failure route。
- 增加 focused tests 覆盖 no implementation subagent、profile selection、missing readiness route。

暂不做：

- 并行 execute。
- worker runtime 改造。
- support agents 真正运行。
- skill import/routing 的完整实现。
- stage-registration 或 sync-back。

## 7. 验证要求

Focused tests 至少覆盖：

1. execute work order 不包含 implementation subagent。
2. implementation task 选择 host implementation profile。
3. validation task 选择 host validation profile。
4. frontend lane 可映射到 frontend profile。
5. 缺少 boundary/evidence 时 route to `tasks-revise`。
6. `/sdd:execute --json` 输出 host executor 而不是 implementer agent。

行为验证：

- 简单 implementation task 不需要 support agent 也能生成 work order。
- support unavailable 不阻塞。
- close authority 仍在 runtime/stage close，不由 profile 或 support agent 决定。

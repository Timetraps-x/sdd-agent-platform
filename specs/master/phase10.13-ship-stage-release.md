# Phase 10.13 Ship Stage Release 改造方案

## 1. 定位

`ship` 是 SDD 生命周期的最后一个轻量阶段：

```text
spec -> plan -> tasks -> execute -> ship
```

它不是发布执行器，也不是新的验证阶段，而是上线前的发布说明与发布计划清单阶段。

核心职责：

```text
accepted execute
  -> concise release.md
  -> release plan checklist
  -> runtime ship close
  -> ship-ready projection
```

## 2. 设计目标

本阶段目标是把 `ship` 收敛为：

- 生成或检查 `specs/<branch>/release.md`。
- 让人快速知道本次核心变更点。
- 给出发布前计划清单。
- 摘要 execute 阶段已有验证证据。
- 标出已知风险、发布注意事项、回滚/恢复方式。
- 由 runtime close 判断是否可以进入 ship-ready 状态。

## 3. 非目标

`ship` 不负责：

- 不改代码。
- 不重新拆任务。
- 不重新设计验证。
- 不重新跑完整验证流程。
- 不做 sync-back。
- 不引入 agent-team。
- 不替代人工发布、部署、推送、发版操作。
- 不把 `release.md` 做成厚重合约或完整发布手册。

## 4. 核心原则

### 4.1 无 agent-team

`ship` 不需要 agent-team。

保留 `ship-manager` 作为 stage owner / runtime projection 语义即可，但不设计 `ship-reviewer`、`ship-validator`、`release-agent-team` 等协作队伍。

原因：

- `ship` 是收口阶段，不是再生产阶段。
- execute 已经完成实现与验证。
- 再引入 agent-team 会把 ship 变成另一个 goal-verify/test/sync-back 组合，违背当前五段生命周期收敛方向。

### 4.2 release.md 精简、有重点

`release.md` 是给发布者和评审者快速看的上线前材料，不是 runtime 事实源。

它应该回答三个问题：

1. 这次发什么？
2. 发布前要确认什么？
3. 如果出问题怎么处理？

### 4.3 读取 execute 证据，不生产 execute 证据

`ship` 可以读取 execute 阶段已有的：

- task completion evidence
- validation output
- accepted execute projection
- known blockers / warnings

但不应在 ship 阶段重新制造实现或验证证据。

如果 evidence 缺失、过期或不足，ship 应路由回：

```text
execute
```

而不是在 ship 内部补一个 test/goal-verify 流程。

### 4.4 runtime close 才是最终接受者

`release.md` 是人类可读发布材料。

最终 ship-ready 判断仍由 runtime close 负责：

```text
/sdd:ship close
```

runtime close 检查：

- accepted chain fresh；
- `release.md` 存在且结构有效；
- 发布计划清单无明显 blocker；
- execute evidence 未缺失；
- 没有未关闭的 truth reconciliation blocker。

## 5. release.md 建议模板

目标模板保持短、清楚、可扫读。

```md
# Release

## 核心变更

- 变更点 1：
- 变更点 2：
- 变更点 3：

## 发布计划清单

- [ ] 代码变更已完成
- [ ] 必要验证已通过
- [ ] 关键风险已确认
- [ ] 回滚/恢复方式已明确
- [ ] 发布负责人确认

## 验证摘要

- 已运行：
- 结果：
- 证据：

## 风险与回滚

- 已知风险：
- 回滚方式：
- 失败后下一步：
```

## 6. 字段语义

### 6.1 核心变更

只写本次发布最重要的变化。

推荐来源：

- accepted `spec.md` 的问题/目标；
- accepted `plan.md` 的关键设计决策；
- accepted `tasks.md` 的 execute-ready task outcome；
- execute 阶段完成结果。

不写：

- 完整 PRD；
- 详细实现过程；
- 任务流水账；
- agent 执行日志。

### 6.2 发布计划清单

这是发布前的人类确认清单。

默认五项即可：

```md
- [ ] 代码变更已完成
- [ ] 必要验证已通过
- [ ] 关键风险已确认
- [ ] 回滚/恢复方式已明确
- [ ] 发布负责人确认
```

清单不是复杂 gate；它的作用是让发布者知道还差什么。

### 6.3 验证摘要

只摘要 execute 阶段已有验证。

示例：

```md
## 验证摘要

- 已运行：npm run build；focused tests
- 结果：通过
- 证据：.sdd/runs/<branch>/execute/...
```

如果没有验证证据，应写清楚：

```md
- 已运行：未找到
- 结果：blocked
- 证据：缺失，需回到 execute
```

### 6.4 风险与回滚

只写发布者需要知道的风险与恢复路径。

示例：

```md
## 风险与回滚

- 已知风险：CLI 输出格式变化可能影响脚本调用方
- 回滚方式：回滚本次命令投影与 release 相关变更
- 失败后下一步：停止发布，回到 execute 修复并重新生成 release.md
```

## 7. `/sdd:ship` 行为

`/sdd:ship` 应输出 ship 阶段投影，不做发布动作。

建议行为：

1. 解析 branch。
2. 读取 runtime lifecycle graph。
3. 检查 `spec -> plan -> tasks -> execute` 是否 accepted/fresh。
4. 汇总 execute completion / validation evidence。
5. 判断是否可以生成 `release.md`。
6. 输出 release draft 或 blocked reason。

输出重点：

```json
{
  "stage": "ship",
  "releaseRef": "specs/<branch>/release.md",
  "status": "ready | blocked",
  "coreChanges": [],
  "checklist": [],
  "validationSummary": {},
  "risksAndRollback": {},
  "nextAction": "write-release | execute-repair | ship-close"
}
```

## 8. `/sdd:ship close` 行为

`/sdd:ship close` 是 runtime 接受 ship 结果的动作。

它应检查：

- `release.md` 存在；
- release 文档包含核心章节；
- accepted execute projection 存在；
- execute evidence 没有明显缺失；
- 没有 active blocker；
- lifecycle graph 当前允许 close ship。

成功后记录：

```text
ship-ready projection
```

失败时只给路由，不做补救实现：

```text
missing release.md       -> write release.md
missing execute evidence -> execute-repair
stale accepted chain     -> route to stale owner stage
open release blocker     -> resolve blocker then rerun ship close
```

## 9. Runtime 边界

`ship` runtime authority 边界：

| 项 | 责任方 |
| --- | --- |
| release.md 内容 | host/main session 或用户编辑 |
| release.md 是否可接受 | runtime close |
| accepted chain fresh 判断 | Runtime Kernel |
| execute evidence 是否存在 | Runtime Kernel / stage close projections |
| 真正发布动作 | 用户/外部 CI/CD |

## 10. 与旧阶段的关系

`ship` 不恢复旧阶段：

- 不恢复 `test`。
- 不恢复 `goal-verify`。
- 不恢复 `sync-back`。
- 不恢复 ship agent-team。

旧阶段原本承担的部分语义被重新分配：

| 旧语义 | 新位置 |
| --- | --- |
| 实现完成 | execute |
| 验证结果 | execute |
| 目标完成判断 | execute close + ship 摘要 |
| 发布前材料 | release.md |
| 发布可接受性 | ship close |

## 11. 最小落地范围

Phase 10.13 建议只做最小闭环：

1. 增加/更新 `release.md` 模板。
2. 更新 ship instructions，明确无 agent-team。
3. 更新 ship stage work order，移除 agentTeam 依赖。
4. `/sdd:ship` 输出精简 release projection。
5. `/sdd:ship close` 接受 `release.md` 与 execute evidence。
6. 增加 focused tests：
   - ship work order has no agent team；
   - release.md 精简模板字段存在；
   - missing release.md blocks ship close；
   - accepted execute + valid release.md can close ship；
   - missing execute evidence routes back to execute。

## 12. 验证计划

建议验证顺序：

```text
npm run build
node --test --import tsx packages/core/src/stage-collaboration.test.ts
node --test --import tsx packages/core/src/task-execution-contract.test.ts
```

如本轮改动触及 CLI：

```text
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
```

## 13. 收敛结论

`ship` 应该是最薄的收口阶段：

```text
release.md + release checklist + runtime close
```

它的价值不是再次验证或再次协作，而是把本次变更整理成发布前能看懂、能确认、能回滚的简明材料。
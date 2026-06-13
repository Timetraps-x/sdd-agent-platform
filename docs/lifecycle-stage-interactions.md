# Lifecycle Stage Interactions

## 1. 文档边界

当前 public lifecycle 固定为：

```text
spec -> plan -> tasks -> execute -> ship
```

本文只描述这五个 public stages 之间的交互。Implementation、review、validation、debug、checkpoint、evidence-judgment 是 execute 内部 lane。

## 2. Stage 链路

| Stage | 入口 | 输出 | 下一步 |
|---|---|---|---|
| spec | `/sdd:spec`, `sdd spec close` | accepted spec contract | plan |
| plan | `/sdd:plan`, `sdd plan close` | accepted plan contract | tasks |
| tasks | `/sdd:tasks`, `sdd tasks close` | typed task execution contract | execute |
| execute | `/sdd:execute`, `sdd execute close` | accepted execute evidence / truth alignment | ship |
| ship | `/sdd:ship`, `sdd ship close` | final readiness / release closure | done |

## 3. Handoff

Public handoff 只存在于五阶段之间：

```text
spec -> plan
plan -> tasks
tasks -> execute
execute -> ship
```

Stage close 成功后写入 handoff projection。下游 stage 只消费 accepted handoff refs，不消费聊天上下文或目录最新文件猜测。

## 4. Execute 内部 lane

`execute` lane 共享同一个 public stage 和 evidence scope：

```text
.sdd/runs/<branch>/execute/*.md
```

Lane state 可以影响 checkpoint、validation wave 和 evidence judgment，但不改变 public lifecycle graph。

## 5. Truth alignment

Truth alignment 由 execute closure 产生并供 ship readiness 消费。若 accepted execute evidence 与 declared SDD truth 不一致，runtime 应产生最小 owner-stage repair route。

## 6. Profile 到生命周期

Risk profile 只影响 stage 厚度、evidence rigor、agent team、checkpoint strictness 和是否跳过某些 public stage；它不能引入额外 public lifecycle stage。

- direct：选择最短安全 public path。
- compact：保留必要 spec/plan 厚度，完整 tasks contract，进入 execute。
- full：完整五阶段链路。
- research：加强 spec/plan 研究厚度，不自动进入实现。
- blocked：不推进 stage close，先解除 blocker。

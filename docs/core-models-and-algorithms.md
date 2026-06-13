# 核心模型与算法

本文描述当前 SDD Agent Platform 的核心模型与算法边界。

## 1. Public lifecycle

当前 public lifecycle 固定为：

```text
spec -> plan -> tasks -> execute -> ship
```

`SddStage` 只表示这五个 public stages。Implementation、review、validation、debug、checkpoint、evidence-judgment 是 `execute` 内部 lane，不是 stage。

## 2. Runtime truth

Runtime truth 写入 `.sdd/runtime.sqlite`，包括：

- lifecycle risk decision；
- lifecycle graph / route；
- stage work order；
- stage artifact registrations；
- evidence selection；
- workflow handoff；
- truth alignment / reconciliation；
- diagnostics / next intent。

Markdown 文件是 human-facing contract 或 candidate evidence。Latest file 不等于 accepted truth。

## 3. Stage close 算法

每个 public stage close 遵循同一结构：

1. 读取 active lifecycle decision / route。
2. 读取 StageWorkOrder。
3. 注册并校验 candidate evidence refs。
4. 校验 producer、kind、contract、hash、review / manager closure request。
5. 写入 StageRunProjection。
6. 成功时写入 public handoff。
7. 失败时写入 diagnostic projection / blocker route。

Public handoff 只存在于：

```text
spec -> plan
plan -> tasks
tasks -> execute
execute -> ship
```

## 4. Execute lane 算法

`execute` 消费 accepted `tasks.md` 编译出的 typed task contract，并组织：

- implementation；
- review；
- validation；
- debug；
- checkpoint；
- evidence-judgment。

所有 execute evidence 使用统一路径：

```text
.sdd/runs/<branch>/execute/*.md
```

Execute close 必须确认 required task units、checkpoint、accepted evidence selection 和 evidence judgment 都满足，才能进入 `ship`。

## 5. Truth alignment

Truth alignment 由 execute closure 产生。它比较 declared SDD truth refs 与 accepted execute reality refs：

- aligned：允许 ship readiness 消费；
- drift / update_required：路由回最小 owner stage；
- stale refs：阻塞 ship，并要求刷新受影响 evidence / contract。

## 6. Risk profile

Risk profile 不引入额外 public stage，只影响：

- stage 厚度；
- evidence rigor；
- agent-team 组成；
- checkpoint strictness；
- validation depth；
-是否允许跳过某些 public stage。

## 7. Command projection

Generated AI entries 和 instructions 只投影当前 public lifecycle：

```text
spec, plan, tasks, execute, ship, doctor
```

`verify` 可作为 task-level inspection / evidence judgment helper，但不改变 lifecycle graph。

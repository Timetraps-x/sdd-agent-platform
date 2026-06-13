# SDD Agent Platform 用户指南

这份指南面向人类用户：你想把一个项目接入 SDD，并通过 `/sdd` 根入口或 canonical CLI 推进需求。Claude Code 或其他 AI 操作者的执行约束见 [AI README](ai-readme.md)。

## 1. 最短成功路径

```bash
sdd init
sdd status --branch <branch>
sdd spec close --branch <branch>
sdd plan close --branch <branch>
sdd tasks close --branch <branch>
sdd execute task <task_id> --branch <branch>
sdd execute close --branch <branch>
sdd ship close --branch <branch>
```

Claude Code 中优先使用：

```text
/sdd
```

`/sdd` 会读取 runtime status 并给出 recommended next command。不要手动猜阶段；如果不确定，先看 status。

## 2. 固定生命周期

当前 public lifecycle 固定为：

```text
spec -> plan -> tasks -> execute -> ship
```

| Stage | 目标 | 常见入口 |
|---|---|---|
| spec | 定义需求语义契约 | `/sdd:spec`, `sdd spec close` |
| plan | 定义技术方案与验证策略 | `/sdd:plan`, `sdd plan close` |
| tasks | 定义 execute 可消费的 typed task contract | `/sdd:tasks`, `sdd tasks close` |
| execute | 在 task boundary 内完成实现、审查、验证、checkpoint、evidence judgment | `/sdd:execute`, `sdd execute ...` |
| ship | 出货前 readiness / release evidence audit | `/sdd:ship`, `sdd ship close` |

`doctor` 是诊断 surface，不是 lifecycle stage。`verify` 是 task-level inspection / evidence judgment helper，不是 lifecycle stage。

## 3. 文档与 evidence 位置

| 类型 | 路径 |
|---|---|
| semantic contracts | `specs/<branch>/spec.md`, `plan.md`, `tasks.md` |
| stage evidence | `.sdd/runs/<branch>/<stage>/*.md` |
| execute evidence | `.sdd/runs/<branch>/execute/*.md` |
| mutable runtime truth | `.sdd/runtime.sqlite` |

Markdown 是人类可读 surface；accepted truth 由 runtime projection / selection / handoff / gate 决定。

## 4. 执行任务

执行前先确认 task 存在且没有 blocking gaps：

```bash
sdd tasks inspect <task_id> --branch <branch>
sdd tasks route <task_id> --branch <branch>
sdd execute task <task_id> --branch <branch>
```

execute stage 内部会组织 implementation、review、validation、checkpoint 和 evidence judgment。执行 evidence 应写在：

```text
.sdd/runs/<branch>/execute/*.md
```

## 5. 验证与出货

`execute close` 汇总 accepted execute evidence、checkpoint 和 truth alignment。只有 execute close 成功后，`ship` 才能做出货前检查。

```bash
sdd execute close --branch <branch>
sdd ship --branch <branch> --dry-run
sdd ship close --branch <branch>
```

如果出现 drift、stale refs 或 missing evidence，按 status 推荐回到最小受影响 stage 修复。

## 6. 日常诊断

```bash
sdd status --branch <branch>
sdd doctor fast --branch <branch>
sdd doctor deep --branch <branch>
sdd run inspect <run_id>
```

诊断命令只解释 runtime state，不替代 stage close 或 ship readiness。

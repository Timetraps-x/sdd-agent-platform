# SDD command 信息架构

## 1. 背景

`sdd` CLI 同时承载用户主路径、AI 入口投影、runtime 诊断和平台调试能力。本文记录当前命令分层，避免所有 command 以同等权重暴露给普通用户。

## 2. 用户主路径

当前 public lifecycle：

```text
spec -> plan -> tasks -> execute -> ship
```

正常投影入口：

```text
/sdd
/sdd:spec
/sdd:plan
/sdd:tasks
/sdd:execute
/sdd:ship
/sdd:doctor
```

Canonical CLI：

```bash
sdd status --branch <branch>
sdd spec close --branch <branch>
sdd plan close --branch <branch>
sdd tasks close --branch <branch>
sdd execute task <task_id> --branch <branch>
sdd execute close --branch <branch>
sdd ship --branch <branch> --dry-run
sdd ship close --branch <branch>
```

## 3. Diagnostic / helper commands

这些命令可以存在，但不应作为普通 happy path 暴露：

```bash
sdd execute --branch <branch> --json
sdd run inspect <run_id>
sdd doctor fast --branch <branch>
sdd doctor deep --branch <branch>
sdd graph inspect
sdd wave inspect
```

`verify` 是 task-level inspection / evidence judgment helper，不是 lifecycle stage。

## 4. AI tool projection

AI tool adapter 只能把 public lifecycle 和必要 diagnostic surface 投影给 host tool：

- root `/sdd` 先读 status；
- stage slash command 只对应 public stages；
- execute 内部 lane 不展开为独立 public stage；
- generated instruction 必须消费 runtime projection / CommandObligation；
- agent 不自由选择命令菜单。

## 5. Command ownership

| Command area | Owner |
|---|---|
| `sdd spec/plan/tasks/execute/ship close` | runtime stage close / collaboration |
| `sdd execute task` | execute runtime |
| `sdd status` | workflow-state projection |
| `sdd doctor` | diagnostic checks |
| `sdd execute` | execute lane implementation / validation / evidence judgment |
| `sdd update/init` | project setup / AI entry projection |

## 6. Guardrail

Status、doctor、generated instructions 和 slash commands 必须消费 runtime projections。它们不能在 active lifecycle graph 缺失、stale、incompatible 或指向更早 legal stage 时推荐下游 stage close。

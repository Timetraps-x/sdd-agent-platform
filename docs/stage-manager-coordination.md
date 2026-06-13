# Stage-manager 协调机制

## 1. 范围

Stage-manager 负责在固定 public lifecycle 中协调 agent、subagent、agent-team、skills 与 material packs。

```text
spec -> plan -> tasks -> execute -> ship
```

Stage-manager 可以组织候选 evidence，但不能直接宣告 accepted truth。Accepted truth 由 runtime projection、selection、handoff 和 gate 决定。

## 2. Public managers

| Stage | Manager | 主要职责 |
|---|---|---|
| spec | spec-manager | 汇总 intake、draft、review，提出 spec close request |
| plan | plan-manager | 汇总 technical plan、risk、validation strategy，提出 plan close request |
| tasks | tasks-manager | 汇总 task slicing、verification design、review，提出 tasks close request |
| execute | execute-manager | 协调 implementation、review、validation、checkpoint、evidence judgment |
| ship | ship-manager | 汇总 readiness、release review、final gate evidence |

## 3. Work order 边界

Stage-manager 必须遵守 Runtime 生成的 StageWorkOrder：

- required input refs；
- allowed agent team；
- required output kinds；
- forbidden actions；
- closure command；
- evidence path scope。

Agent / subagent 不应自由选择 lifecycle 命令。可执行命令来自 runtime projection / CommandObligation。

## 4. Evidence 写入

Stage evidence 默认写入：

```text
.sdd/runs/<branch>/<stage>/*.md
```

execute 的所有运行 evidence 写入：

```text
.sdd/runs/<branch>/execute/*.md
```

Runtime Adapter 解析 frontmatter / refs / hashes，把候选 evidence 登记进 `.sdd/runtime.sqlite`；Runtime kernel 再判断是否 selected / accepted / handoff-ready。

## 5. Subagent 边界

Subagent 输出可以作为观察、调研或 side evidence，但不能直接驱动 workflow-affecting decision。主流程必须通过 stage-manager / runtime close / gate 接受 evidence。

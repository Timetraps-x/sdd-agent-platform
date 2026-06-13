# Execute Stage 技术文档

## 0. 文档边界

本文定义固定五阶段 public lifecycle 中的 `execute` stage。

```text
spec -> plan -> tasks -> execute -> ship
```

`execute` 是唯一的实现与验证运行阶段。implementation、review、validation、debug、checkpoint、evidence-judgment 都是 execute 内部 lane，不是独立 lifecycle stage。

## 1. Stage 定位

`execute` 消费 accepted `specs/<branch>/tasks.md` 编译出的 typed execution contract，组织实现、审查、验证、checkpoint 和 evidence judgment，并在 closure 时把 accepted evidence / readiness projection 交给 `ship`。

`execute` 不重新解释 `spec.md` / `plan.md` 来补任务语义。若 task contract 不足，应产生 rework route 到 `tasks`、`plan` 或 `spec`。

## 2. Lane 边界

| Lane | 职责 |
|---|---|
| implementation | 根据 accepted task boundary 产出实现 evidence、changed refs、run state |
| review | 独立审查 implementation evidence，发现 blocking issue，触发 debug/rework |
| debug | 针对 review / validation failure 做最小修复 evidence |
| validation | 执行 task / batch / wave validation，产出 validator evidence 与 acceptance mapping |
| checkpoint | 根据 validation / evidence result 锁定或解锁后续 task |
| evidence-judgment | 判断 accepted evidence 是否足够支撑 task/stage 结论 |

这些 lane 可以交叉运行；validation PASS 可以解锁 checkpoint 或后续 task，但不能直接宣告 ship ready。

## 3. 输入

| 输入 | 说明 |
|---|---|
| `specs/<branch>/tasks.md` | execute 的唯一 semantic execution contract |
| TaskUnitProjection | 由 `tasks.md` 编译出的 runtime task unit read model |
| TaskDependencyGraphProjection | 描述 task dependency、checkpoint blocker、unlock condition |
| ExecutionLaneProjection | 描述 lane 状态、input refs、output refs、checkpoint ids、decision point ids |
| StageSignalProjection | 影响 lane composition、agent team、evidence rigor、checkpoint strictness，但不拥有 lifecycle authority |
| CommandObligation / AgentAssignment | stage agent 的 allowed commands 来源 |

## 4. 输出

| 输出 | 权威边界 |
|---|---|
| implementation / review / debug / validation artifacts | agent-authored candidate evidence，必须通过 runtime registration |
| validation wave / acceptance evidence map | validation lane evidence，不自动成为 final accepted truth |
| checkpoint decision / unlock projection | runtime-owned checkpoint effect |
| evidence judgment projection | runtime-owned accepted evidence judgment，用于 execute close 与 ship readiness |
| execute stage close / handoff | 只有 required task units、checkpoint、evidence selection 满足后，才能进入 `ship` |

当前 evidence 路径统一位于：

```text
.sdd/runs/<branch>/execute/*.md
```

## 5. Authority 规则

1. Host entry / generated commands / instructions 只读取 projection，不构造 execute truth。
2. `tasks.md` 是 execute 的 contract；execute agent 不回看 `spec.md` / `plan.md` 自由补语义。
3. register evidence / register coordination 只产生 candidate，不直接 accepted。
4. accepted truth 顺序必须满足：candidate -> selected_for_evaluation -> accepted_selection -> proposed_handoff -> accepted_handoff -> graph_advance。
5. AgentAssignment.allowedCommands 必须来自 runtime CommandObligation；diagnostic-only / read_projection command 不进入 happy path allowed commands。

## 6. 与 Ship 的关系

`execute` close 汇总 implementation、review、validation、checkpoint、evidence-judgment lanes 的 accepted evidence。若存在 missing evidence、unsatisfied checkpoint、failed validation、invalid task contract 或 stale accepted selection，execute 不得 advance 到 `ship`。

`ship` 只消费 execute accepted evidence 与 readiness projections；它不替代 execute 运行验证，也不把 release summary 当成 runtime truth。

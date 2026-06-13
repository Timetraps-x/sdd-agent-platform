# Evidence Coordination Model

## 1. 定位

本文定义 evidence registry 与 stage coordination event stream 的当前模型。

Evidence 是 agent-authored candidate material；accepted truth 由 runtime store、projection、selection、handoff 和 gate 共同决定。

## 2. 路径模型

| Evidence surface | 路径 |
|---|---|
| spec stage | `.sdd/runs/<branch>/spec/*.md` |
| plan stage | `.sdd/runs/<branch>/plan/*.md` |
| tasks stage | `.sdd/runs/<branch>/tasks/*.md` |
| execute stage | `.sdd/runs/<branch>/execute/*.md` |
| ship stage | `.sdd/runs/<branch>/ship/*.md` |

Runtime mutable truth 位于：

```text
.sdd/runtime.sqlite
```

## 3. Coordination 流程

1. Runtime 生成 StageWorkOrder / CommandObligation。
2. Stage-manager / agent-team 写候选 evidence。
3. Runtime Adapter 解析 evidence frontmatter、refs、hashes。
4. Runtime store 登记 artifact、payload、events、projection。
5. Runtime kernel 选择 accepted evidence set。
6. Stage close 产生 handoff 或 blocker。

## 4. Execute evidence

`execute` 内部 lane 包括 implementation、review、validation、debug、checkpoint、evidence-judgment。它们共享同一个 execute stage evidence scope：

```text
.sdd/runs/<branch>/execute/*.md
```

Validation result、acceptance evidence、checkpoint decision 和 evidence judgment 都必须通过 runtime registration 才能参与 close。

## 5. Authority 规则

- Markdown evidence 不因存在而自动 accepted。
- PASS command output 不自动成为 gate truth。
- Runtime 不创作 normal Markdown evidence。
- Stage close 只能消费当前 branch / partition 的 accepted refs。
- Ship 只消费 execute accepted evidence 与 readiness projection。

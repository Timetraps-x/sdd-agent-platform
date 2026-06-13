# Risk Evidence Lifecycle Runtime

## 1. 定位

本文描述风险生命周期图、active runtime contract、artifact governance、evidence hygiene 的目标效果和实现方向。

## 2. Public lifecycle

当前 public lifecycle 固定为：

```text
spec -> plan -> tasks -> execute -> ship
```

Risk profile 只影响是否跳过 public stage、每个 stage 的证据厚度、checkpoint strictness、agent-team 和 validation depth；它不引入额外 public stage。

## 3. Evidence governance

Stage evidence 路径：

```text
.sdd/runs/<branch>/<stage>/*.md
```

Execute lane evidence 统一位于：

```text
.sdd/runs/<branch>/execute/*.md
```

Runtime truth 位于：

```text
.sdd/runtime.sqlite
```

## 4. Runtime contract

Runtime contract 包括：

- LifecycleRiskDecision；
- LifecycleGraphInstance；
- LifecycleRouteProjection；
- StageWorkOrderProjection；
- EvidenceSelectionProjection；
- DiagnosticProjection；
- TruthAlignmentProjection；
- TruthReconciliationProjection。

Status、doctor、instructions 和 slash commands 必须消费这些 projections，而不是自行推断 workflow truth。

## 5. Execute close

Execute close 汇总 implementation、review、validation、checkpoint 和 evidence-judgment lane 的 accepted evidence。缺失 evidence、stale refs、failed validation、unsatisfied checkpoint 或 invalid task contract 都必须阻塞 execute close。

## 6. Ship readiness

Ship 只消费 execute accepted evidence、truth alignment 和 release readiness evidence。Ship 不执行验证、不补写 evidence、不修改 semantic contracts。

## 7. Hygiene rules

- 不把 PASS command output 默认落成 Markdown artifact。
- 不让 derived context / summary 替代 accepted evidence。
- 不让 status / doctor / instructions 各自推断 workflow truth。
- 不自动迁移旧 evidence 到当前 gate truth。
- 不让 runtime 创作 normal Markdown evidence。

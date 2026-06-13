# Phase 8.25 Spec — Migration and Recovery UX for Mixed 0.4.x Projects

## 背景

真实项目使用 0.4.0 生成文档，再用 0.4.1 runtime 执行。T2 contract cleanup 改变 tasks/verify contract hash，使 T1 历史 run strict-stale；同时 required_artifacts 路径从 `specs/<branch>/artifacts/...` 迁移到 run-relative `artifacts/...`，导致 gate 误判缺 artifact。

## 目标

让 mixed-version 项目能被诊断、规划、最小安全迁移，而不是靠用户/AI 反复试错。

## 功能需求

### FR-1 Mixed-version detector

检测：

- missing `based_on_tasks_contract_hash`；
- legacy required artifact path；
- verify.md 缺少 run-relative artifact rule；
- manual/powershell fenced validation command 不可执行；
- old sync-back requirement；
- runs whose document snapshot differs only by mechanical contract cleanup。

### FR-2 Migration plan

输出结构：

- detectedIssues；
- safeMechanicalUpdates；
- behaviorChangingUpdates；
- staleRunImpact；
- evidenceReplayNeeded；
- nextCommands。

### FR-3 Path compatibility diagnostics

对 legacy artifact refs：

- 不静默当作 accepted；
- 显示 canonical run-relative ref；
- 对只差前缀的情况给 mechanical fix。

### FR-4 Strict stale explanation

`latest-eligible-run` rejection reason 必须说明：

- spec hash drift；
- plan hash drift；
- tasks semantic hash drift；
- tasks contract hash drift；
- verify contract hash drift。

### FR-5 Safe fixer

如果实现 fixer，必须默认 dry-run，且只修改 mechanical items：

- required artifact path prefix；
- missing hash metadata refresh；
- verify command code fence normalization。

## 不变量

- Migration 不降低 gate 严格度。
- 用户业务语义变更必须进入 plan/tasks 正常流程，不能被 fixer 代改。
- 旧 run 可作为 observed truth，不可直接 promoted accepted truth。

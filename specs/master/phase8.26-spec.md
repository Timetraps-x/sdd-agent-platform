# Phase 8.26 Spec — Validation Evidence Cache and Batch Performance

## 背景

真实项目中 repeated artifacts/hash 反映了验证重复与 evidence mapping 不清晰。hash 仍然必要；性能优化应发生在 validation planning/cache，而不是取消 digest 或覆盖 artifact。

## 目标

对安全 deterministic validation 提供 cache/reuse，减少重复命令和重复 artifacts，同时保留 evidence authority。

## 功能需求

### FR-1 Cache key

Cache key 必须包含：

- normalized command；
- cwd/project root relative；
- selected env fingerprint；
- tool version fingerprint；
- verify contract hash；
- tasks contract hash；
- source/module hash 或 file closure hash；
- acceptance refs；
- target task/batch/wave closure。

### FR-2 Deterministic eligibility

可缓存条件：

- command declared deterministic；
- no external network/service dependency unless explicitly modeled；
- inputs closure known；
- outputs can be represented as evidence summary/digest。

### FR-3 Batch execution planner

同 batch/wave 内相同 cache key 只执行一次。结果通过 EvidenceSet items 映射到 tasks/acceptance refs。

### FR-4 Cache hit evidence

Cache hit 必须记录：

- cacheKey；
- sourceTestRunId；
- sourceEvidenceSetId；
- reusedAt；
- mappedTaskIds；
- reason。

### FR-5 Unsafe miss explanation

不能缓存时输出 unsafe reason：

- env_unknown；
- tool_version_unknown；
- non_deterministic_command；
- external_service_dependency；
- source_closure_unknown。

## 不变量

- Cache hit 是 validation evidence，不是 gate pass shortcut。
- Hash/freshness guard 必须保留。
- Cache 不得跨不兼容 contract hash 使用。

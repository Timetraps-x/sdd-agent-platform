# Phase 8.26 Tasks — Validation Evidence Cache and Batch Performance

## T1 — 定义 validation cache schema/type

- cache_entries。
- cache_uses。
- TypeScript contract。

## T2 — 实现 cache key builder

- command/cwd/env/tool/contract/source closure。
- canonical hash。
- unsafe reason。

## T3 — 接入 batch planner

- 同 batch/wave commands 分组。
- hit reuse。
- miss execute once。
- unsafe execute normally。

## T4 — EvidenceSet mapping

- cache hit 也生成 current scope evidence mapping。
- 不复制长 artifact。

## T5 — CLI/doctor visibility

- hit/miss/unsafe 输出。
- stale cache warning。

## T6 — 性能回归

- 多 task batch 相同 validation 只执行一次。
- hash/contract/env 变化 miss。

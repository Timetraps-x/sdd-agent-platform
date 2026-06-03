# Phase 8.27 Tasks — Failure Repair Contract

## T1 — 定义 RepairRecord contract/schema

- repair records storage。
- TypeScript types。
- JSON render contract。

## T2 — 实现 repair classifier

- hard checks。
- test failures。
- migration issues。
- environment issues。

## T3 — 更新 gap report

- 输出 repairType/repairId/nextCommands/closureCondition。

## T4 — 接入 workflow next-intent

- open blocking repair 优先。
- 避免重复推荐必失败 test。

## T5 — 接入 sync-back/ship

- open blocking repair 阻止 apply/ship。

## T6 — Repair closure tests

- 新 accepted evidence 关闭 repair。
- stale/diagnostic text 不关闭 repair。

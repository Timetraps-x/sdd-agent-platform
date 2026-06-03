# Phase 8.24 Tasks — Runtime Performance and Validation Observability

## T1 — 定义 DurationBreakdown

- 新增 timing helper。
- 从 run/events/test_runs 计算 duration breakdown。

## T2 — 持久化 test_steps

- 修改 validation command execution。
- 每条命令都有 started/completed/failed step。
- 输出摘要/hash，避免日志膨胀。

## T3 — 增加 event gap classifier

- 分类 waiting、validation、blocked、host_waiting、unknown。
- Top contributors 排序。

## T4 — 更新 CLI renderers

- run inspect/status JSON/text/compact。
- 不破坏现有字段。

## T5 — Doctor performance checks

- stale open run。
- missing test_steps。
- waiting dominated run。
- long host silence。

## T6 — 回归真实性能模式

- 用 fixture 复现 47758s waiting gap。
- 验证输出不会误判 SQLite/hash 慢。

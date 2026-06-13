# Phase 8.25 Tasks — Migration and Recovery UX for Mixed 0.4.x Projects

## T1 — 实现 mixed-version detector

- 检测 legacy artifact refs。
- 检测 missing contract hash。
- 检测不可执行 validation command。
- 检测 strict-stale hash dimension。

## T2 — 实现 recovery plan model

- 定义 issue/fix/impact/nextCommands。
- 接入 status 或 doctor。

## T3 — artifact ref canonicalization diagnostics

- legacy path -> run-relative path。
- 输出 safe mechanical fix。

## T4 — strict stale 细化

- latest eligible rejection reason 带 spec/plan/tasks/verify dimension。
- CLI text/JSON 展示。

## T5 — 可选 dry-run fixer

- 只处理 mechanical fixes。
- 需要 preview。
- 不默认 apply。

## T6 — 真实 mixed 0.4.x 回归 fixture

- 0.4.0 docs + 0.4.1 runtime。
- 验证 migration plan 可引导 replay。

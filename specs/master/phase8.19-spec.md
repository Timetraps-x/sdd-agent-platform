# Phase 8.19 Spec — Tasks / Do / Test Sequential Accumulation and Batch Validation Orchestration

## Goal

让 `/sdd:tasks -> /sdd:do -> /sdd:test` 形成清晰、可落地、低风险的三段编排：`/sdd:tasks` 生成冻结执行/验证合约，`/sdd:do` 按合约顺序积累 implementation evidence，`/sdd:test` 在 validation batch / wave 边界统一验证并调用 workflow gate。

本 phase 的重点是**顺滑串行推进 + 批量验证**，不是并行实现，也不是完整失败 repair 流。

## Requirements

- `/sdd:tasks` 必须生成能区分 implementation order 与 validation grouping 的 task contract。
- task contract 至少支持：
  - `change_surface`
  - `implementation_wave`
  - `validation_batch`
  - `validation_timing`
  - `requires_verify_before_next`
- `validation_timing` 支持：
  - `task_end`
  - `batch_end`
  - `wave_end`
- `verify.md` 必须从 per-task matrix 升级为 validation batch / wave plan，包含 batch scope、timing、tasks、acceptance mapping、required evidence、forbidden validation、rerun-policy placeholder。
- `/sdd:do` 必须区分 implementation status 与 verification status，允许低风险 batchable task 在 `implemented_pending_validation` 状态下继续推进后续独立 task。
- `/sdd:do` 必须在 preflight 中消费 dependency readiness、affected-file conflict、contract gaps、`requires_verify_before_next` 和 workflow gate blocker。
- workflow next-intent 必须优先推荐安全的 next implementation task；只有 batch / wave 达到验证边界时才推荐 `/sdd:test` batch / wave。
- `/sdd:test` 必须严格消费当前 `tasks.md` + `verify.md`，不生成、不刷新、不修复 verify contract。
- `sdd test task <task_id>` 保留兼容，但当 task 属于 batch 时应解释 batch routing，而不是无条件单 task 验证。
- batch / wave validation 必须把 shared evidence 映射回 `taskId + acceptanceRef`。
- workflow gate decision 必须使用 whole-batch / whole-wave scope。

## Acceptance criteria

- AC-1: `tasks.md` 能表达 task 的 implementation wave、validation batch、validation timing 与 verify-before-next 策略。
- AC-2: frontend-only/JSP-only task 默认可进入 batch-end validation，且不能声明 Maven/Gradle backend build validation。
- AC-3: `verify.md` 生成 validation batches / waves，并绑定 `based_on_tasks_contract_hash`。
- AC-4: `/sdd:do` 完成低风险 batchable task 后不会误导用户立即逐 task test。
- AC-5: status / next-intent 能在 batch 未完成时推荐继续 `/sdd:do`，在 batch ready 时推荐 `/sdd:test` batch / wave。
- AC-6: 高风险、依赖 verified behavior、`requires_verify_before_next: true` 的 task 仍然要求 task-end validation。
- AC-7: `/sdd:test` batch / wave 输出 validation environment session、validation wave run、acceptance evidence map 和 workflow gate decision。
- AC-8: validation PASS 不写回 `tasks.md` completed，不恢复 mechanical sync-back。
- AC-9: test failure repair 只保留分类和扩展点，完整 repair flow 延后。
- AC-10: Phase 8.3-8.18 focused regressions、CLI regression、typecheck 保持通过。

## State model

```text
not_started
  -> implementation_running
  -> implemented_pending_validation
  -> batch_ready_for_validation
  -> validation_running
  -> validation_pass | validation_blocked | validation_failed
```

状态语义：

- `implemented_pending_validation`：实现已完成，但验证按 batch / wave 延后；这不是 PASS。
- `batch_ready_for_validation`：batch 内 required tasks 已满足验证前置，可运行 `/sdd:test` batch / wave。
- `validation_pass`：validation 与 workflow gate 满足当前验证范围；是否 ship-ready 仍由 `/sdd:ship` 判断。
- `validation_blocked` / `validation_failed`：失败修复路径待后续 phase 完整设计，本 phase 只要求可见与不误写完成态。

## Out of scope

- `/sdd:do` 并行实现。
- repair run / repair queue / repair plan 完整落地。
- `/sdd:test` 自动改合约。
- validation 结果自动写回 `tasks.md`。
- sync-back happy path。
- Phase 10 code graph gate。
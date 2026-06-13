# Phase 8.26 — Validation Evidence Cache and Batch Performance

## 定位

Phase 8.26 在 8.21–8.24 正确性与可观测性稳定后，优化批量验证耗时与重复 validation artifact 输出。核心不是取消 hash，而是为 deterministic validation 建立安全 cache key、target closure 与 batch-level evidence reuse，避免每个 task 机械重复相同验证。

## 依赖

- Phase 8.19：batch/wave validation orchestration。
- Phase 8.23：EvidenceSet / SelectionPointer。
- Phase 8.24：validation step observability。
- Phase 9 可选：code graph signals 可辅助 target closure，但不得成为本 phase 必需依赖。

## 范围

1. Validation cache key：command、cwd、env fingerprint、tool version、verify contract hash、source/module hash、acceptance refs、target closure。
2. Batch-level evidence reuse：同 batch 内相同验证只执行一次，映射回多个 task。
3. Deterministic command policy：只缓存明确 deterministic 且输入闭包完整的 command。
4. Failure attribution：batch validation fail 必须定位到 affected tasks/acceptance refs。
5. Cache inspect/doctor：显示 hit/miss/unsafe reason。

## 非目标

- 不缓存非确定性命令、外部服务验收、人工验收。
- 不把 cache hit 当作绕过 gate；cache hit 仍生成 accepted evidence mapping。
- 不要求 Phase 10 code graph。
- 不删除历史 artifacts。

## 交付物

- Validation cache table/model。
- Cache key builder。
- Batch validation execution planner。
- Cache hit evidence mapping。
- Doctor/inspect visibility。

## 验收标准

- AC-1：同 batch 内相同 Maven/Node/static check 只执行一次。
- AC-2：source/verify/task contract hash 变化后 cache miss。
- AC-3：env/tool version 变化后 cache miss 或 unsafe。
- AC-4：cache hit 生成 evidence mapping，不生成重复长 artifact。
- AC-5：外部/人工/不确定 command 不缓存。

## 可被下游引用的产物

- `../phase8.26-spec.md`
- `../phase8.26-plan.md`
- `../phase8.26-tasks.md`
- `../phase8.26-validation.md`

## 关键实现文件

- `packages/core/src/verification/test-runtime.ts`
- `packages/core/src/verification/validation-wave.ts`
- `packages/core/src/storage/runtime-store.ts`
- `packages/core/src/workflow-gate/evidence-packet.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/cli/src/renderers/*`

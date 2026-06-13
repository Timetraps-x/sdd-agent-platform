# Phase 8.24 — Runtime Performance and Validation Observability

## 定位

Phase 8.24 解决 0.4.1 真实项目“看起来很慢”的可观测性问题。SQLite/hash 本身不是主要瓶颈；主要耗时来自 human wait、open run gap、host/subagent silence、validation command 与 workflow gate 混合展示。本 phase 建立 active/waiting/blocked/validation duration 分解和 validation step 记录，让用户能判断慢在哪里。

## 依赖

- Phase 7.3：workflow state resolver fast path。
- Phase 7.5：test runtime / `test_runs` / `test_steps`。
- Phase 8.21：truth/gate correctness。
- Phase 8.23：accepted evidence selection 可解释。

## 范围

1. run duration 分解：elapsed、active runtime、validation、waiting、blocked、queue/bind。
2. event gap attribution：长 gap 必须能归类为 waiting/user/host/runtime/unknown。
3. `test_steps` 正常持久化，记录 command、start/end、exitCode、duration、output digest。
4. status/run inspect 展示性能摘要。
5. doctor 检测异常 open run、长无输出、validation command 超时风险。
6. 不改变 gate 语义，只提升解释与局部性能。

## 非目标

- 不实现 validation cache；属于 Phase 8.26。
- 不实现 host timeout UX；属于 Phase 8.20。
- 不引入外部 APM。
- 不把性能 warning 作为 release gate blocker，除非明确配置 release-critical。

## 交付物

- Runtime timing model。
- Test step persistence 修复。
- Run inspect/status performance renderer。
- Doctor performance checks。
- Regression fixtures 覆盖 13h wait gap、9s validation、blocked duration。

## 验收标准

- AC-1：run inspect 能区分 13h elapsed 中 active runtime 很短、waiting 很长。
- AC-2：test command duration 与 workflow elapsed duration 分开展示。
- AC-3：`test_steps` 不再为空，至少记录每条 validation command。
- AC-4：doctor 能提示 stale open run / long silent host invocation。
- AC-5：性能字段 additive，不破坏 JSON consumers。

## 可被下游引用的产物

- `../phase8.24-spec.md`
- `../phase8.24-plan.md`
- `../phase8.24-tasks.md`
- `../phase8.24-validation.md`

## 关键实现文件

- `packages/core/src/storage/runtime-store.ts`
- `packages/core/src/verification/test-runtime.ts`
- `packages/core/src/verification/validation-wave.ts`
- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/doctor/checks/*`
- `packages/cli/src/renderers/*`

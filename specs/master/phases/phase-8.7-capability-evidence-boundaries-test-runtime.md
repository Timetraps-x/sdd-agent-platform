# Phase 8.7 Capability Evidence Boundaries and Test Runtime

## 1. 定位

Phase 8.7 把 capability routing/output 与 `sdd test task` 的证据边界连接起来。专业能力输出可以帮助判断、补充 review/evidence requirement、形成 candidate evidence，但不能直接让任务 PASS。

本阶段的核心是防止 external skill、UI design note、review summary、performance suggestion 等非权威输出被误当成 runtime validation truth。

## 2. 依赖

- depends_on: Phase 8.6 Capability Routing and Progressive Disclosure Runtime
- blocks: Phase 8.8 Sync-back Capability Gate
- required_by: Phase 8.8, Phase 8.9

## 3. 范围

- 为 capability output 建立 evidence classification：accepted、candidate、quarantined、diagnostic、blocked。
- `sdd test task` 输出区分 command evidence、acceptance coverage、capability candidate evidence、external/quarantined evidence。
- professional domain 定义 evidence expectation，例如 security finding、performance benchmark、observability checklist、release readiness、UI/UX inspection、DB migration safety note。
- 保持现有 acceptance refs 和 command evidence 是 PASS 的核心依据。
- 缺 provenance、缺 acceptance mapping、quarantined source 不得形成 PASS。

## 4. 非目标

- 不改变 `sdd test task` 的主验证命令执行模型。
- 不让 reviewer/capability summary 替代真实验证证据。
- 不实现 sync-back apply 策略；那属于 Phase 8.8。
- 不把 Figma/UI 输出默认当成 release gate pass。

## 5. 交付物

- `specs/master/phase8.7-spec.md`
- `specs/master/phase8.7-plan.md`
- `specs/master/phase8.7-tasks.md`
- `specs/master/phase8.7-validation.md`
- capability evidence classification contract
- test-runtime integration and focused evidence tests

## 6. 验收标准

- capability output without acceptance refs 不会 PASS。
- external output without provenance 不会 PASS。
- quarantined evidence 可见但不可作为 accepted evidence。
- `sdd test task --json` 暴露 capability evidence classification。
- 文本输出能说明缺失的专业证据或被隔离的来源。

## 7. 可被下游引用的产物

- `specs/master/phases/phase-8.7-capability-evidence-boundaries-test-runtime.md`
- `specs/master/phase8.7-spec.md`
- `specs/master/phase8.7-plan.md`
- `specs/master/phase8.7-tasks.md`
- `specs/master/phase8.7-validation.md`
- capability evidence boundary contract

# Phase 8.25 — Migration and Recovery UX for Mixed 0.4.x Projects

## 定位

Phase 8.25 解决真实项目由 0.4.0 生成 spec/plan/tasks、再用 0.4.1 runtime 执行时出现的 contract/hash/artifact path 混合兼容问题。目标不是静默修复用户文档，而是让 SDD 明确识别 legacy contract、给出迁移计划、避免 strict-stale/replay/gate blocker 变成死循环。

## 依赖

- Phase 8.21：truth/gate correctness。
- Phase 8.22：replay/liveness。
- Phase 8.23：accepted evidence set fallback/migration。
- Phase 8.18：migration UX 基线。

## 范围

1. 检测 mixed 0.4.x documents：legacy artifact refs、missing verify hash、old required_artifacts、manual validation command。
2. 输出 recovery plan：哪些文档需要刷新、哪些 run 会 strict-stale、哪些 evidence 可保留。
3. 提供 safe migration command 或 doctor guidance，默认 dry-run。
4. 对 legacy artifact refs 做显式 compatibility mapping，不再让用户猜 `specs/.../artifacts` vs `artifacts/...`。
5. Status 中解释 doc drift 与 contract drift 的差异。

## 非目标

- 不自动覆盖用户业务文档。
- 不把 legacy stale run 当 accepted truth。
- 不删除旧 run/artifact。
- 不绕过 contract hash。

## 交付物

- Mixed-version detector。
- Migration/recovery plan renderer。
- Legacy artifact ref diagnostics。
- Doctor checks。
- Optional dry-run fixer for mechanical path/hash refresh。

## 验收标准

- AC-1：0.4.0 tasks + 0.4.1 verify/runtime 项目能得到明确 migration plan。
- AC-2：legacy required artifact path 被诊断为 path contract mismatch，并给出 run-relative replacement。
- AC-3：strict-stale reason 显示是哪一类 contract hash 变化导致。
- AC-4：migration dry-run 不写文件。
- AC-5：用户可以按 plan 刷新 T1 evidence 并继续 T2，不进入 dead-loop。

## 可被下游引用的产物

- `../phase8.25-spec.md`
- `../phase8.25-plan.md`
- `../phase8.25-tasks.md`
- `../phase8.25-validation.md`

## 关键实现文件

- `packages/core/src/doctor/doctor.ts`
- `packages/core/src/workflow-state/latest-eligible-run.ts`
- `packages/core/src/sdd-docs/document-hashes.ts`
- `packages/core/src/config/starter-documents.ts`
- `packages/cli/src/commands/*`
- `packages/cli/src/renderers/*`

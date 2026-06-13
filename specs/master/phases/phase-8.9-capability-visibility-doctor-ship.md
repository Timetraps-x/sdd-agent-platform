# Phase 8.9 Capability Visibility in Status, Doctor and Ship

## 1. 定位

Phase 8.9 把 professional capability runtime 的状态、gap、source provenance、quarantine 和 release readiness 暴露到 status、doctor 和 ship。

本阶段让用户和 AI host 能看到专业能力是否被正确选择、证据是否齐备、外部来源是否安全，以及发布前是否还有 release-critical capability gap。

## 2. 依赖

- depends_on: Phase 8.8 Sync-back Capability Gate
- blocks: Phase 8.10 Workflow UX and AI Host Adapter Contract
- required_by: Phase 8.10

## 3. 范围

- `sdd status` 展示 active professional domains、selected packs、source provenance、quarantine warnings、evidence readiness、next action。
- `sdd doctor` 检查 missing baseline pack、unsafe source、missing provenance、quarantine misuse、stale capability decision、adapter compatibility。
- `sdd ship --dry-run` 检查 release-critical capability gaps：security、performance、observability、release、DB/data、UI/UX 等。
- 输出保持 compact；详细材料只在 JSON/verbose 或专门 inspect 命令中展开。
- absent-safe：没有 capability projection 的旧项目不能崩溃。

## 4. 非目标

- 不把 status 变成 gate 命令。
- 不让 doctor 自动修复 external source。
- 不让 ship 接受 non-authoritative external output 作为 pass。
- 不新增 host-specific projection；那属于 Phase 8.10。

## 5. 交付物

- `specs/master/phase8.9-spec.md`
- `specs/master/phase8.9-plan.md`
- `specs/master/phase8.9-tasks.md`
- `specs/master/phase8.9-validation.md`
- status/doctor/ship capability visibility
- focused status/doctor/ship regression tests

## 6. 验收标准

- status 能 compact 展示 capability health 和 next action。
- doctor 能定位 capability/source/adapter/provenance 问题。
- ship 能阻断 release-critical capability gaps。
- 新旧项目 absent-safe。
- JSON 输出保留机器可读 capability diagnostics。

## 7. 可被下游引用的产物

- `specs/master/phases/phase-8.9-capability-visibility-doctor-ship.md`
- `specs/master/phase8.9-spec.md`
- `specs/master/phase8.9-plan.md`
- `specs/master/phase8.9-tasks.md`
- `specs/master/phase8.9-validation.md`
- capability visibility diagnostics

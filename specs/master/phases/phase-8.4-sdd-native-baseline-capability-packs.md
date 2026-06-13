# Phase 8.4 SDD-native Baseline Capability Packs

## 1. 定位

Phase 8.4 在 Phase 8.3 的 domain contract 上提供 SDD-native baseline capability packs。baseline pack 是平台原生的专业能力材料与边界契约，不是 Claude Code skill 投影。

这些 pack 借鉴 Claude Code skill 的设计原则：metadata-first discovery、progressive disclosure、thin entrypoint、supporting material on demand、clear invocation boundary，但保持 SDD 自身的 capability/material/reviewer/evidence runtime。

## 2. 依赖

- depends_on: Phase 8.3 Professional Capability Domain Contract
- blocks: Phase 8.6 Capability Routing and Progressive Disclosure Runtime
- required_by: Phase 8.6, Phase 8.7, Phase 8.8, Phase 8.9

## 3. 范围

- 为 11 个 professional domains 提供 thin but useful baseline packs。
- 每个 pack 包含适用阶段、触发条件、输入上下文、输出 artifact/evidence 形态、禁止用途、load policy、context budget 和 provenance。
- pack 默认 summary-only 或 route_when_triggered，避免 baseline 变成大 prompt。
- baseline pack 必须可被 catalog validation 检查。
- UI/UX、frontend、backend、DB、安全、性能、观测、发布等领域必须一视同仁，不以 backend-heavy 案例为中心。

## 4. 非目标

- 不把 baseline pack 生成为 `.claude/skills/*`。
- 不把外部 skill 内容复制进 baseline。
- 不实现 capability route runtime；那属于 Phase 8.6。
- 不让 baseline pack 直接关闭测试、sync-back 或 ship gate。

## 5. 交付物

- `specs/master/phase8.4-spec.md`
- `specs/master/phase8.4-plan.md`
- `specs/master/phase8.4-tasks.md`
- `specs/master/phase8.4-validation.md`
- SDD-native baseline pack registry
- catalog validation coverage for all 11 domains

## 6. 验收标准

- 11 个 required domains 至少各有一个 baseline pack。
- 每个 pack 都声明 load policy、context budget、source/provenance 和 forbidden authority。
- pack 输出只能作为 advisory、review requirement 或 evidence candidate，不能直接成为 workflow truth。
- catalog CLI/JSON 输出保持紧凑，不内联完整材料。

## 7. 可被下游引用的产物

- `specs/master/phases/phase-8.4-sdd-native-baseline-capability-packs.md`
- `specs/master/phase8.4-spec.md`
- `specs/master/phase8.4-plan.md`
- `specs/master/phase8.4-tasks.md`
- `specs/master/phase8.4-validation.md`
- baseline capability pack registry

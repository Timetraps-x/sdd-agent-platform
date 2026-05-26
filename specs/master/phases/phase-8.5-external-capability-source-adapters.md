# Phase 8.5 External Capability Source Adapters

## 1. 定位

Phase 8.5 把 Claude Code、Codex、OpenCode、Figma、UI/UX specialist skills、MCP tools、CLI tools 和开源 prompt/agent/skill packs 建模为 external capability sources / adapters。

外部能力可以被发现、路由、引用、隔离、验证和记录 provenance，但默认不能成为 SDD lifecycle truth。

## 2. 依赖

- depends_on: Phase 8.3 Professional Capability Domain Contract
- depends_on: Phase 8.4 SDD-native Baseline Capability Packs
- blocks: Phase 8.6 Capability Routing and Progressive Disclosure Runtime
- required_by: Phase 8.6, Phase 8.7, Phase 8.8, Phase 8.10

## 3. 范围

- 扩展 capability source / skill capability / host adapter contract，加入 permissions、provenance、quarantine status、host compatibility、allowed evidence type、forbidden authority。
- 外部来源默认 quarantine 或 attribution required，除非明确是内置可信源。
- 支持把 `ui-ux-pro-max`、Figma 等作为可配置 external source，而不是硬编码默认能力。
- 为 Claude Code/Codex/OpenCode 的 host capability 预留 adapter 语义，但行为不明确时先调研再实现。
- doctor/validate 能报告 unsafe、unknown、quarantined、missing provenance source。

## 4. 非目标

- 不自动下载、执行或导入外部 skill 包。
- 不把外部 prompt/skill 大段内联进 core prompt。
- 不允许外部 source 覆盖 lifecycle risk、stage completion、sync-back apply 或 ship gate。
- 不猜测 Codex/OpenCode/Figma 的未验证行为。

## 5. 交付物

- `specs/master/phase8.5-spec.md`
- `specs/master/phase8.5-plan.md`
- `specs/master/phase8.5-tasks.md`
- `specs/master/phase8.5-validation.md`
- external source/adapter policy contract
- runtime validation and registry visibility for quarantine/provenance

## 6. 验收标准

- external source 能表达 permissions、provenance、quarantine、compatibility、forbidden authority。
- unsafe/quarantined source fail closed。
- external output 只能进入 advisory 或 evidence candidate，不直接 PASS。
- 未调研清楚的 host adapter 标记为 unsupported/future_adapter，而不是静默降级。

## 7. 可被下游引用的产物

- `specs/master/phases/phase-8.5-external-capability-source-adapters.md`
- `specs/master/phase8.5-spec.md`
- `specs/master/phase8.5-plan.md`
- `specs/master/phase8.5-tasks.md`
- `specs/master/phase8.5-validation.md`
- external capability source / adapter policy contract

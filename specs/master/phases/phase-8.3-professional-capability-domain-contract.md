# Phase 8.3 Professional Capability Domain Contract

## 1. 定位

Phase 8.3 建立 SDD 专业能力域契约，把真实软件交付中的专业能力从笼统的 agent/skill 能力升级为可路由、可审计、可被证据约束的 domain contract。

本阶段不解决某个具体业务返工问题，也不把失败案例硬编码成 workflow gate；它把可复用的专业判断能力建模为 SDD runtime 可消费的契约。

## 2. 依赖

- depends_on: Phase 8.1 Contract / Projection Foundation
- depends_on: Phase 8.2 Lifecycle Risk Decision and Human-Readable Gates
- blocks: Phase 8.4 SDD-native Baseline Capability Packs
- required_by: Phase 8.4, Phase 8.6, Phase 8.7, Phase 8.8, Phase 8.9

## 3. 范围

- 定义 11 个 required professional domains：solution-design、architecture-design、backend-engineering、frontend-engineering、db-data-engineering、testing-quality-engineering、security-engineering、performance-engineering、observability-engineering、release-engineering、ui-ux-product-design。
- 保留现有 workflow/meta capabilities，例如 norm discovery、uncertainty resolution、verification design、evidence collection、context curation。
- 为 professional domain 明确 stage scope、输入、输出、authority、risk tags、material policy、provenance、evidence expectations。
- 让 capability catalog 可以表达 domain group，而不是把所有能力混成一组字符串。
- 明确 professional capability 只能影响 routing、material selection、review/evidence requirements，不能覆盖 lifecycle risk decision。

## 4. 非目标

- 不实现 baseline pack 详细内容；那属于 Phase 8.4。
- 不实现外部 skill/adapter 接入；那属于 Phase 8.5。
- 不把 professional capability 输出直接作为 PASS、sync-back 或 ship 依据。
- 不引入 code graph、embedding store 或图数据库。
- 不重写 agent/team/subagent lifecycle authority。

## 5. 交付物

- `specs/master/phase8.3-spec.md`
- `specs/master/phase8.3-plan.md`
- `specs/master/phase8.3-tasks.md`
- `specs/master/phase8.3-validation.md`
- professional capability domain contract in core registry/types
- focused catalog validation tests

## 6. 验收标准

- 11 个 professional domains 都有稳定 id 和契约字段。
- 现有 workflow/meta domains 保持兼容。
- catalog validation 能发现缺失 domain、重复 id、无效 material reference、无效 authority。
- professional domains 不具备 final risk decision、stage completion、sync-back apply 或 ship pass authority。
- CLI/JSON 输出可以看到 professional domain 但不会展开为大 prompt。

## 7. 可被下游引用的产物

- `specs/master/phases/phase-8.3-professional-capability-domain-contract.md`
- `specs/master/phase8.3-spec.md`
- `specs/master/phase8.3-plan.md`
- `specs/master/phase8.3-tasks.md`
- `specs/master/phase8.3-validation.md`
- core professional capability domain contract

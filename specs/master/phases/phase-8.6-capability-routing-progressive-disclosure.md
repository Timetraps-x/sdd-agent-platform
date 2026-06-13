# Phase 8.6 Capability Routing and Progressive Disclosure Runtime

## 1. 定位

Phase 8.6 让 professional capabilities 进入 SDD task routing 和 context/material selection。平台需要知道一个 task 需要哪些专业能力、哪些 baseline packs、哪些 external sources 被考虑或拒绝，以及为什么。

本阶段强调 progressive disclosure：只在触发条件、风险、阶段和上下文预算需要时加载能力摘要或材料，避免把 baseline 变成大 prompt。

## 2. 依赖

- depends_on: Phase 8.4 SDD-native Baseline Capability Packs
- depends_on: Phase 8.5 External Capability Source Adapters
- blocks: Phase 8.7 Capability Evidence Boundaries
- required_by: Phase 8.7, Phase 8.8, Phase 8.9

## 3. 范围

- 基于 stage、task risk、affected files、project stack、validation needs、uncertainty、context budget 选择 professional domains 和 packs。
- 输出 capability routing decision：selected domains、selected packs、external sources considered/rejected、reason、evidence requirements、permission ceiling。
- 与现有 router、context-offload、command-team runtime 集成。
- 保留 lifecycle risk decision 的 authority；capability route 是 advisory/evidence planning。
- 支持 UI/UX task、frontend task、security task、DB task、release task 等不同触发路径。

## 4. 非目标

- 不执行外部 skill/tool。
- 不把 route decision 当作完成证据。
- 不把所有 professional packs 默认加载到上下文。
- 不引入新的 lifecycle owner 或 subagent authority。

## 5. 交付物

- `specs/master/phase8.6-spec.md`
- `specs/master/phase8.6-plan.md`
- `specs/master/phase8.6-tasks.md`
- `specs/master/phase8.6-validation.md`
- capability routing decision model
- progressive disclosure integration with router/context runtime

## 6. 验收标准

- 简单任务不会加载所有 11 个 packs。
- UI/UX、security、DB、release 等任务能触发对应专业能力。
- rejected external sources 有明确 reason。
- route JSON 可解释 selected/rejected capability 和 evidence requirements。
- route 结果不绕过 lifecycle risk gate。

## 7. 可被下游引用的产物

- `specs/master/phases/phase-8.6-capability-routing-progressive-disclosure.md`
- `specs/master/phase8.6-spec.md`
- `specs/master/phase8.6-plan.md`
- `specs/master/phase8.6-tasks.md`
- `specs/master/phase8.6-validation.md`
- capability routing decision projection

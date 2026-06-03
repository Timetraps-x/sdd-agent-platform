# Phase 8.28 — Full Lifecycle Professional Capability Adoption

## 定位

Phase 8.28 将 Phase 8.3–8.9 的 professional capability 从 do/test 局部 routing 扩展到完整 SDD lifecycle：spec、plan、tasks、do、test、sync-back、ship。真实项目中“新增页面为何不是前端页面先行”暴露的是专业能力没有在需求、方案、任务拓扑、验证边界、release risk 中持续生效。

本 phase 不改变最终 authority：capability/subagent/skill/advisor 只能提供 review/proposal/evidence，最终推进仍由 SDD contract/gate/runtime evidence 决定。

## 依赖

- Phase 8.3：professional capability domain contract。
- Phase 8.4：SDD-native baseline capability packs。
- Phase 8.5：external capability source adapters。
- Phase 8.6：capability routing/progressive disclosure。
- Phase 8.7–8.9：capability evidence boundaries/status/doctor/ship。
- Phase 8.21–8.27：truth/gate/evidence/repair 稳定。

## 范围

1. Baseline domains：solution design、architecture design、backend、frontend、DB/data、testing/quality、security、performance、observability、release engineering、UI/UX。
2. Lifecycle hooks：
   - `spec.capability_review`
   - `plan.capability_strategy`
   - `tasks.capability_topology`
   - `do.capability_execution`
   - `test.capability_validation`
   - `sync_back.capability_completion_policy`
   - `ship.capability_release_risk`
3. Capability adoption record：adopted/rejected/unresolved + reason + final_authority。
4. Spec/plan/tasks templates include capability review requirements when risk/domain matches。
5. Status/doctor/ship expose lifecycle capability gaps。

## 非目标

- 不让 external/user-global skill 自动执行或拥有 authority。
- 不把 Claude Code skill prompt 复制进 SDD baseline。
- 不强制每个小改动走所有 capability reviews。
- 不用 one-off business gates 代替 reusable capability model。

## 交付物

- Lifecycle capability hook contract。
- Capability adoption record runtime model。
- Templates/instructions/route updates。
- Status/doctor/ship capability lifecycle visibility。
- Realistic cases：frontend-first、DB migration、security-sensitive API、performance-critical query、release-risk change。

## 验收标准

- AC-1：spec 阶段能发现 UI/UX/frontend/backend/DB/security 等 domain review need。
- AC-2：plan 阶段能记录 capability strategy 与采纳/拒绝理由。
- AC-3：tasks 阶段能影响 task topology、validation timing、required artifacts。
- AC-4：do/test 阶段能路由 capability material/advisory evidence，但不授予 gate authority。
- AC-5：sync-back/ship 能显示 unresolved release-critical capability gaps。
- AC-6：低风险小改动不被强制完整 capability ceremony。

## 可被下游引用的产物

- `../phase8.28-spec.md`
- `../phase8.28-plan.md`
- `../phase8.28-tasks.md`
- `../phase8.28-validation.md`

## 关键实现文件

- `packages/core/src/router/*`
- `packages/core/src/ai-tools.ts`
- `packages/core/src/instructions.ts`
- `packages/core/src/config/starter-documents.ts`
- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/core/src/lifecycle/ship.ts`
- `.claude/commands/sdd/*`
- `.claude/skills/sdd/SKILL.md`

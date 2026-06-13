# Phase 8.28 Spec — Full Lifecycle Professional Capability Adoption

## 背景

用户明确要求：专业能力不应只前移到 plan/tasks，也不应只在 do-stage agent routing 生效；应影响从 spec 到 ship 的完整 workflow 生命周期。真实新增页面场景只是代表：如果 frontend/UI capability 没有在 spec/plan/tasks/test/ship 中持续参与，最终 workflow 会在错误边界上推进。

## Capability domains

Baseline required domains：

1. solution_design
2. architecture_design
3. backend
4. frontend
5. db_data
6. testing_quality
7. security
8. performance
9. observability
10. release_engineering
11. ui_ux

## Lifecycle hooks

### spec.capability_review

识别需求质量、领域影响、缺失验收、UI/UX/安全/数据/性能风险。

### plan.capability_strategy

决定哪些 domain 参与方案设计，记录采纳/拒绝理由。

### tasks.capability_topology

影响 task 拆分、implementation order、validation batch、required artifacts、requires_verify_before_next。

### do.capability_execution

路由实现材料、agent/skill candidate evidence、专业 checklist。

### test.capability_validation

将 capability expected outputs 映射到 validation commands、review gates、acceptance evidence。

### sync_back.capability_completion_policy

判断 capability evidence 是否足以进入 decision card / apply。

### ship.capability_release_risk

release-critical capability gaps 进入 ship readiness blocker/warning。

## Adoption record

```ts
interface CapabilityAdoptionRecord {
  id: string;
  branchSlug: string;
  lifecycleStage: 'spec' | 'plan' | 'tasks' | 'do' | 'test' | 'sync_back' | 'ship';
  capabilityDomain: string;
  sourceId?: string;
  status: 'adopted' | 'rejected' | 'unresolved';
  reason: string;
  evidenceRefs: string[];
  finalAuthority: 'sdd_contract' | 'sdd_gate';
}
```

## 功能需求

### FR-1 Lifecycle route

每个 lifecycle command 都能查询 relevant capability domains，但按 risk/profile 渐进披露。

### FR-2 Adoption required for release-critical domains

如果 task/plan 标记 release-critical capability domain，则 ship 前必须有 adopted 或 explicitly rejected with accepted rationale；unresolved blocks ship。

### FR-3 External skill boundary

External/user-global/project skills 只能作为 source/material/candidate evidence，不能关闭 lifecycle stage。

### FR-4 Templates

spec/plan/tasks/verify starter docs 增加轻量 capability sections，不制造长 prompt 模板。

### FR-5 Visibility

status/doctor/ship 显示 capability lifecycle coverage。

## 不变量

- SDD gate 是 final authority。
- Capability adoption 是决策记录，不是自动 PASS。
- Low-risk direct lifecycle 不强制全域审查。

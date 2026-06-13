# Phase 8.28 Plan — Full Lifecycle Professional Capability Adoption

## 1. Capability hook registry

扩展现有 capability registry/router：

```ts
type CapabilityLifecycleHook =
  | 'spec.capability_review'
  | 'plan.capability_strategy'
  | 'tasks.capability_topology'
  | 'do.capability_execution'
  | 'test.capability_validation'
  | 'sync_back.capability_completion_policy'
  | 'ship.capability_release_risk';
```

为每个 baseline domain 声明适用 hooks、expected outputs、forbidden authority。

## 2. Adoption record storage

新增 runtime table 或 registry-backed record：

- branchSlug
- stage
- domain
- status
- reason
- evidenceRefs
- finalAuthority

可先存 SQLite additive table，后续 EvidenceSet 可引用。

## 3. Command integration

- `/sdd:spec`：输出 capability review prompts/material refs，记录 unresolved domain risks。
- `/sdd:plan`：记录 capability strategy，尤其 UI/frontend/backend/DB/security/performance。
- `/sdd:tasks`：根据 capability strategy 影响 task topology/validation_timing/required_artifacts。
- `/sdd:do`：路由 materials，不给 authority。
- `/sdd:test`：检查 capability expected outputs 与 validation evidence。
- `/sdd:sync-back`：decision card 展示 capability completion。
- `/sdd:ship`：release-critical unresolved gaps block。

## 4. Templates/instructions

文件：

- `packages/core/src/config/starter-documents.ts`
- `packages/core/src/instructions.ts`
- `.claude/commands/sdd/*.md`
- `.claude/skills/sdd/SKILL.md`

原则：短 section + progressive disclosure，不做长 best-practice 模板。

## 5. Doctor/status/ship

- status：capability lifecycle coverage summary。
- doctor：registry/source/quarantine/adoption consistency。
- ship：release-critical unresolved domains。

## 6. Validation scenarios

至少覆盖：

- frontend-first page workflow。
- DB/data migration workflow。
- security-sensitive endpoint。
- performance-sensitive report query。
- release engineering change。

## 风险

- 不能把 capability hooks 做成机械 ceremony；risk/profile 决定启用深度。
- external skills quarantine 边界必须保留。



function usesChineseInitDocs(value: string): boolean {
  return value === 'zh-CN';
}

export function renderInitSpecDocument(branch: string, timestamp: string, docsLanguage: string): string {
  const zh = usesChineseInitDocs(docsLanguage);
  const title = zh ? '# Spec: Project Onboarding / 项目入门' : '# Spec: Project Onboarding';
  const reframing = zh
    ? `Surface request: 初始化 SDD。\nReframed problem: 仓库需要一个安全可见的 SDD 入口，但这不是可执行产品需求。\nInferred intent: 在第一个真实变更前建立 spec/plan/tasks 的语义边界。\nObservable success: \`sdd status --branch ${branch}\` 能看到 starter documents，且后续实现不会把 onboarding scaffold 当作批准需求。`
    : `Surface request: initialize SDD.\nReframed problem: the repository needs a safe visible SDD entrypoint, but this is not an executable product requirement.\nInferred intent: establish semantic boundaries for spec, plan, and tasks before the first real change.\nObservable success: \`sdd status --branch ${branch}\` can see starter documents, and later implementation does not treat this onboarding scaffold as approved requirements.`;
  const unchanged = zh
    ? '不会授权实现代码、迁移、测试执行、发布或长期 backlog；第一个真实请求必须替换本 starter spec。'
    : 'This does not authorize implementation code, migrations, validation execution, release, or a long-lived backlog; the first real request must replace this starter spec.';
  const openQuestion = zh
    ? '第一个真实功能或变更请求是什么？'
    : 'What is the first real feature or change request?';
  return `---
template: sdd-init-onboarding-spec-v3
version: 3.0.0
contract: sdd-spec-doc-v3
sdd_managed_starter: true
---

${title}

## 0. Metadata

- spec_id: \`onboarding\`
- branch: \`${branch}\`
- source_request: \`Created by sdd init\`
- status: \`draft\`
- created_at: \`${timestamp}\`
- updated_at: \`${timestamp}\`

## 1. Problem Reframing / Intent Discovery

${reframing}

## 2. Change Delta

| Area | Before | After | Unchanged |
|---|---|---|---|
| SDD entry | no starter semantic documents | starter spec/plan/tasks/verify exist for \`${branch}\` | ${unchanged} |

## 3. Users / Actors

| Actor | Need / Expectation | Current Pain |
|---|---|---|
| repository maintainer | ${zh ? '安全可见的 SDD 入口' : 'safe visible SDD entrypoint'} | ${zh ? '还没有项目专属 SDD 请求' : 'no project-specific SDD request has been written yet'} |

## 4. Scope

### In Scope

- Confirm the project is initialized with visible starter semantic documents.
- Replace onboarding placeholders with a real spec, plan, and tasks before implementation.

### Out of Scope

- Implementation code, migrations, validation execution, release, commits, worktrees, or background agents.
- Long-term backlog management.

## 5. Requirements

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-1 | \`sdd init\` creates runtime config and starter semantic documents. | Must | init |
| FR-2 | \`sdd status --branch ${branch}\` can inspect the initialized branch without missing document gaps. | Must | status |

## 6. Acceptance Criteria

| ID | Acceptance | Evidence Target | Priority |
|---|---|---|---|
| AC-1 | \`sdd status --branch ${branch}\` reports starter spec, plan, and tasks documents as present. | CLI status output | Must |
| AC-2 | Existing user-authored semantic documents are preserved unless force is explicitly requested. | init preserve behavior | Must |

## 7. Non-goals / Invariants

- Do not treat onboarding as approval for product implementation.
- Do not infer a technical solution from this starter document.
- Keep runtime truth in runtime close/state; this Markdown remains a starter semantic artifact until replaced and accepted.

## 8. Open Questions / Ambiguity Ledger

| ID | Type | Question / Assumption | Route |
|---|---|---|---|
| Q-1 | blocking user decision | ${openQuestion} | replace this spec before plan |
| A-1 | assumption | starter docs are placeholders only | keep explicit in plan/tasks |
| D-1 | deferred to plan/tasks | concrete implementation surfaces and validation coverage | plan/tasks after real spec |

## 9. Close Quality Evidence

- problem_reframed: \`yes\`
- change_delta_defined: \`starter initialization only\`
- unchanged_behavior_defined: \`yes\`
- blocking_user_decisions_listed: \`yes\`
- ready_for_plan: \`false until replaced by a real request\`
`;
}

export function renderInitPlanDocument(branch: string, timestamp: string, docsLanguage: string): string {
  const zh = usesChineseInitDocs(docsLanguage);
  const title = zh ? '# Plan: Project Onboarding / 项目入门' : '# Plan: Project Onboarding';
  const strategy = zh
    ? '这是一份轻量 starter plan，占位用途是说明 plan 阶段必须在真实 spec 之后给出 grounded technical design，而不是直接授权实现或填满强合约表单。'
    : 'This is a lightweight starter plan. Its placeholder purpose is to show that plan must provide grounded technical design after a real spec, not directly authorize implementation or fill a heavy contract form.';
  const boundary = zh
    ? 'starter docs 是一个文档替换 rollback unit；不要把 spec、plan、tasks 分成互相覆盖的执行任务。'
    : 'starter docs are one document-replacement rollback unit; do not split spec, plan, and tasks into execution tasks that overwrite each other.';
  return `---
template: sdd-init-onboarding-plan-v3
version: 3.0.0
contract: sdd-plan-doc-v3
sdd_managed_starter: true
---

${title}

## 0. Metadata

- spec_id: \`onboarding\`
- plan_id: \`onboarding\`
- branch: \`${branch}\`
- status: \`draft\`
- created_at: \`${timestamp}\`
- updated_at: \`${timestamp}\`

## 1. Upstream Contract Trace

| Spec Source | Plan Response | Notes |
|---|---|---|
| FR-1 / FR-2 | starter initialization route | replace with real trace before implementation |
| AC-1 / AC-2 | status and preserve checks | starter evidence only |

## 2. Planning Problem / Strategy Framing

${strategy}

## 3. Current State Analysis

- The repository has SDD scaffolding but no accepted real change request.
- Current spec/plan/tasks are onboarding placeholders.
- Runtime close remains the authority for accepted stage artifacts.

## 4. Target Design Overview

Replace onboarding documents with project-specific spec, plan, and tasks before execution. The target plan must describe implementation surfaces, state/data/API impact, rollback, and validation coverage for the real request.

## 5. Change Topology / Responsibility Boundaries

| Boundary | Owner | Write Surface | Rollback Unit |
|---|---|---|---|
| onboarding document replacement | SDD editor | \`specs/${branch}/spec.md\`, \`specs/${branch}/plan.md\`, \`specs/${branch}/tasks.md\` | onboarding-documents |

${boundary}

## 6. Interface / API / Schema Impact

None for the starter scaffold. Re-evaluate after the first real spec.

## 7. State / Data / Migration Impact

None for the starter scaffold. Re-evaluate after the first real spec.

## 8. Validation Strategy

| Acceptance | Validation Method | Evidence |
|---|---|---|
| AC-1 | \`sdd status --branch ${branch}\` | document visibility status |
| AC-2 | preserve/force behavior | init behavior or focused test |

## 9. Risk Control

| Risk | Impact | Control |
|---|---|---|
| starter mistaken for implementation plan | vague work enters execute | require replacement spec/plan/tasks before implementation |
| split creates overlapping writers | rollback confusion | keep onboarding replacement as one rollback unit |

## 10. Rollback Strategy

Restore starter documents or replace all semantic documents coherently with reviewed real branch documents.

## 11. Implementation Notes

Do not implement source code from this plan. This plan only explains how to replace onboarding placeholders safely.

## 12. Open Plan Questions

- What is the first real feature or change request?
- Which implementation surfaces does the real request touch?
- Which validation evidence will close the real acceptance criteria?

## 13. Task-stage Constraints

Forbidden: task IDs, task lists, execution waves, dependency graph, \`workType\`, \`executionLane\`, \`sdd-task\` blocks, implementation checklist.

Tasks stage should create exactly the executable work-unit orchestration needed after a real plan exists. It must preserve writable ownership and rollback boundaries.

## 14. Close Quality Evidence

- implementation strategy contract: \`starter only\`
- upstream trace checked: \`starter\`
- writable ownership risk noted: \`yes\`
- ready_for_tasks: \`false until replaced by a real plan\`
`;
}

export function renderInitTasksDocument(branch: string, timestamp: string, docsLanguage: string): string {
  const zh = usesChineseInitDocs(docsLanguage);
  const title = zh ? '# Tasks: Project Onboarding / 项目入门' : '# Tasks: Project Onboarding';
  const boundary = zh
    ? 'Allowed scope 仅限于把 starter onboarding scaffold 替换为项目专属的 SDD spec、plan 和 tasks；不得直接进入实现。'
    : 'Allowed scope is limited to replacing this starter onboarding scaffold with project-specific SDD spec, plan, and tasks; do not proceed directly to implementation.';
  const completionEvidence = zh
    ? '更新后的 spec.md、plan.md、tasks.md diff，以及 `sdd status --branch ${branch}` 输出。'
    : 'Updated spec.md, plan.md, tasks.md diff plus `sdd status --branch ${branch}` output.';
  return `---
template: sdd-init-onboarding-tasks-v3
version: 3.0.0
contract: sdd-tasks-doc-v3
sdd_managed_starter: true
---

${title}

## 0. Metadata

- tasks_id: \`onboarding\`
- spec_id: \`onboarding\`
- plan_id: \`onboarding\`
- branch: \`${branch}\`
- status: \`draft\`
- created_at: \`${timestamp}\`
- updated_at: \`${timestamp}\`
- produced_by: \`sdd init\`

## 1. Projection Inputs

| Upstream Source | Accepted Ref / Hash | Projected Meaning |
|---|---|---|
| \`specs/${branch}/spec.md\` | \`starter\` | starter onboarding problem and non-implementation boundary |
| \`specs/${branch}/plan.md\` | \`starter\` | replace placeholders coherently before execute |

## 2. Projection and Split Strategy

- Projection rule: synthesize the starter spec/plan into one docs-only replacement task; do not copy the starter documents into the task body.
- Primary split axis: \`single onboarding replacement unit\`
- Split rationale: spec、plan、tasks placeholders must be replaced coherently before execute receives real implementation context.
- Merge rationale: splitting starter replacement can leave downstream stages with misleading partial context.
- Out of scope: implementation code, validation execution, worktrees, commits, sync-back, release.

## 3. Change Boundary / Rollback Map

| Change Surface / Domain Area | Primary Task | Other Touches | Boundary / Rollback Note |
|---|---|---|---|
| project SDD starter documents | \`ONBOARDING-1\` | \`None\` | replace the three starter docs together or restore them together |

No task overlap is allowed in this starter scaffold.

## 4. Execution Topology

| Wave | Tasks | Purpose | Dependency Gate |
|---|---|---|---|
| 1 | \`ONBOARDING-1\` | replace placeholders with real SDD documents | user provides the first real feature/change request |

## 5. Work Units

### ONBOARDING-1: Replace starter SDD documents with the first real request

#### Execution Signal

- Task kind: \`docs\`
- Primary lane: \`docs\`
- Supporting lanes: \`none\`
- Execute mode: \`document\`


#### Task Projection

- Outcome this task contributes to: the project has real spec、plan、tasks documents before any execute work starts.
- Current state: starter onboarding documents describe placeholders only.
- Target state: the first real request is projected into project-specific spec、plan、tasks documents.
- Plan decision to preserve: starter replacement is one coherent docs rollback unit, not implementation authorization.

#### Change Boundary

Allowed:

- replace \`specs/${branch}/spec.md\`
- replace \`specs/${branch}/plan.md\`
- replace \`specs/${branch}/tasks.md\`

Out of scope:

- source code changes
- validation command execution
- commits, release, sync-back, or worktree operations

Overlap / rollback note:

- ${boundary}

#### Implementation Direction

Use the user's first real feature or change request to replace the starter documents. The replacement tasks.md should project the accepted spec/plan meaning into execute-ready task briefs, not paste upstream text or expose platform schema as the main content.

- Start from: the user's first real feature or change request and the starter documents under \`specs/${branch}/\`.
- Change sequence:
  1. Replace starter spec with the real problem and acceptance meaning.
  2. Replace starter plan with the real implementation strategy and boundaries.
  3. Replace starter tasks with execute-ready task projections from the accepted spec/plan.
- Preserve: docs-only onboarding; no implementation authorization before real tasks are accepted.
- Avoid: source code changes, validation execution, commits, release, sync-back, or worktree operations.

#### Execute Readiness Check

After reading this task alone, execute should know:

- Where to start: \`specs/${branch}/spec.md\`, \`specs/${branch}/plan.md\`, and \`specs/${branch}/tasks.md\`.
- What to change first: replace the starter spec with the first real request.
- What behavior must change: placeholder SDD documents become project-specific accepted documents.
- What must not change: source code and release state stay untouched.
- How to know this task is complete: ${completionEvidence}

#### Runtime Anchors

\`\`\`sdd-task
id: ONBOARDING-1
status: pending
workType: docs
executionLane: docs
wave: 1
dependencies: []
primaryWritableOwnership:
  - specs/${branch}/spec.md
  - specs/${branch}/plan.md
  - specs/${branch}/tasks.md
touches:
  - specs/${branch}/spec.md
  - specs/${branch}/plan.md
  - specs/${branch}/tasks.md
completionEvidence:
  - ${completionEvidence}
failureRoute: tasks-revise
\`\`\`

#### Completion Evidence

${completionEvidence}

#### Validation Handoff

- Covered by: \`sdd status --branch ${branch}\`
- That validation must prove: the replacement documents are visible to runtime status.
- If validation fails:
  - revisit this task when: one of the starter documents was not replaced coherently.
  - revise tasks when: the starter replacement boundary is no longer docs-only.
  - revise plan/spec when: the first real request lacks enough problem or strategy context.

## 6. Dependency / Ordering Rationale

- \`ONBOARDING-1\` is the only starter task.
- The onboarding docs are one rollback unit because partial replacement can leave misleading downstream context.

## 7. Validation / Acceptance Coverage

| Projected Acceptance / Risk | Covered By | Coverage Meaning | Notes |
|---|---|---|---|
| starter documents are replaced coherently | \`ONBOARDING-1\`, \`sdd status --branch ${branch}\` | task | starter document visibility only |

This starter task has completion evidence but no independent product acceptance validation.

## 8. Failure Routing / Repair Policy

| Failure Type | Route | Reason |
|---|---|---|
| placeholder replacement incomplete | \`tasks-revise\` | starter task boundary is still docs-only |
| first real request unclear | \`spec-revise\` | accepted spec must define the real problem before planning |
| design boundary missing | \`plan-revise\` | accepted plan must define executable surfaces before task execution |

## 9. Open Execution Questions

- What is the first real feature or change request?
- Which docs language should the project use for long-lived SDD prose?

## 10. Tasks Close Quality Evidence

- accepted spec ref/hash checked: \`starter\`
- accepted plan ref/hash checked: \`starter\`
- task projection synthesizes starter spec/plan meaning: \`yes — docs-only replacement\`
- change boundaries and rollback map reviewed: \`yes — one onboarding rollback unit\`
- completion evidence defined: \`yes\`
- validation handoff mapped: \`yes — status visibility only\`
- task-review-agent verdict: \`not run for init scaffold\`
`;
}



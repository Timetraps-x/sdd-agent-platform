# Phase 10.11 Tasks-stage Redesign

## 1. 定位

Phase 10.11 以本文件为新的 tasks-stage 改造方案。若旧 `phase10.11-plan.md`、`phases/phase-10.11-tasks-stage-output-close.md` 或其他历史 Phase 10.11 文档与本文冲突，以本文为准。

本阶段目标不是增加更多能力包或 work-type agents，而是把 `/sdd:tasks` 改造成：

```text
tasks-manager
  -> writes executable tasks.md V3
  -> optional task-slicer side input
  -> task-review-agent pressure review
  -> runtime close accepts final tasks.md ref/hash
  -> execute consumes accepted tasks ref/hash + parsed work-unit read model
```

核心原则：

```text
Tasks.md 是 execute work-unit orchestration contract。
Tasks.md 不是长期项目管理 backlog。
Task boundary 优先按 writable ownership / rollback boundary 切。
Completion evidence 不等于 acceptance validation；不是每个 task 都必须独立可验证。
Agent pattern 要强，agent result 要轻，runtime boundary 才强 contract。
```

## 2. Tasks.md V3 目标

`tasks.md` 要把 runtime accepted `spec.md` + accepted `plan.md` 转成 `/sdd:execute` 可消费的工作单元、顺序、依赖、路由和交接。

Tasks.md 负责：

- accepted spec / plan trace；
- split strategy；
- writable ownership / rollback boundaries；
- execution topology；
- work units；
- dependency / ordering rationale；
- execute routing；
- completion evidence strategy；
- validation / acceptance coverage；
- failure routing / repair policy；
- open execution questions；
- close quality evidence。

Tasks.md 不负责：

- implementation code；
- running tests；
- declaring runtime accepted truth；
- making every work unit independently acceptance-verifiable；
- replacing execute-stage repair/review/validation evidence；
- becoming a broad backlog unrelated to accepted plan boundaries。

## 3. 推荐模板结构

```md
## 0. Metadata
## 1. Upstream Trace
## 2. Split Strategy
## 3. Writable Ownership / Rollback Boundaries
## 4. Execution Topology
## 5. Work Units
## 6. Dependency / Ordering Rationale
## 7. Execute Routing
## 8. Completion Evidence Strategy
## 9. Validation / Acceptance Coverage
## 10. Failure Routing / Repair Policy
## 11. Open Execution Questions
## 12. Tasks Close Quality Evidence
```

`Writable Ownership / Rollback Boundaries` 是 V3 的关键 section。它要求 tasks-stage 默认避免 `T1` 改 A、`T2` 又改 A 的拆分方式；同一个 rollback unit / writable file / module / data area 默认只能有一个 primary writer task。

如果多个 task 必须触碰同一处，必须显式记录：

```text
overlap reason
dependency order
rollback strategy
risky seam
是否必须合并为一个 task
```

## 4. Work unit 不是 acceptance unit

Tasks-stage 必须区分：

```text
completion evidence != acceptance validation
```

每个 task 都需要 completion evidence，让 execute 知道怎样证明这个 work unit 已完成；但不是每个 task 都必须独立完成 acceptance validation。

示例：

| Work type | Completion evidence | Acceptance validation |
|---|---|---|
| implementation | diff + review note + sanity check | 可由后续 test task / wave validation 覆盖 |
| test | test file/change + test command behavior | 本身可能就是 validation coverage 的一部分 |
| data-correction | dry-run/report/sample/rollback note | 可由 reconciliation or spot check 覆盖 |
| migration | migration script + dry-run/rollback plan | 可由 integration/migration validation 覆盖 |
| config | config diff + environment note | 可由 smoke/deploy check 覆盖 |
| docs | doc diff | 通常不需要 acceptance validation |
| investigation | findings note + decision route | 可能阻塞后续 task，不直接验收功能 |
| review-fix | targeted diff + review finding ref | 可由原 validation path 覆盖 |

Work type awareness 属于 agent process/checklist，不新增 `TaskWorkTypePack` 或 `ExecuteWorkTypePack`。

## 5. Agent 设计范式

Tasks-stage agent team 先按 agent pattern 设计，再把 implementation/test/data-correction/migration/config/docs/investigation awareness 内化到 agent process。

```text
stage-manager agent:
  tasks-manager

supporting evidence agent:
  task-slicer

supporting review agent:
  task-review-agent
```

不要把 work types 展开成固定大 agent team，也不要新增能力包层：

```text
implementation-task-agent
test-task-agent
data-correction-task-agent
migration-task-agent
rollback-agent
dependency-agent
validation-agent
TaskWorkTypePack
ExecuteWorkTypePack
```

## 6. tasks-manager

`tasks-manager` 是唯一 final `specs/<branch>/tasks.md` candidate author。

职责：

- verify accepted spec + accepted plan refs/hashes；
- extract executable surfaces from accepted plan；
- decide split strategy；
- preserve writable ownership / rollback boundaries；
- assign workType / executionLane；
- define dependencies / waves；
- define completion evidence；
- define validation coverage relationship；
- route unresolved execution questions；
- prevent backlog / implementation / validation-result leakage；
- reconcile `task-slicer` and `task-review-agent` findings；
- write final `specs/<branch>/tasks.md`；
- prepare manager closure request。

Process checklist：

```text
1. 哪些变更必须放在同一个 rollback unit？
2. 哪些 task 有 primary writable ownership？
3. 是否存在 T1/T2 修改同一文件、模块或数据区域？
4. 哪些 task 是 implementation / test / data-correction / migration / config / docs / investigation / review-fix？
5. 哪些 task 只需要 completion evidence，不需要独立 acceptance validation？
6. 哪些 validation 是 task-level、wave-level、acceptance-level 或 ship-level？
7. 哪些失败应该回 execute repair，哪些应该回 plan/tasks/spec？
```

禁止：

- implement code；
- run validation as completion evidence；
- force every task to be independently acceptance-verifiable；
- create a long-lived backlog outside accepted spec/plan；
- declare runtime accepted truth；
- treat slicer/reviewer side output as primary truth。

## 7. task-slicer

`task-slicer` 是 optional supporting evidence agent，不是 co-author。

触发条件：

- multiple writable surfaces；
- rollback boundary unclear；
- dependency/wave unclear；
- mixed execute work types；
- plan too large for obvious splitting；
- possible same-file/same-module/same-data overlap between tasks。

职责：

- propose split options；
- map writable ownership；
- identify rollback / overlap risk；
- explain dependency rationale；
- suggest workType / lane；
- identify tasks that should be grouped instead of split。

Agent result 保持轻量、人可读：

```md
## Summary
## Split Options
## Writable Ownership Map
## Rollback Risks
## Dependency Notes
## WorkType Notes
## Recommended Split
## Remaining Uncertainty
```

禁止：

- write final tasks.md；
- create authoritative task IDs；
- declare accepted truth；
- override tasks-manager judgment。

## 8. task-review-agent

`task-review-agent` 是 read-only pressure reviewer。

它检查：

- spec/plan fidelity；
- executable work unit clarity；
- writable ownership / rollback boundary；
- same-file/same-module/same-data overlap；
- dependency / wave rationale；
- workType / executionLane fit；
- completion evidence sufficiency；
- validation / acceptance coverage relationship；
- execute handoff readability；
- backlog / implementation / validation-result leakage；
- truth boundary。

Reviewer 输出轻量 review signal，不 co-author，不声明 runtime truth：

```md
## Verdict
## Blocking Findings
## Rollback Boundary Findings
## Split / Ordering Findings
## WorkType Findings
## Completion Evidence Findings
## Validation Coverage Findings
## Section-level Fixes
## Truth-boundary Notes
```

## 9. Work order 目标

### lightweight

```ts
stageManager: 'tasks-manager';
agentTeam: ['task-review-agent'];
requiredOutputKinds: ['tasks_review', 'manager_closure_request'];
```

### slicer-first

```ts
stageManager: 'tasks-manager';
agentTeam: ['task-slicer', 'task-review-agent'];
requiredOutputKinds: ['tasks_context', 'tasks_review', 'manager_closure_request'];
```

Full 的区别是 task-slicer 问题更深入，不是 agent team 更大。

## 10. Runtime boundary

Agent result 轻量，runtime boundary 严格。

Runtime close / artifact registration 只关心最小机器边界：

```text
tasks_context artifact frontmatter:
  kind
  producer
  targetRef?
  targetHash?

tasks_review artifact frontmatter:
  kind
  producer
  targetRef
  targetHash
  verdict
  blockingCount

manager_closure_request frontmatter:
  kind
  producer
  targetRef
  targetHash
  reviewRef
  reviewHash
  recommendation
```

Runtime close 接受 final `tasks.md` ref/hash，并生成 `tasks -> execute` handoff 与 parsed work-unit read model。execute 只消费 accepted tasks ref/hash + read model，不消费 task-slicer/task-review-agent 正文。

## 11. 代码落地点

新增/强化：

```text
agents/tasks-manager.md
agents/task-slicer.md
agents/task-review-agent.md
```

修改：

```text
templates/tasks-template.md
packages/core/src/config/starter-documents.ts
packages/core/src/stage-collaboration.ts
packages/core/src/stage-artifacts.ts
packages/core/src/evidence-runtime/coordination.ts
packages/core/src/instructions.ts
packages/core/src/ai-tools.ts
commands/sdd-tasks.md
workflows/tasks.yml
docs/stage/tasks.md
packages/core/src/stage-collaboration.test.ts
packages/core/src/config/init-project.test.ts
packages/core/src/instructions.test.ts
packages/core/src/ai-tools.test.ts
packages/cli/src/commands/cli-regression.test.ts
```

## 12. 验证目标

必须验证：

- build passes；
- focused tasks-stage tests pass；
- full regression passes；
- generated `/sdd:tasks` 不再表达 legacy planner/spec-reviewer；
- `TasksStageWorkOrder` exposes `tasks-manager + optional task-slicer + task-review-agent`；
- `requiredOutputKinds` 不为空；
- tasks V3 accepts mixed work types；
- tasks V3 rejects unsafe writable overlap unless justified；
- tasks V3 allows completion evidence without per-task acceptance validation；
- runtime close only accepts final tasks ref/hash and boundary facts；
- execute consumes accepted tasks refs/hashes and parsed work-unit read model。

## 13. 最终判定

Phase 10.11 成功标准：

```text
/sdd:tasks 不再表达 legacy planner/spec-reviewer/checkpoint drift。
tasks-manager 是唯一 final tasks author。
task-slicer 提供 optional split/rollback side input。
task-review-agent 做 independent pressure review。
tasks.md V3 是 execute work-unit orchestration contract。
tasks.md 优先保护 writable ownership / rollback boundaries。
tasks.md 支持 implementation/test/data-correction/migration/config/docs/investigation/review-fix 等 work types。
tasks.md 不强制每个 task 独立 acceptance-verifiable。
runtime close 只接受 canonical tasks.md ref/hash。
execute 只消费 accepted tasks ref/hash + parsed read model。
```

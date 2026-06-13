# Phase 10.10 Plan-stage Redesign

## 1. 定位

Phase 10.10 以本文件为新的 plan-stage 改造方案。若旧 `phase10.10-plan.md`、`phase-10.10-plan-stage-output-close.md` 或其他历史 Phase 10.10 文档与本文冲突，以本文为准。

本阶段目标不是补一个更复杂的 agent team，而是把 `/sdd:plan` 改造成：

```text
plan-manager
  -> writes high-density plan.md
  -> optional plan-scout(domain) side evidence
  -> plan-review-agent pressure review
  -> runtime close accepts final plan.md ref/hash
  -> tasks consumes accepted spec + accepted plan refs/hashes
```

核心原则：

```text
Plan.md 是 implementation strategy contract。
Plan.md 不是 task decomposition artifact。
Agent pattern 要强，agent result 要轻，runtime boundary 才强 contract。
```

## 2. Plan.md V3 目标

`plan.md` 要达到 V1 模板级内容密度，但不能退回旧 `Task Breakdown Rationale` 或 task list。

建议升级：

```yaml
template: sdd-plan-template-v3
contract: sdd-plan-doc-v3
```

Plan.md 负责：

- accepted spec trace；
- planning problem / strategy framing；
- current implementation map；
- target design overview；
- change topology / responsibility boundaries；
- interface / API / schema design；
- state / data / concurrency design；
- key decisions and alternatives；
- risk controls；
- validation strategy；
- rollout / rollback / compatibility；
- task-stage constraints；
- open questions / user decisions；
- close quality evidence。

Plan.md 不负责：

- task IDs；
- task list；
- execution waves；
- dependency graph；
- per-task acceptance；
- implementer handoff；
- validation execution result。

## 3. 推荐模板结构

```md
## 0. Metadata
## 1. Upstream Spec Trace
## 2. Planning Problem / Strategy Framing
## 3. Current Implementation Map
## 4. Target Design Overview
## 5. Change Topology / Responsibility Boundaries
## 6. Interface / API / Schema Design
## 7. State / Data / Concurrency Design
## 8. Key Design Decisions
## 9. Alternatives Considered
## 10. Risk Controls
## 11. Validation Strategy
## 12. Rollout / Rollback / Compatibility
## 13. Task-stage Constraints
## 14. Open Questions / User Decisions
## 15. Plan Close Quality Evidence
```

`Change Topology / Responsibility Boundaries` 是 V3 的关键 section，用来替代旧的 task breakdown 倾向。它说明哪些模块承担哪些责任、边界如何变化、哪些顺序/依赖是设计约束、哪些 risky seams 必须被 tasks-stage 保留，但不生成 task units。

## 4. 禁止 plan.md 变成 tasks list

禁止内容模式：

```text
Task 1
Task 2
T1
ONBOARDING-1
wave
dependencies
taskClass
```sdd-task
```

允许内容模式：

```text
ordering constraint
dependency rationale
task-stage constraint
atomic design boundary
validation coverage requirement
risky seam
```

判断标准：

```text
Plan 解释为什么这些边界、顺序和验证目标重要。
Tasks 才决定拆成哪些执行单元。
```

## 5. Agent 设计范式

Plan-stage agent team 先按 agent pattern 设计，再接入专业领域能力。

```text
stage-manager agent:
  plan-manager

supporting evidence agent:
  plan-scout(domain)

supporting review agent:
  plan-review-agent
```

不要把专业领域直接展开成固定大 agent team。以下旧形态应清理或降级为 domain capability：

```text
codebase-analysis-agent
architecture-agent
backend-engineering-agent
frontend-engineering-agent
database-transaction-agent
risk-validation-agent
```

## 6. plan-manager

`plan-manager` 是唯一 final `specs/<branch>/plan.md` candidate author。

职责：

- verify accepted spec ref/hash；
- extract planning problem；
- identify plan-stage design signals；
- select required `plan-scout` domains；
- synthesize current implementation map；
- synthesize target design；
- define responsibility boundaries；
- define interface/data/state/concurrency impact；
- define risk controls and validation strategy；
- prevent task-list leakage；
- reconcile `plan-review-agent` findings；
- write final `specs/<branch>/plan.md`；
- prepare manager closure request。

禁止：

- implement code；
- create task IDs / task graph / execution waves；
- run validation as completion evidence；
- declare runtime accepted truth；
- treat scout/reviewer side output as primary truth。

## 7. plan-scout(domain)

`plan-scout` 是一个 agent pattern，不是多个 agent id。

```text
agent id: plan-scout
domain: architecture-runtime | backend-api | frontend-ui | database-migration | security | performance | testing-validation
```

`plan-scout` read-only，按 domain pack 补专业 evidence、constraints、risks、validation hooks 和 remaining uncertainty。它不写 final plan，不做最终设计裁决，不决定 close。

Agent result 保持轻量、人可读：

```md
## Summary
## Domain
## Evidence
## Inferences
## Design Constraints
## Risks
## Validation Hooks
## Remaining Uncertainty
```

不要为每个 domain 设计重 result schema。

## 8. PlanScoutDomainPack

建议新增轻量 registry：

```text
packages/core/src/registries/plan-scout-domains.ts
```

Domain pack 是 scout 专业工作指引，不是 agent result contract。

```ts
interface PlanScoutDomainPack {
  id: PlanScoutDomain;
  triggerSignals: string[];
  evidenceToInspect: string[];
  designQuestions: string[];
  riskChecklist: string[];
  validationHooks: string[];
  planSectionsInfluenced: string[];
  outOfScope: string[];
}
```

内置 domains：

| Domain | 关注点 | 主要影响 section |
|---|---|---|
| architecture-runtime | runtime truth、stage responsibility、handoff/close/projection、state/event、recovery、observability | Current Map, Target Design, Change Topology, State/Data/Concurrency, Risk Controls |
| backend-api | service/controller/repository、DTO/schema/API、idempotency、error model、auth boundary、compatibility | Interface/API/Schema, Responsibility Boundaries, Validation, Compatibility |
| frontend-ui | component reuse、design system、interaction states、a11y、responsive、visual regression | Target Design, Change Topology, UI Contract, Validation |
| database-migration | schema、migration/backfill、transaction、locks、indexes、rollback、compat window | State/Data/Concurrency, Risk Controls, Rollout/Rollback, Validation |
| security | trust boundary、authn/authz、secret、input validation、logging、supply-chain、abuse cases | Risk Controls, Interface Design, Validation, Open Decisions |
| performance | SLO/budget、hot path、cache、query cost、queue、capacity、degradation | Target Design, Concurrency, Risk Controls, Validation, Rollout |
| testing-validation | test pyramid、contract/e2e、manual acceptance、CI gates、realistic env、recovery validation | Validation Strategy, Close Quality Evidence, Task-stage Constraints |

## 9. Domain 激活规则

由 `plan-manager` 根据 accepted spec 和本地证据选择 domain。

示例：

```text
UI / interaction / visual / accessibility
  -> frontend-ui

API / DTO / external contract
  -> backend-api

schema / persistence / migration / transaction
  -> database-migration

runtime / lifecycle / state machine / projection
  -> architecture-runtime

auth / permission / secret / untrusted input
  -> security

latency / throughput / large data / hot path
  -> performance

medium+ risk or unclear validation
  -> testing-validation
```

复杂度提升时增加 domain passes，不增加 agent id。

## 10. plan-review-agent

`plan-review-agent` 是 read-only pressure reviewer。

它检查：

- plan 是否覆盖 accepted spec；
- plan 是否达到 V1 级内容密度；
- current / target design 是否充分；
- responsibility boundaries 是否清楚；
- interface / data / state / concurrency 是否覆盖相关风险；
- alternatives / decisions / tradeoffs 是否明确；
- validation strategy 是否说明证据能证明什么、不能证明什么；
- task-stage constraints 是否足够；
- plan 是否泄漏成 tasks list。

Reviewer 输出轻量 review signal，不 co-author，不声明 runtime truth。

## 11. Work order 目标

### lightweight

```ts
stageManager: 'plan-manager';
agentTeam: ['plan-review-agent'];
planScoutDomains: [];
requiredOutputKinds: ['plan_review', 'manager_closure_request'];
```

### scout-first

```ts
stageManager: 'plan-manager';
agentTeam: ['plan-scout', 'plan-review-agent'];
planScoutDomains: ['architecture-runtime', 'testing-validation'];
requiredOutputKinds: ['plan_context', 'plan_review', 'manager_closure_request'];
```

### full

```ts
stageManager: 'plan-manager';
agentTeam: ['plan-scout', 'plan-review-agent'];
planScoutDomains: ['architecture-runtime', 'backend-api', 'database-migration', 'security', 'testing-validation'];
requiredOutputKinds: ['plan_context', 'plan_review', 'manager_closure_request'];
```

Full 的区别是 domain pack 更全，不是 agent team 更大。

## 12. Runtime boundary

Agent result 轻量，runtime boundary 严格。

Runtime close / artifact registration 只关心最小机器边界：

```text
plan_context artifact frontmatter:
  kind
  producer
  targetRef?
  targetHash?

plan_review artifact frontmatter:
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

不要把 scout/reviewer/manager 的正文 result 设计成重 contract。

## 13. 代码落地点

新增/强化：

```text
agents/plan-manager.md
agents/plan-scout.md
agents/plan-review-agent.md
packages/core/src/registries/plan-scout-domains.ts
```

修改：

```text
templates/plan-template.md
packages/core/src/config/starter-documents.ts
packages/core/src/stage-collaboration.ts
packages/core/src/stage-artifacts.ts
packages/core/src/evidence-runtime/coordination.ts
packages/core/src/instructions.ts
packages/core/src/ai-tools.ts
commands/sdd-plan.md
workflows/plan.yml
docs/stage/plan.md
packages/core/src/stage-collaboration.test.ts
packages/core/src/config/init-project.test.ts
packages/core/src/instructions.test.ts
packages/core/src/ai-tools.test.ts
packages/cli/src/commands/cli-regression.test.ts
```

## 14. 验证目标

必须验证：

- build passes；
- focused plan tests pass；
- full regression passes；
- generated `/sdd:plan` 不再固定六 agent team；
- `PlanStageWorkOrder` exposes `plan-manager + plan-scout + plan-review-agent`；
- `requiredOutputKinds` 不为空；
- plan V3 accepts high-density design sections；
- plan V3 rejects task list / `sdd-task` / task IDs / waves / dependencies；
- plan V3 allows task-stage constraints；
- runtime close only accepts final plan ref/hash and boundary facts；
- tasks instructions consume accepted spec + accepted plan refs/hashes only。

## 15. 最终判定

Phase 10.10 成功标准：

```text
/sdd:plan 不再表达旧 planner/spec-reviewer/checkpoint drift。
plan-manager 是唯一 final plan author。
plan-scout(domain) 提供专业 side evidence。
plan-review-agent 做独立 pressure review。
plan.md 达到 V1 内容密度。
plan.md 不包含 task decomposition。
runtime close 只接受 canonical plan.md ref/hash。
tasks 只消费 accepted spec + accepted plan refs/hashes。
```

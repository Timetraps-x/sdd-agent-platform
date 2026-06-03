# Phase 9.23 Runtime Control Plane Refactor

## 1. 背景

Phase 9 的真实验证已经证明 8 个内部 runtime stage 可以跑通：

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
```

验证同时确认了几个方向：

- `sync-back` 不应继续作为 active stage，也不应保留 legacy diagnostic / replay / recovery / inspect / apply surface。
- runtime close 不应生成或修改 Markdown。
- canonical docs 与 stage evidence 由 agent / stage-manager / host 产出。
- runtime 只写 SQLite runtime state、projection、event、gate、selection pointer。
- truthAlignment、truthReconciliation、accepted evidence selection、ship gate 替代旧 sync-back 语义。

后续调研进一步发现：当前代码已经有 SQLite、generic projections、run-state、stage run、handoff、test run、workflow gate、selection pointer 等底座，但还没有把 lifecycle stage、task status、validation status、evidence selection、agent-team plan、context pack、nextIntent 做成统一的一等 runtime truth。

因此本阶段目标不是重新设计 stage-manager / runtime / agent-team / skills 边界，而是把已经收敛的边界落实成可执行 runtime contract、read model、gate、projection 和验证矩阵。

## 2. 总体目标

用户可见工作流固定为 6 个 command bundle：

```text
spec -> plan -> tasks -> do -> test -> ship
```

runtime 内部可以继续保留 8 个 runtime stage/gate：

```text
spec, plan, tasks, verifies, do, test, goal-verify, ship
```

映射关系：

```text
/sdd:spec  -> spec
/sdd:plan  -> plan
/sdd:tasks -> tasks + verifies gate
/sdd:do    -> do
/sdd:test  -> test + goal-verify / truthAlignment gate
/sdd:ship  -> ship
```

核心原则：

- `current` 是事实：current lifecycle stage、task status、validation status、gate result、accepted evidence pointer 必须是 runtime authority。
- `next` 是建议：recommended next stage/task/validation unit 可以写入 SQLite，但它是 advisory projection，不是阻塞条件。
- 执行是否允许由 readiness/gate 判断，不由 nextIntent 判断。
- `.md` 不由 runtime 创作或修改。
- `.md` 也不是热路径状态源；agent/stage-manager/host 产出 `.md` 后提交 ref/content/hash 给 runtime 注册、校验、投影。

## 3. 非目标

本阶段不做：

- 不恢复或保留 `sync-back` legacy diagnostic surface。
- 不让 runtime 写 `spec.md`、`plan.md`、`tasks.md`、`verify.md` 或 `runs/<branch>/<stage>/*.md`。
- 不把所有 Markdown 全量搬进 SQLite。
- 不让 nextIntent 成为强制执行顺序。
- 不用 prompt 文案替代 runtime contract。
- 不把 skills/素材库设计成 workflow authority。

## 4. 职责边界

### 4.1 Runtime

Runtime 是 SDD workflow 的本地控制平面 / 应用服务层，负责：

- 注册 canonical docs 和 evidence 的 ref/hash/frontmatter/contract。
- 计算 document hash、task hash、validation unit hash、projection hash。
- 写 SQLite runtime state、projection、event、lock、gate result、selection pointer。
- 维护 lifecycle/task/validation/evidence 的 runtime truth。
- 计算 deterministic readiness、freshness、gate、minimal rerun frontier。
- 生成 advisory nextIntent projection。
- 生成 context pack 和 capability/team plan 的 runtime 输入。
- 提供 status、instructions、slash command、CLI renderer 的同源 projection。

Runtime 不负责：

- 创作或修改 `.md`。
- 替代 stage-manager 组织工作。
- 替代 agent-team 实现、review、debug、验证。
- 让 subagent 拥有 workflow 决策权。

### 4.2 Stage-manager

Stage-manager 是“大 agent”，负责：

- 读取 runtime context pack。
- 组织当前 bundle/stage 的工作。
- 选择或请求 agent-team。
- 选择 skills/素材。
- 协调 evidence 产出。
- 提交 closure request / correction request / review request。

Stage-manager 不直接：

- 推进 lifecycle stage。
- 修改 accepted evidence pointer。
- 把 task 标记 completed。
- 宣称 validation passed 或 ship ready。

### 4.3 Agent-team

Agent-team 是“小 agent”集合，负责具体执行：

- implementation。
- review。
- debug。
- validation。
- domain analysis。
- 产出 candidate evidence。

Agent-team 输出进入 evidence graph，先是 candidate；只有 runtime gate/selection 接受后才成为 accepted evidence。

### 4.4 Skills / 素材库

Skills / 素材库是 capability resource，包括：

- skill。
- template。
- checklist。
- reference。
- verifier。
- agent profile。
- domain material。

它们可被 stage-manager/agent-team 使用，也可被 runtime 记录选择原因，但不拥有 workflow state、gate、selection 权限。

### 4.5 Host / Claude Code

Host 负责实际工具执行：

- 编辑文件。
- 运行命令。
- 调用 subagent。
- 保存 agent-authored Markdown evidence。

Host 不应绕过 runtime gate 推进 workflow 状态。

## 5. 目标 runtime 数据模型

### 5.1 LifecycleRuntimeState

```ts
interface LifecycleRuntimeState {
  contract: 'sdd-lifecycle-runtime-state-v1';
  branch: string;
  profile: 'direct' | 'compact' | 'full' | 'research';
  currentBundle: 'spec' | 'plan' | 'tasks' | 'do' | 'test' | 'ship';
  currentRuntimeStage: 'spec' | 'plan' | 'tasks' | 'verifies' | 'do' | 'test' | 'goal-verify' | 'ship' | null;
  requiredBundles: string[];
  requiredRuntimeStages: string[];
  completedRuntimeStages: string[];
  blockedRuntimeStages: string[];
  activeRunId: string | null;
  nextIntentId: string | null;
  updatedAt: string;
}
```

它是 lifecycle current state 的 runtime authority。

### 5.2 TaskRuntimeState

```ts
interface TaskRuntimeState {
  contract: 'sdd-task-runtime-state-v1';
  branch: string;
  taskId: string;
  taskContractHash: string;
  status: 'not_started' | 'ready' | 'running' | 'implemented' | 'blocked' | 'failed' | 'stale' | 'superseded';
  activeRunId: string | null;
  acceptedEvidenceSetId: string | null;
  blockers: string[];
  staleReasons: string[];
  supersededByTaskHash: string | null;
  updatedAt: string;
}
```

它是 `T1 + taskContractHash` 的 runtime authority。

### 5.3 ValidationUnitRuntimeState

```ts
interface ValidationUnitRuntimeState {
  contract: 'sdd-validation-unit-runtime-state-v1';
  branch: string;
  validationUnitId: string;
  validationUnitHash: string;
  status: 'not_started' | 'ready' | 'running' | 'passed' | 'failed' | 'blocked' | 'stale' | 'superseded';
  coversTasks: string[];
  coversTaskHashes: Record<string, string>;
  acceptedEvidenceSetId: string | null;
  blockers: string[];
  staleReasons: string[];
  updatedAt: string;
}
```

它是 `V1 + validationUnitHash` 的 runtime authority。

### 5.4 TaskOrchestrationProjection

```ts
interface TaskOrchestrationProjection {
  contract: 'sdd-task-orchestration-projection-v1';
  branch: string;
  sourceRef: string;
  sourceDocumentHash: string;
  tasks: Array<{
    taskId: string;
    contractHash: string;
    boundaryHash: string;
    dependencyHash: string;
    capabilityHash: string;
    affectedFilesHash: string;
    dependsOn: string[];
    plannedOrder: number | null;
    implementationWave: string | null;
    validationStopPoint: 'task_end' | 'batch_end' | 'wave_end';
    capabilitySignals: string[];
    affectedFiles: string[];
    acceptanceRefs: string[];
  }>;
}
```

该 projection 由 `tasks.md` 注册/关闭事件生成，不应在 `sdd status` 热路径重新解析全量 Markdown。

### 5.5 ValidationUnitProjection

```ts
interface ValidationUnitProjection {
  contract: 'sdd-validation-unit-projection-v1';
  branch: string;
  sourceRef: string;
  sourceDocumentHash: string;
  validationUnits: Array<{
    validationUnitId: string;
    validationUnitHash: string;
    coversTasks: string[];
    coRunGroup: string | null;
    requiredChecks: string[];
    evidenceRequirements: string[];
    passCriteria: string[];
    failRoutes: string[];
    resumeRules: string[];
  }>;
}
```

该 projection 由 `verify.md` 注册/关闭事件生成。`/sdd:test` 目标形态消费 `V1/V2`，不是 `task T1`。

### 5.6 EvidenceGraph 与 SelectionPointer

现有 `evidence_sets`、`evidence_set_items`、`selection_pointers` 可复用，但需要统一 service/API。

```ts
interface EvidenceRecord {
  evidenceId: string;
  branch: string;
  ref: string;
  hash: string;
  stage: string;
  producer: string;
  scopeKind: 'task' | 'validation_unit' | 'stage' | 'ship';
  scopeId: string;
  status: 'candidate' | 'accepted' | 'rejected' | 'superseded' | 'quarantined' | 'stale';
}
```

```ts
interface SelectionPointer {
  branch: string;
  scopeKind: 'task' | 'validation_unit' | 'stage' | 'ship';
  scopeId: string;
  selectedEvidenceSetId: string;
  reason: string;
  selectedAt: string;
}
```

下游 stage 不扫描目录，不取最新文件，只消费 accepted pointer。

### 5.7 NextIntentProjection

```ts
interface NextIntentProjection {
  contract: 'sdd-next-intent-v1';
  branch: string;
  primary: NextCandidate;
  alternatives: NextCandidate[];
  inputStateHash: string;
  projectionVersion: string;
  generatedAt: string;
}

interface NextCandidate {
  targetBundle: 'spec' | 'plan' | 'tasks' | 'do' | 'test' | 'ship';
  targetRuntimeStage: string | null;
  displayCommand: string;
  canonicalCommand: string;
  scopeKind: 'task' | 'validation_unit' | 'stage' | 'ship';
  scopeIds: string[];
  rank: number;
  reasons: string[];
  blockers: string[];
  allowed: boolean;
  advisoryOnly: boolean;
}
```

`nextIntent` 是建议性 projection。执行命令时不检查“是否是 recommended”，只检查目标是否 allowed / not blocked。

## 6. Manager / Team / Context / Capability contracts

### 6.1 StageManagerContract

```ts
interface StageManagerContract {
  contract: 'sdd-stage-manager-contract-v1';
  managerId: string;
  bundle: string;
  runtimeStages: string[];
  allowedInputs: string[];
  requiredContextPacks: string[];
  allowedOutputs: string[];
  requiredEvidenceKinds: string[];
  closureRequestSchema: string;
  forbiddenActions: string[];
}
```

### 6.2 AgentTeamPlan

```ts
interface AgentTeamPlan {
  contract: 'sdd-agent-team-plan-v1';
  branch: string;
  scopeKind: 'task' | 'validation_unit' | 'stage';
  scopeId: string;
  selectedAgents: string[];
  selectedSkills: string[];
  selectedMaterials: string[];
  requiredCapabilities: string[];
  expectedEvidence: string[];
  delegationPlan: string[];
  approvalPolicy: string;
}
```

### 6.3 RuntimeContextPack

```ts
interface DoContextPack {
  taskId: string;
  taskHash: string;
  boundary: string;
  acceptance: string[];
  dependencies: string[];
  dependencyStatuses: Record<string, string>;
  affectedFiles: string[];
  capabilitySignals: string[];
  acceptedPriorEvidence: string[];
  staleEvidence: string[];
  allowedChangeSurface: string[];
}
```

```ts
interface TestContextPack {
  validationUnitId: string;
  validationUnitHash: string;
  coversTasks: string[];
  acceptedDoEvidence: string[];
  requiredChecks: string[];
  passCriteria: string[];
  failRoutes: string[];
  previousValidationEvidence: string[];
}
```

### 6.4 CapabilityRegistry

```ts
interface CapabilityRegistry {
  agents: AgentCapability[];
  skills: SkillCapability[];
  materials: MaterialRef[];
  verifiers: VerifierCapability[];
  routingRules: CapabilityRoutingRule[];
  version: string;
  hash: string;
}
```

## 7. 运行流程

### 7.1 tasks bundle

```text
stage-manager/agent/host writes tasks.md and verify.md
        ↓
register tasks contract / verify contract
        ↓
runtime computes document hashes, T hashes, V hashes
        ↓
runtime writes TaskOrchestrationProjection + ValidationUnitProjection
        ↓
runtime initializes/invalidates TaskRuntimeState and ValidationUnitRuntimeState
        ↓
runtime updates advisory NextIntentProjection
```

### 7.2 do bundle

```text
user runs sdd do T1,T2 or /sdd:do 登录
        ↓
runtime resolves task intent against TaskOrchestrationProjection
        ↓
runtime checks TaskRuntimeState/readiness, not nextIntent recommendation
        ↓
runtime builds DoContextPack + AgentTeamPlan
        ↓
do-manager coordinates agent-team
        ↓
agent-team/host writes runs/<branch>/do/*.md evidence
        ↓
runtime registers evidence, validates, gates, selects
        ↓
runtime updates TaskRuntimeState, EvidenceGraph, SelectionPointer, NextIntentProjection
```

### 7.3 test bundle

```text
user runs sdd test V1,V2 or /sdd:test 登录验证
        ↓
runtime resolves validation intent against ValidationUnitProjection
        ↓
runtime checks ValidationUnitRuntimeState and covered accepted do evidence
        ↓
runtime builds TestContextPack + AgentTeamPlan
        ↓
test-manager coordinates validation agent-team
        ↓
agent-team/host writes runs/<branch>/test/*.md and goal/truth evidence
        ↓
runtime registers evidence, validates, gates, selects
        ↓
runtime updates ValidationUnitRuntimeState, truthAlignment, SelectionPointer, NextIntentProjection
```

### 7.4 status

Fast path:

```text
read LifecycleRuntimeState
read TaskRuntimeState
read ValidationUnitRuntimeState
read SelectionPointer
read NextIntentProjection
return status
```

Stale path:

```text
if projection input hash/schema/projector version stale:
  deterministic rebuild
  update projection/state
  return status
```

No hot path LLM parsing.

## 8. 代码改造落点

优先修改：

```text
packages/core/src/contracts.ts
packages/core/src/storage/runtime-store.ts
packages/core/src/workflow-state/resolve.ts
packages/core/src/status/project-status.ts
packages/core/src/instructions.ts
packages/core/src/ai-tools.ts
packages/core/src/stage-runtime/runtime.ts
packages/core/src/stage-collaboration.ts
packages/core/src/sdd-docs/task-parser.ts
packages/core/src/verification/verify-contract.ts
packages/core/src/verification/test-runtime.ts
packages/core/src/verification/validation-wave.ts
packages/cli/src/commands/verify.ts
packages/cli/src/commands/test.ts
packages/cli/src/help.ts
packages/cli/src/renderers/workflow.ts
.claude/commands/sdd/*.md
.claude/skills/sdd/SKILL.md
```

## 9. 分阶段落地

### Phase A: 清理旧 surface

- 删除/阻断新入口中的 `sync-back`。
- 删除/阻断新入口中的 `artifacts/*.md` 和 `.sdd/runs/<branch>/evidence/artifacts`。
- 移除 `verify task` 的旧 artifact flags。
- 增加 negative assertions。

### Phase B: 固化 stage graph

- 固化 6 user bundle / 8 internal runtime stage。
- status 主推荐输出 bundle command。
- internal stage 只作为 metadata。

### Phase C: 三层 runtime state

- 增加 `LifecycleRuntimeState`。
- 增加 `TaskRuntimeState`。
- 增加 `ValidationUnitRuntimeState`。
- stage close / do / test 写入这些状态。

### Phase D: contract projections

- 增加 `TaskOrchestrationProjection`。
- 增加 `ValidationUnitProjection`。
- tasks/verify 注册事件写 projection。
- do/test/status 消费 projection。

### Phase E: evidence graph / selection service

- 封装 evidence registration。
- 封装 accepted selection pointer。
- 下游只消费 accepted evidence set。

### Phase F: manager/team/context/capability

- 增加 StageManagerContract。
- 增加 AgentTeamPlan。
- 增加 RuntimeContextPack。
- 增加 CapabilityRegistry。

### Phase G: nextIntent projection

- current state 是 authority。
- nextIntent 是 advisory projection。
- status/instructions/slash/CLI 复用同一 projection。
- 执行命令只检查 readiness，不检查是否为 recommended。

### Phase H: real validation

真实验证矩阵：

1. clean 6-stage happy path。
2. tasks bundle 生成 task orchestration + validation units。
3. `/sdd:do T1,T2` 多 task do。
4. `/sdd:test V1,V2` 多 validation unit test。
5. goal/truthAlignment 在 test bundle 内完成。
6. ship 消费 truthAlignment + accepted evidence。
7. repeated close 不修改 `.md`。
8. status/instructions/slash/CLI 输出一致。
9. 输出不含 `sync-back` active/legacy diagnostic。
10. 输出不含旧 `artifacts/*.md` happy path。

## 10. Review 修订结论

多角度 review 结论：方案方向成立，但落地前必须补强 authority、状态机、staleness cascade、projection UX contract 和每阶段可验证断言。以下修订点是本方案的实施约束。

### 10.1 Authority matrix

| 对象 | 唯一 runtime 写入权 | 允许输入 | 禁止行为 | 审计事件 |
|---|---|---|---|---|
| LifecycleRuntimeState | runtime gate / lifecycle service | lifecycle decision、stage closure result、truth reconciliation result | stage-manager/agent-team 直接推进 stage | lifecycle_transition_recorded |
| TaskRuntimeState | task runtime service | task projection、do gate result、accepted evidence pointer、stale cascade | agent-team 直接标记 completed | task_state_updated |
| ValidationUnitRuntimeState | validation runtime service | validation projection、test gate result、accepted evidence pointer、covered task freshness | validator 直接标记 passed | validation_state_updated |
| SelectionPointer | evidence selection service | gate result、candidate evidence set、selection policy | 扫目录取最新 evidence | evidence_selected |
| NextIntentProjection | next-intent service | lifecycle/task/validation/evidence/truth state hash | 作为执行阻塞条件 | next_intent_projected |
| Markdown artifacts | agent/stage-manager/host | user/spec intent、manager evidence、agent evidence | runtime 创作或修改 | artifact_registered |

### 10.2 Stage transition authority

所有 stage/bundle 推进必须通过唯一 runtime transition path：

```text
closure request / evidence registration
        ↓
runtime contract validation
        ↓
runtime gate decision
        ↓
state transition write
        ↓
event + nextIntent projection
```

约束：

- stage-manager 只能提交 closure request，不能直接写 `LifecycleRuntimeState`。
- agent-team 只能提交 candidate evidence，不能直接写 accepted pointer。
- repeated close 必须幂等：若输入 hash、accepted evidence、gate result 不变，只允许更新 SQLite 中必要的 audit/projection metadata，不允许修改 `.md`。
- failure/retry/resume 必须显式落到 state：blocked、failed、stale、superseded 不能用“缺文件”或“没有推荐 next”隐式表达。

### 10.3 State machine 补充

Task runtime state 的 `implemented` 不等于下游可消费。下游可消费条件是：

```text
TaskRuntimeState.status in ['implemented']
AND acceptedEvidenceSetId is not null
AND staleReasons is empty
AND gate result is pass/accepted
```

Validation runtime state 的 `passed` 不等于 ship-ready。ship 可消费条件是：

```text
ValidationUnitRuntimeState.status = 'passed'
AND acceptedEvidenceSetId is not null
AND covered task hashes match accepted task evidence
AND truthAlignment status is aligned or reconciled by accepted decision
```

建议后续实现时可增加派生布尔字段：

```ts
isConsumable: boolean;
consumableReasons: string[];
```

但 `isConsumable` 仍是派生读模型，不替代底层 gate/state。

### 10.4 Projection metadata 与 stale cascade

所有 projection、selection pointer、context pack、nextIntent 必须带：

```ts
inputHash: string;
schemaVersion: string;
projectorVersion: string;
generatedAt: string;
inputRefs: Array<{ ref: string; hash: string; kind: string }>;
```

失效传播规则：

| 变更 | 必须 stale / rebuild |
|---|---|
| `tasks.md` document hash 变化 | TaskOrchestrationProjection；受影响 task hash；相关 TaskRuntimeState；覆盖这些 task 的 ValidationUnitRuntimeState；NextIntentProjection |
| 单个 `T1.contractHash` 变化 | T1 state；T1 accepted evidence freshness；覆盖 T1 的 V units；相关 selection pointer stale 检查 |
| `verify.md` document hash 变化 | ValidationUnitProjection；受影响 V unit state；test context pack；NextIntentProjection |
| 单个 `V1.validationUnitHash` 变化 | V1 state；V1 accepted validation evidence freshness；ship/truth gate readiness |
| accepted evidence pointer 变化 | downstream validation/ship readiness；NextIntentProjection |
| projectorVersion/schemaVersion 变化 | 对应 projection deterministic rebuild |

`SelectionPointer` 不能只记录 selected evidence set id，还必须能判断 pointer 自身是否 stale：selected set hash、covered source hashes、schemaVersion、projectorVersion 都必须参与 freshness 判断。

### 10.5 Projection UX contract

`sdd status`、`sdd instructions`、slash command、CLI help/renderer 必须从同一 runtime projection 出，但展示层有不同粒度。

共享字段：

```ts
targetBundle;
targetRuntimeStage;
displayCommand;
canonicalCommand;
scopeKind;
scopeIds;
reasons;
blockers;
alternatives;
isAdvisory;
```

展示规则：

- 用户默认只看到 6-stage bundle command。
- `verifies`、`goal-verify` 只能作为 `targetRuntimeStage` metadata 出现在 JSON/debug/audit，不作为普通推荐命令。
- `/sdd:do 登录` 必须解析到唯一 allowed task scope；多匹配时给候选并要求选择；无匹配时不临场猜 task。
- `/sdd:test 登录验证` 必须解析到唯一 allowed validation unit scope；不得回退到 `test task T1` 作为目标模型。
- `nextIntent.primary.allowed=false` 时只能展示为 blocked recommendation，执行命令仍必须重新跑 readiness/gate，不信任 stale nextIntent。

### 10.6 Old surface negative scope

Phase A 的 negative assertions 必须覆盖：

```text
CLI help
CLI errors
sdd status JSON/compact/human renderer
sdd instructions * --json
.claude/commands/sdd/*.md
.claude/skills/sdd/SKILL.md
README / user guide happy path
doctor/status diagnostics
generated projections exposed to users
test fixtures that represent new happy path
```

不得出现：

```text
sync-back inspect/apply/replay/recover/close
sync-back -> ship handoff
acceptedSyncBackRef
artifacts/*.md as new do/test happy path
.sdd/runs/<branch>/evidence/artifacts as new evidence surface
```

历史 phase record 可以提及旧设计，但必须标记为 historical/superseded，且不得被 generator/status/doctor/instructions 读取为 active route。

### 10.7 Per-phase verification assertions

每个实施 Phase 必须有最小可验证断言：

- Phase A：negative scan 覆盖上述 old surface scope。
- Phase B：status human output 只推荐 6 bundle command；JSON 可含 internal `targetRuntimeStage`。
- Phase C：stage close、do、test 后 SQLite 中三层 current state 被写入；不依赖重新解析 Markdown 才能得到 current。
- Phase D：tasks/verify 注册后生成 projection；status fast path 使用 projection；stale 后 deterministic rebuild。
- Phase E：downstream do/test/ship 只通过 accepted selection pointer 读取 evidence。
- Phase F：do/test context pack 包含 source refs/hash，manager 不需要读取全量 Markdown 推导关键状态。
- Phase G：nextIntent 写入 SQLite；执行非 primary 但 allowed 的 task/V unit 不被阻塞。
- Phase H：真实 LLM 链路覆盖 spec→plan→tasks→do→test→ship，stage-manager/agent-team/host 写 evidence，runtime 只注册、校验、选择、推进。

文件写入验证必须区分：

- agent/host 写新的 `.md` evidence 是允许的。
- runtime close/status/projection rebuild/repeated close 修改 `.md` 是不允许的。
- repeated close 验证应比较 canonical docs 与 run evidence 的 file set、content hash；mtime 仅作辅助，不作为唯一依据。

### 10.8 Review 后的剩余风险

- `verifies` 内部 stage 与 `verify.md` contract artifact 命名接近，代码和文档必须持续区分：`verifies` 是 runtime gate/stage，`verify.md` 是 validation contract artifact。
- 自然语言 intent 绑定到 T/V scope 需要单独做 disambiguation contract，否则 `/sdd:do 登录`、`/sdd:test 登录验证` 容易回到模型猜测。
- migration/backfill 需要覆盖旧 0.4x 项目、已有 tasks/verify/evidence、无 selection pointer、混合旧 artifacts 的项目；但迁移不得暴露 sync-back legacy diagnostic surface。


## 11. 成功标准

本阶段完成后应达到：

- 用户只看到 6-stage workflow。
- runtime 内部 stage/gate 可审计、可恢复。
- lifecycle/task/validation current status 都在 SQLite 中有一等权威状态。
- next stage/task/validation unit 写入 SQLite，但只是建议。
- do/test/status 不再依赖热路径模型解析全量 Markdown。
- do/test/instructions/slash/CLI 使用同一 runtime truth。
- old sync-back 和 artifacts happy path 不再出现在新入口。
- 多 task do 与多 validation unit test 有 runtime 数据模型支撑。
- Stage-manager / agent-team / skills 边界通过 contract 和 context pack 落地。

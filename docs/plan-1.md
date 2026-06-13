---
template: sdd-plan-template-v1
version: 1.4.0
contract: sdd-plan-doc-v1
owner: sdd-agent-platform
readers:
  - planner
  - implementer
  - reviewer
  - validator
  - future graph
---

> 归档说明（2026-06-11）：本文是历史 phase/plan 记录，其中 `verifies`、`do`、`test`、`goal-verify` 等名称仅表示当时设计/实现上下文；当前 public lifecycle 已收敛为 `spec -> plan -> tasks -> execute -> ship`，旧名称不再是 runtime/public stage。涉及当前实现时以 `README.md`、`docs/stage/*.md`、`workflows/execute.yml` 和代码 contract 为准。

# Plan: Phase 1 SDD 闭环验证阶段

## 0. Metadata

- spec_id: `phase-1-sdd-loop-validation`
- plan_id: `plan-1`
- branch: `master`
- lifecycle_profile: `full`
- risk_level: `high`
- owner: `sdd-agent-platform`
- reviewers: []
- related_tasks:
  - `Phase 1.0` lifecycle decision research
  - `Phase 1.1` architecture baseline
  - `Phase 1.2` runtime skeleton
  - `Phase 1.3` contracts/templates/adapters
  - `Phase 1.4` commands/agents/workflows
  - `Phase 1.5` SDD parser and task model
  - `Phase 1.6` artifact/delegation contract
  - `Phase 1.7` Claude Code command integration
  - `Phase 1.8` single task loop
  - `Phase 1.9` goal-level verify and doctor
  - `Phase 1.10` real/synthetic project trial
- created_at: `2026-06-03`
- updated_at: `2026-06-03`

## 0.1 Requirement Trace

| Spec Item | Plan Section | Design Response |
|---|---|---|
| Phase 1 total scope: `spec -> plan -> tasks -> do -> verify -> doctor` | §4, §5, §6, §15 | 以 lifecycle decision、Markdown 语义事实源、runtime state/events、artifact evidence、task parser、single-task loop、goal-level verify、doctor 组成最小闭环；阶段间通过 gate/checkpoint，不静默连跳。|
| Phase 1.0 lifecycle decision | §4, §6, §8, §10 | `docs/architecture/lifecycle-decision-model.md` 定义 `direct / compact / full / research`、hard gates、confidence、routing algorithm 和 audit record；runtime/command 分工由 Phase 1.1/1.2/1.7 吸收。|
| Phase 1.1 architecture baseline | §3, §5, §10, §11 | `docs/architecture/sdd-agent-platform-architecture.md` 明确 core/CLI/commands/assets/project workspace/future layers、双事实源和 ADR；本 plan 以其作为组件边界来源。|
| Phase 1.2 runtime skeleton | §5, §7, §8, §9 | `packages/core/src/run-state/run-state.ts`、`runtime-paths.ts`、`storage/runtime-store.ts`、CLI `run` 命令确认当前 runtime 写 `.sdd/runtime.sqlite`，并保留 legacy `state.json/events.jsonl` import。|
| Phase 1.3 contracts/templates/adapters | §7, §8, §13 | `schemas/contracts/*.md`、`templates/*.md`、`adapters/*.yml` 定义 project config、runtime state、event log、lifecycle decision、sdd-task、sdd-result、delegation liveness、doctor static assets。|
| Phase 1.4 commands/agents/workflows | §5, §6, §15 | `commands/sdd-*.md`、`agents/*.md`、`workflows/*.yml` 是版本化平台资产；Phase 1.4 不执行 agent 调度，只定义薄入口和角色/workflow contract。|
| Phase 1.5 task parser | §7, §8, §9 | `packages/core/src/sdd-docs/task-parser.ts` 解析 `specs/<branch>/spec.md/plan.md/tasks.md/verify.md`、`sdd-task`、task metadata、companion sections 和 gap。|
| Phase 1.6 artifact/delegation | §7, §8, §9, §12 | `packages/core/src/artifacts/sdd-result.ts` 校验 `sdd-result`；`packages/core/src/delegation/validation.ts` 校验 delegation shape、terminal/stale 和 expected evidence。|
| Phase 1.7 command integration | §4, §6, §8, §10 | 命令层是薄入口，接入 lifecycle decision gate；当前后续代码已扩展到 stage-local preflight，但 Phase 1.7 文档确认不得把完整状态机写进 slash command prompt。|
| Phase 1.8 single-task loop | §6, §7, §9, §15 | `packages/core/src/verification/single-task-loop.ts` 选择 task、预检 route、创建/bind run、消费 supplied artifacts、允许 debugger 一次、生成 gap report、更新 runtime state。|
| Phase 1.9 goal-level verify / doctor | §6, §8, §12, §14 | `packages/core/src/verification/goal-verify.ts` 读取 reviewer/validator evidence，生成 acceptance coverage，并将 validation 状态写入 runtime；`doctor.ts` 聚合 project/config/run/evidence/document/liveness 等检查。|
| Phase 1.10 trial | §3, §14, §16 | `specs/master/phases/phase-1.10-real-project-trial.md` 与 `PHASE_STATUS.md` 确认 synthetic trial 完成；真实业务仓库 / Java-Spring-MyBatis 试跑未在现有文档/代码中确认。|

## 1. Background / Context

Phase 1 的目标是先跑通一个稳定、可恢复、可审查、可验证的 SDD 工作流，而不是一次性实现完整 agent platform。项目总方案把 Phase 1 定义为 SDD 闭环验证阶段，最小闭环包括：读取或创建 `specs/<branch>/spec.md / plan.md / tasks.md`，选择 task，前台串行 implement，独立 review，失败时 debugger 最多一次，validator 做 goal-level validation，runtime 记录 state/events/artifacts，生成 sync-back proposal，并由 doctor 检查基础环境与配置。

当前仓库已经经过 Phase 2~9 的后续演进，因此本 plan 区分两类事实：

- Phase 1 文档确认的原始设计：文件型 `.sdd/runs/<run_id>/state.json`、`events.jsonl`、`artifacts/` 是 Phase 1.2 起的执行事实源；Phase 1 不做 worktree、并发、plugin loader、tool registry、auto-fix、auto commit/push。
- 当前代码确认的实现状态：runtime truth 已演进到 `.sdd/runtime.sqlite`，stage evidence ref 规范为 `.sdd/runs/<branch>/<stage>/*.md`；`run-state.ts` 与 `events.ts` 仍支持 legacy file import，`contracts.ts` 仍保留 Phase 1.2 legacy contract ids。

本文件的用途是把 Phase 1 / 1.x 的实现细节整理成项目级 plan 文档，作为后续理解 Phase 1 基线、兼容旧 evidence、定位后续 runtime 演进边界的技术桥接文档。

## 2. Goals and Non-goals

### Goals

- 用 `direct | compact | full | research` lifecycle decision model 判断当前请求需要多少 SDD，并记录 profile、confidence、hard gate、required/skipped stages、escalation triggers。
- 建立 project adapter：`.sdd/project.yml` 声明 project identity、`spec_dir`、`docs_language`、validation defaults、editing preference、runtime boundaries 和 lifecycle profiles。
- 建立 runtime 执行事实源：当前实现使用 `.sdd/runtime.sqlite`，并兼容导入 Phase 1 legacy `state.json/events.jsonl/artifacts`。
- 固化平台资产：schemas、templates、adapters、commands、agents、workflows 都带 contract/version/owner 语义并可被 doctor 检查。
- 解析 SDD Markdown 语义事实源，尤其是 `tasks.md` 中的 `sdd-task` block、`Boundary`、`Acceptance` 和 `Implementation Notes`。
- 让 agent/stage 输出以 artifact/evidence 为主，而不是只留在聊天上下文中。
- 支持单 task 前台串行闭环：task selection -> implementer/reviewer/debugger/validator evidence -> gap report 或 completed state。
- 支持 goal-level verify：把 reviewer/validator evidence、validation commands、acceptance coverage 映射为 PASS/PASS_WITH_GAPS/FAIL/BLOCKED。
- 支持 doctor：只读检查 git repo、project config、runtime store、runs/evidence、specs、document chain、AI entry drift、runtime contracts 和 liveness/diagnostic surfaces。
- 保持 Phase 1 的安全边界：不默认 worktree、不后台写代码、不自动 commit/push/merge、不自动改写上游 Markdown。

### Non-goals

- 不实现 tool registry 或 plugin loader；adapter 在 Phase 1 是项目配置声明，不是可执行 plugin。
- 不并发执行多个 task；dependency wave 只作为 task metadata 和未来并发输入。
- 不自动创建、清理、merge worktree。
- 不接管 Claude Code 原生权限、settings、hooks 或用户审批。
- 不把完整 workflow state machine 写进 slash command prompt 或 agent prompt。
- 不做 dashboard / cross-project history / long-running run database；当前 `.sdd/runtime.sqlite` 是后续 Phase 演进后的 runtime store，不应倒推为 Phase 1 初始目标。
- 不自动修改 `spec.md / plan.md / tasks.md`；需要写回时只能通过 proposal / authorized command / user edit。Phase 9 后更明确：runtime close validates refs/contracts/hashes and records handoff state into `.sdd/runtime.sqlite`; it must not create or modify Markdown。
- 真实业务仓库 / Java-Spring-MyBatis 端到端试跑未在现有文档/代码中确认；Phase 1.10 确认的是当前平台仓库 synthetic trial。

## 3. Current State Analysis

### 3.1 文档状态

`specs/master/phases/README.md` 和 `PHASE_STATUS.md` 确认 Phase 1.0~1.10 全部为 `completed`。直接依赖矩阵显示 Phase 1.10 依赖 1.0~1.9 全部完成，且 completion evidence 包括 Phase 1 命名 spec/plan/tasks/validation 文档、runtime run evidence、typecheck/tests/build/CLI smoke 和 synthetic trial。

Phase 1 小阶段边界如下：

| Phase | 已确认定位 | 关键交付 |
|---|---|---|
| 1.0 | lifecycle decision model 调研、对比、定稿 | `docs/architecture/lifecycle-decision-model.md`、`docs/research/lifecycle-decision-model-research.md` |
| 1.1 | 架构基线 | `docs/architecture/sdd-agent-platform-architecture.md` |
| 1.2 | TypeScript/Node runtime skeleton | project config、run state、event log、artifact path、doctor、CLI entry |
| 1.3 | static contracts/templates/adapters | `schemas/contracts/*.md`、`templates/*.md`、`adapters/*.yml` |
| 1.4 | commands/agents/workflows pack | `commands/*.md`、`agents/*.md`、`workflows/*.yml` |
| 1.5 | SDD document parser/task model | `sdd-task` parser、task list/inspect、Task Gap |
| 1.6 | artifact/delegation contract | `sdd-result`、delegation liveness、stale detection |
| 1.7 | Claude Code command integration | `/sdd-*` thin entries、lifecycle decision gate、checkpoint behavior |
| 1.8 | single task loop | supplied artifact mode、review/debug/validation、gap report、sync-back proposal |
| 1.9 | goal-level verify / doctor hardening | acceptance coverage、doctor state/events/artifacts/liveness consistency |
| 1.10 | trial | current platform repo synthetic trial clean PASS |

### 3.2 当前代码状态

已确认实现路径：

- Project config：`packages/core/src/config/project-config.ts` 定义 `ProjectConfig`、`defaultProjectConfig()`、`renderProjectConfig()`、`parseProjectConfig()`。当前默认 `runtime_store: .sdd/runtime.sqlite`、`stage_evidence: .sdd/runs/<branch>/<stage>/*.md`、`background_write: false`、`worktree_isolation: false`、profiles 为 `direct/compact/full/research`。
- Init：`packages/core/src/config/init-project.ts` 创建 `.sdd/project.yml`、starter semantic docs 和 AI tool entries；这属于后续 Phase 2 扩展，但当前项目配置状态依赖该实现。
- Runtime paths：`packages/core/src/runtime-paths.ts` 规范 `.sdd`、`.sdd/runtime.sqlite`、`.sdd/runs/<branch>/<stage>/<file>` stage evidence refs，并保留 legacy run/artifact helper。
- Runtime store：`packages/core/src/storage/runtime-store.ts` 使用 `node:sqlite`，打开 `.sdd/runtime.sqlite`，设置 `foreign_keys`、`busy_timeout=5000`、`journal_mode=WAL`，并创建 `runs`、`events`、`artifacts`、`artifact_ingestions`、`gaps`、`projections`、`stage_artifacts`、`stage_collaboration_contracts` 等表。
- Run state：`packages/core/src/run-state/run-state.ts` 的 `createRun()` 会验证 `.sdd/project.yml`、创建 run id、解析 branch/task scope、记录 document snapshot、写入 runtime state，并追加 `run_started` 与 `lifecycle_decision_recorded` event。
- Events：`packages/core/src/run-state/events.ts` 的 `appendEvent()` 写入 SQLite events；`readRunEvents()` 可导入 legacy `events.jsonl`。
- Task parser：`packages/core/src/sdd-docs/task-parser.ts` 读取 `specs/<branch>/{spec,plan,tasks,verify}.md`，解析 `sdd-task` fenced blocks、hashes、metadata、companion sections，并生成 Document/Task/Dependency Gap。
- Task inspect：`packages/core/src/sdd-docs/task-inspection.ts` 处理 duplicate/ambiguous task id。
- Artifact result：`packages/core/src/artifacts/sdd-result.ts` 校验 `sdd-result` block，状态值为 `PASS/PASS_WITH_GAPS/FAIL/BLOCKED/TIMED_OUT/CANCELLED`，并要求 artifacts 使用 stage evidence refs 或 legacy artifact refs。
- Delegation validation：`packages/core/src/delegation/validation.ts` 创建/校验 delegation liveness，`RUNNING` stale 超时，terminal delegation 需要 terminal timestamp，`COMPLETED` 需要验证 expected artifact。
- Single task loop：`packages/core/src/verification/single-task-loop.ts` 运行 task preflight、绑定 run、消费 implement/review/debug/validation artifact、最多一次 debugger、生成 `gap-report-<task>.md`、更新 task runtime state。
- Goal verify：`packages/core/src/verification/goal-verify.ts` 验证 reviewer/validator artifacts、读取 task acceptance、生成 acceptance coverage artifact、记录 command/artifact ledger，并更新 runtime validation state。
- Doctor：`packages/core/src/doctor/doctor.ts` 聚合 project/config/runtime/runs/specs/document-chain/AI entries/registries/runtime health checks；CLI `packages/cli/src/commands/doctor.ts` 暴露 `sdd doctor fast|deep|recover`。
- Run CLI：`packages/cli/src/commands/run.ts` 暴露 `sdd run create/status/list/index/inspect/archive`。

### 3.3 已确认偏离/演进

| 主题 | Phase 1 原始设计 | 当前代码确认 | 计划结论 |
|---|---|---|---|
| Runtime storage | `.sdd/runs/<run_id>/state.json` + `events.jsonl` + `artifacts/` | `.sdd/runtime.sqlite` 为当前 runtime store，legacy run files 可导入 | 文档需同时说明历史 Phase 1 设计和当前实现事实。|
| Evidence path | `.sdd/runs/<run_id>/artifacts/*` | 新 workflow-affecting evidence 使用 `.sdd/runs/<branch>/<stage>/*.md` | 新 plan 采用 stage evidence ref；legacy 仅作为兼容/诊断。|
| Sync-back | Phase 1.8 生成 sync-back proposal | 后续 Phase 9 已移除 active sync-back happy path，truthAlignment/ship gate 接管 | Phase 1 baseline 可记录 proposal，但当前主路径不得把 sync-back 当 active stage。|
| `sdd-task` contract | Phase 1.5 关注 `id/status/wave/depends_on/affected_files/validation/risk` | 当前 parser 还支持 `change_surface`、`implementation_wave`、`validation_batch`、`requires_verify_before_next`、`acceptance_refs`、`plan_refs` 等 | 本 plan 以当前 parser/contract 为准，并标注其后续扩展性质。|
| Trial scope | 总方案曾要求 Java/Spring/MyBatis 真实任务 | Phase 1.10 artifact 明确当前平台仓库 synthetic trial，真实业务仓库试跑不在本次已执行范围 | 真实业务仓库试跑未在现有文档/代码中确认。|

## 4. Target Design Overview

Phase 1 的目标设计是一个 contract-first、artifact-first、runtime-auditable 的 SDD 闭环：

1. 用户通过 `/sdd-*` 或 CLI 入口进入，命令层收集 intent/risk/validation signals。
2. Lifecycle decision gate 根据 hard gates、impact confidence、validation clarity 和 direct whitelist 选择最短安全 path。
3. Markdown 语义事实源负责长期交付语义：`spec.md` 定需求，`plan.md` 定技术桥接，`tasks.md` 定可执行 task contract。
4. TypeScript core 负责可测试的事实逻辑：project config、task parser、runtime store、events、artifact/delegation validation、doctor、goal verify。
5. Agent/stage output 必须落为 evidence artifact；主会话只做 orchestration、checkpoint 和用户确认，不吞掉所有证据。
6. 单 task 实现以 foreground/write 为主，review/validation 可只读；runtime 不直接启动外部 agent API，而是消费 supplied/registered evidence。
7. Verify 不只看命令成功，而是把 review result、validator result、runtime ledger 和 acceptance coverage 映射到目标验收。
8. Doctor 只读诊断，不 auto-fix，不自动生成/修改 Markdown。

## 5. Architecture / Component Design

```plantuml
@startuml
title Phase 1 Component Architecture

actor User
component "Claude Code Commands\n/sdd-spec / /sdd-plan / /sdd-tasks\n/sdd-do / /sdd-verify / /sdd-doctor" as Commands
component "CLI\npackages/cli" as CLI
component "Core Runtime\npackages/core" as Core
component "Lifecycle Decision" as Lifecycle
component "Project Config\nconfig/project-config.ts" as ProjectConfig
component "SDD Docs Parser\nsdd-docs/task-parser.ts" as Parser
component "Run State + Events\nrun-state/*" as RunState
component "Artifact / Delegation Validation\nartifacts/* + delegation/*" as ArtifactValidation
component "Single Task Loop\nverification/single-task-loop.ts" as TaskLoop
component "Goal Verify\nverification/goal-verify.ts" as GoalVerify
component "Doctor\ndoctor/doctor.ts" as Doctor

folder "Platform Assets" as Assets {
  file "schemas/contracts/*.md" as Schemas
  file "templates/*.md" as Templates
  file "adapters/*.yml" as Adapters
  file "commands/*.md" as CommandAssets
  file "agents/*.md" as AgentAssets
  file "workflows/*.yml" as Workflows
}

folder "Project Workspace" as Repo {
  file ".sdd/project.yml" as ProjectYml
  database ".sdd/runtime.sqlite" as RuntimeDb
  folder "specs/<branch>/" as Specs
  folder ".sdd/runs/<branch>/<stage>/" as StageEvidence
}

User --> Commands : intent / checkpoint
Commands --> CLI : sdd <command>
CLI --> Core
Core --> Lifecycle
Core --> ProjectConfig
ProjectConfig --> ProjectYml : read/write by init/user
Core --> Parser
Parser --> Specs : read spec/plan/tasks/verify
Core --> RunState
RunState --> RuntimeDb : state/events/projections
Core --> ArtifactValidation
ArtifactValidation --> StageEvidence : read evidence refs
Core --> TaskLoop
TaskLoop --> RunState
TaskLoop --> StageEvidence : gap/evidence refs
Core --> GoalVerify
GoalVerify --> RuntimeDb : validation state / ledger
GoalVerify --> StageEvidence : acceptance coverage ref
Core --> Doctor
Doctor --> ProjectYml
Doctor --> RuntimeDb
Doctor --> Specs
Doctor --> StageEvidence
Doctor --> Assets : static contract checks
@enduml
```

### 5.1 Component Responsibilities

| Component | Responsibility | Confirmed File/Surface |
|---|---|---|
| Commands/skills | 用户交互、phase gate、prompt organization、调用 CLI | `commands/sdd-*.md` |
| CLI | 参数解析、命令分发、JSON/text 输出、exit code | `packages/cli/src/commands/*.ts` |
| Core | contract/state/parser/doctor/verification 事实逻辑 | `packages/core/src/*` |
| Project config | `.sdd/project.yml` contract parse/render/defaults | `packages/core/src/config/project-config.ts` |
| Runtime store | SQLite state/events/projections/ledger | `packages/core/src/storage/runtime-store.ts` |
| Runtime paths | `.sdd`、stage evidence refs、legacy artifact paths | `packages/core/src/runtime-paths.ts` |
| Task parser | `sdd-task`、companion sections、gap detection | `packages/core/src/sdd-docs/task-parser.ts` |
| Artifact validator | `sdd-result` parse/validate/trust | `packages/core/src/artifacts/sdd-result.ts` |
| Delegation validator | liveness, stale, terminal event, expected artifact | `packages/core/src/delegation/validation.ts` |
| Single task loop | task preflight、artifact ingestion、debug once、gap report | `packages/core/src/verification/single-task-loop.ts` |
| Goal verify | acceptance coverage、policy/ledger、runtime validation state | `packages/core/src/verification/goal-verify.ts` |
| Doctor | read-only project/runtime/evidence diagnostics | `packages/core/src/doctor/doctor.ts` |

## 6. Interaction / Sequence Design

### 6.1 Lifecycle entry to task-ready execution

```plantuml
@startuml
title Phase 1 Lifecycle Entry Flow
actor User
participant "Claude Code command" as Command
participant "sdd CLI" as CLI
participant "Lifecycle Decision" as Decision
participant "Runtime Store" as Runtime
participant "SDD Docs" as Docs
participant "Task Parser" as Parser

User -> Command : intent / approved stage
Command -> CLI : sdd lifecycle or stage command
CLI -> Decision : collect/evaluate signals
Decision --> CLI : profile, confidence, hard gates, required stages
CLI -> Runtime : record lifecycle_decision_recorded
alt full path
  Command -> Docs : author/refine spec.md -> plan.md -> tasks.md by authorized stage agents
  Command -> CLI : sdd tasks inspect/list
  CLI -> Parser : parse specs/<branch>/*.md
  Parser --> CLI : task model + gaps
else compact/direct
  Command -> CLI : bind minimal task/implementation path
end
CLI --> Command : next legal action / blockers
Command --> User : checkpoint or task-ready action
@enduml
```

### 6.2 Single task loop with supplied evidence

```plantuml
@startuml
title Phase 1 Single Task Loop
actor User
participant "sdd do task" as Do
participant "Task Parser" as Parser
participant "Run State" as RunState
participant "Agent Evidence" as Evidence
participant "Artifact Validator" as Validator
participant "Goal Verify" as GoalVerify

User -> Do : sdd do task <T> --branch <branch>
Do -> Parser : parse/inspect task
Parser --> Do : task + Task/Dependency gaps
alt blocking gaps
  Do --> User : BLOCKED preflight, no run update
else task valid
  Do -> RunState : create/bind run and task snapshot
  Do -> Evidence : require implement/review/validation evidence refs
  loop implementer/reviewer/debugger?/validator
    Do -> Validator : validate supplied sdd-result evidence
    Validator --> Do : accepted/rejected + issues
    alt review failed and debug not supplied
      Do -> RunState : write gap report event/ref
      Do --> User : blocked/failed
    end
  end
  Do -> RunState : persist task runtime state
  Do -> GoalVerify : optional verify phase consumes reviewer/validator evidence
  GoalVerify -> RunState : acceptance coverage + validation status
  Do --> User : completed or gap report
end
@enduml
```

### 6.3 Doctor diagnostic flow

```plantuml
@startuml
title Phase 1 Doctor Flow
actor User
participant "sdd doctor" as DoctorCmd
participant "doctor()" as Doctor
participant "Project Checks" as Project
participant "Runtime Checks" as Runtime
participant "Document Checks" as Docs
participant "Evidence/Liveness Checks" as Evidence

User -> DoctorCmd : sdd doctor fast|deep --branch <branch>
DoctorCmd -> Doctor : options
Doctor -> Project : git repo, .sdd/project.yml, specs dir, runs dir
Doctor -> Runtime : runtime.sqlite availability, run states, events, projections
Doctor -> Docs : spec/plan/tasks/verify chain
Doctor -> Evidence : run evidence, stage refs, delegation stale, artifacts
Doctor --> DoctorCmd : PASS/WARN/FAIL checks
DoctorCmd --> User : rendered report or JSON
@enduml
```

## 7. State / Data Design

### 7.1 Runtime state model

Current implementation stores mutable runtime facts in `.sdd/runtime.sqlite`. `RunState` in `packages/core/src/run-state/model.ts` includes:

- `runId`, `status`, `phase`, `currentTask`
- `partition`, `gitBranch`, `taskId`, `affectedFiles`
- `documentSnapshot` with spec/plan/tasks/contract hashes
- `projectConfigPath`, `eventLogPath`, `artifactRoot`
- `lifecycleDecision`
- `tasks`, `agents`, `delegations`, `artifacts`, `artifactIngestions`, `worktrees`
- `validation.status`, `validation.commands`, `validation.evidence`

Phase 1 legacy file state is still recognized by import paths in `run-state.ts` and `events.ts`, but current authority is SQLite.

### 7.2 Runtime state diagram

```plantuml
@startuml
title Phase 1 Run / Task State
[*] --> Created
Created --> Running : phase_started / task_selected
Running --> Completed : review PASS + validation PASS
Running --> Blocked : Task Gap / missing evidence / PASS_WITH_GAPS / stale delegation
Running --> Failed : review/validation FAIL without recoverable gap
Running --> Archived : run archive
Blocked --> Running : authorized repair / new accepted evidence
Failed --> Running : explicit retry / debugger once if allowed
Completed --> Archived : archive historical run
Archived --> [*]
@enduml
```

### 7.3 Task data model

`schemas/contracts/sdd-task-contract.md` and current parser confirm `sdd-task` lives in `tasks.md` fenced block. Required/parsed fields include:

```yaml
id: T1
status: pending
wave: 1
depends_on: []
affected_files:
  - path/to/file
change_surface: frontend_only | backend_only | full_stack | docs_only | config_only | cli_only | unknown
implementation_wave: wave-1
validation_batch: validation-batch-1
validation_timing: task_end | batch_end | wave_end
requires_verify_before_next: true
validation:
  - command string
risk: []
```

Companion sections:

- `#### Boundary`
- `#### Acceptance`
- `#### Implementation Notes`

Parser validation confirms：缺少 `status`、`wave`、`affected_files`、`validation`、`Boundary`、`Acceptance` 会生成 blocking Task Gap；unknown dependency 会生成 Dependency Gap；frontend-only task 不应声明 Maven/Gradle backend build validation。

### 7.4 Artifact / evidence model

`schemas/contracts/sdd-result-contract.md` 和 `packages/core/src/artifacts/sdd-result.ts` 确认 legacy `sdd-result` block:

```yaml
contract: sdd-result-v1
version: 1.3.0
agent: reviewer
task: T1
status: PASS
artifacts:
  - .sdd/runs/<branch>/do/code-review-v1.md
```

Current evidence reference canonicalization uses repo-relative `.sdd/runs/<branch>/<stage>/*.md` refs. Legacy `artifacts/*` run-relative refs are still accepted by helper code for compatibility, but new workflow-affecting evidence should use stage evidence refs.

### 7.5 Delegation liveness model

Delegation record fields include `delegationId`、`task`、`agent`、`runMode`、`blocking`、`requiredForPhaseExit`、`status`、`startedAt`、`lastHeartbeatAt`、`timeoutSeconds`、`expectedArtifact`、`terminalEventRequired`。Rules confirmed by code:

- `RUNNING` is not terminal。
- `RUNNING` with expired heartbeat/start time is stale。
- terminal blocking delegation requires `terminalEventAt`。
- `COMPLETED` does not imply evidence is valid; expected artifact still must validate。

## 8. Interface / API / Schema Design

### 8.1 CLI interfaces

| Command | Purpose | Confirmed File |
|---|---|---|
| `sdd init` | create `.sdd/project.yml`, starter docs, AI entries | `packages/core/src/config/init-project.ts`, CLI init command not fully re-read in this task |
| `sdd run create [--branch <branch> --task <task_id>]` | create scoped/unscoped runtime run | `packages/cli/src/commands/run.ts` |
| `sdd run status <run_id>` | read run status | `packages/cli/src/commands/run.ts` |
| `sdd run list [--json]` | list runs | `packages/cli/src/commands/run.ts` |
| `sdd run inspect <run_id> [--json]` | inspect run, artifacts, ingestion, events | `packages/cli/src/commands/run.ts` |
| `sdd run archive <run_id>` | archive run and cancel RUNNING delegations | `packages/cli/src/commands/run.ts`, `run-state.ts` |
| `sdd doctor fast|deep [--branch <branch>]` | read-only diagnostics | `packages/cli/src/commands/doctor.ts` |
| `sdd do task <task>` | task loop facade | implementation confirmed in core `single-task-loop.ts`; CLI command file not re-read in this task |
| `sdd verify task` / goal-level verify | acceptance coverage verification | `packages/core/src/verification/goal-verify.ts`; CLI verify command not fully re-read in this task |

### 8.2 Contract interfaces

| Contract | Storage | Current owner / file evidence |
|---|---|---|
| `sdd-project-yml-v1` / legacy `phase-1.2-project-contract` | `.sdd/project.yml` | `schemas/contracts/project-yml-contract.md`, `project-config.ts`, `.sdd/project.yml` |
| `sdd-run-state-v1` / legacy `phase-1.2-run-state-contract` | `.sdd/runtime.sqlite` / legacy `state.json` | `schemas/contracts/run-state-contract.md`, `run-state/model.ts` |
| `sdd-event-log-v1` / legacy `phase-1.2-event-log-contract` | `.sdd/runtime.sqlite` events / legacy `events.jsonl` | `schemas/contracts/event-log-contract.md`, `run-state/events.ts` |
| `sdd-lifecycle-decision-v1` | runtime state/events/projections | `schemas/contracts/lifecycle-decision-contract.md`, `lifecycle-decision-model.md` |
| `sdd-task-v1` | `tasks.md` fenced block | `schemas/contracts/sdd-task-contract.md`, `task-parser.ts` |
| `sdd-result-v1` | stage evidence fenced block | `schemas/contracts/sdd-result-contract.md`, `artifacts/sdd-result.ts` |
| `sdd-delegation-liveness-v1` | runtime state/events/projections | `schemas/contracts/delegation-liveness-contract.md`, `delegation/validation.ts` |
| `sdd-doctor-static-assets-v1` | platform asset pack rules | `schemas/contracts/doctor-static-assets-contract.md`, `doctor.ts` |

### 8.3 Project config schema

Current `.sdd/project.yml` confirms this repository is TypeScript/Node with `docs_language: zh-CN`, default validation `npm run typecheck`, `background_write: false`, `worktree_isolation: false`, `runtime_store: .sdd/runtime.sqlite`, `stage_evidence: .sdd/runs/<branch>/<stage>/*.md`。

## 9. Algorithm Design

### 9.1 Lifecycle profile routing algorithm

Confirmed by `docs/architecture/lifecycle-decision-model.md`:

```text
if external_unknown or architecture_decision_required:
  profile = research
else if security/auth/database/data_loss/api_contract/state_machine/concurrency/ci_dependency gate hits:
  profile = full
else if impact_confidence == low:
  profile = research if impact cannot be scouted else compact
else if validation_clarity == unclear or acceptance_clarity == low:
  profile = compact or research depending on uncertainty
else if all direct whitelist conditions hold:
  profile = direct
else if bounded local change with clear validation:
  profile = compact
else:
  profile = full
```

Hard gates must precede scoring. `direct` is a whitelist path and requires intent/acceptance/validation/impact all high or clear, no risk tags, no policy/hard gate, reversible change, no agent handoff, cheap local validation。

### 9.2 Task parser algorithm

`parseSddBranch()` algorithm:

1. Validate branch path segment。
2. Resolve `specs/<branch>/spec.md`、`plan.md`、`tasks.md`、`verify.md`。
3. Read existing documents and compute document/contract hashes。
4. If spec/plan/tasks missing, generate Document Gap。
5. Parse all `sdd-task` fenced blocks。
6. Extract metadata and companion sections。
7. Compute per-task contract hash。
8. Validate required fields、status enum、wave、change surface、validation timing、frontend/backend validation mismatch、Boundary、Acceptance。
9. Validate aggregate task set for duplicate ids and unknown/ambiguous dependencies。
10. Return `SddTaskModel` with `tasks` and `gaps`。

### 9.3 Single-task loop algorithm

`runSingleTaskLoop()` algorithm:

1. Resolve SDD context branch。
2. Parse branch documents and route task。
3. Inspect task and block preflight if task missing, route denied, tool permission denied, or blocking gaps exist。
4. Create or read run and bind run to task/document snapshot。
5. If do-stage collaboration evidence exists, reconcile stage evidence first。
6. Build agent steps: implementer optional, reviewer required, debugger optional only if supplied, validator required when task requires immediate validation。
7. For each supplied artifact, run background executor / artifact ingestion and accept only valid `sdd-result` evidence。
8. Review non-PASS requires debugger artifact or gap。
9. Validator `PASS_WITH_GAPS` blocks completion; `FAIL/BLOCKED` fails/blocks。
10. If gaps remain, write gap report evidence and append `gap_created`。
11. Persist task runtime state and terminal event。

### 9.4 Goal verify algorithm

`runGoalVerify()` algorithm:

1. Resolve latest eligible run for branch/task or explicit run。
2. Inspect task and stale/affected-file conflict reasons。
3. Locate reviewer and validator artifacts from options or runtime state。
4. Validate `sdd-result` contract and expected task/agent。
5. Record artifact hashes and declared validation commands in invocation ledger。
6. Evaluate each task acceptance target against policy-backed evidence claims, provenance, policy and ledger corroboration。
7. Write acceptance coverage artifact/ref。
8. Persist verification status and evidence refs into runtime state。
9. Return `PASS` only when review PASS, validator PASS, and all acceptance coverage passes。

## 10. Concurrency / Transaction / Consistency Design

- Phase 1 implementation concurrency is intentionally limited: implementer/debugger write only foreground/serial; background is allowed for read-only exploration/review/validation evidence in Phase 1 docs。
- Runtime store uses SQLite WAL and `busy_timeout = 5000` in `storage/runtime-store.ts`。This provides local serialized writes, not distributed locking。
- `recordRuntimeEvent()` uses event hash and `INSERT OR IGNORE` to avoid duplicate event insertion for identical event JSON。
- `upsertRuntimeRunState()` updates `runs` by `run_id` with current serialized state and state hash。
- Stage evidence paths are normalized and constrained by `normalizeBranchStageEvidenceRef()` and safe branch/file segment checks to prevent path traversal。
- Task dependencies are checked before execution; duplicate task ids and unknown dependencies block execution。
- `RUNNING` delegation does not count as completed; stale and terminal-event checks prevent false pass。
- Affected-file conflict gates and latest eligible run selection are later Phase features now present in code, but their full Phase 1 authority was未在现有 Phase 1 文档中确认。
- No automatic worktree isolation is allowed in Phase 1; `.sdd/project.yml` has `worktree_isolation: false`。

## 11. Key Design Decisions

| Decision | Reason | Tradeoff | Rejected alternatives |
|---|---|---|---|
| Use lifecycle decision before choosing workflow depth | Small safe changes should not pay full SDD cost, high-risk changes must not bypass gates | Requires auditable signal collection and conservative direct whitelist | Fixed full workflow for every request; prompt-only heuristics |
| Keep `packages/core` as fact logic layer | Parser/runtime/doctor/verify must be testable and reusable | More TypeScript implementation than pure markdown prompts | Store state machine in slash command prompt |
| Separate semantic Markdown, stage evidence, and runtime truth | Human-readable requirements differ from mutable workflow truth | Must manage refs/hashes and compatibility | Let runtime freely rewrite `spec.md/plan.md/tasks.md` |
| Phase 1 foreground serial writes only | No worktree/overlap/post-merge verifier in Phase 1 | Lower throughput | Background write agents and parallel task execution |
| Artifact-first agent output | Keeps main context small and auditable | Requires contract validation and evidence hygiene | Rely on chat transcript as evidence |
| Goal verify maps acceptance, not only commands | Build PASS alone can miss unmet requirements | Requires richer evidence and policy checks | Treat command success as task success |
| Doctor remains read-only | Avoid hidden repairs and unintended file changes | User/agent must execute repair explicitly | Doctor auto-fix / auto-migrate |
| Use SQLite as current runtime store while preserving legacy import | Current code evolved beyond Phase 1 files; old evidence remains useful | Documentation must explain dual history/current model | Delete legacy compatibility or claim file state is still authoritative |

## 12. Alternatives Considered

| Alternative | Why rejected |
|---|---|
| Pure Spec Kit CLI runtime | Does not provide subagent runtime, artifact validation, liveness, gap recovery, project adapter execution truth。|
| LangGraph/Temporal as Phase 1 engine | Infrastructure and graph/workflow complexity exceeds Phase 1 SDD closure needs。|
| Full prompt workflow with no core runtime | Hard to test, recover, audit, version, or diagnose。|
| Background write agents in Phase 1 | No Phase 1 worktree isolation/files overlap/post-merge verifier, high risk。|
| Runtime auto-writing canonical Markdown | Blurs semantic source of truth and mutable execution truth; later Phase 9 explicitly forbids runtime authoring Markdown。|
| Full external project trial as mandatory Phase 1.10 completion | Phase 1.10 current artifact scoped trial to platform repo synthetic task; external Java/Spring/MyBatis trial was deferred and未确认完成。|

## 13. Compatibility / Rollout / Rollback

- Compatibility:
  - `PROJECT_CONFIG_CONTRACT` in current code remains legacy `phase-1.2-project-contract` while schema contract documents describe canonical `sdd-project-yml-v1` with WARN compatibility for legacy ids。
  - `RUN_STATE_CONTRACT` and `EVENT_LOG_CONTRACT` similarly retain legacy Phase 1.2 ids in `contracts.ts` while current storage is SQLite。
  - `sdd-result-v1` accepts stage evidence refs and normalizes legacy artifact refs。
- Rollout order:
  1. Phase 1.0 decision model。
  2. Phase 1.1 architecture baseline。
  3. Phase 1.2 runtime skeleton。
  4. Phase 1.3 static contracts/templates/adapters。
  5. Phase 1.4 commands/agents/workflows。
  6. Phase 1.5 parser。
  7. Phase 1.6 artifact/delegation validation。
  8. Phase 1.7 command integration。
  9. Phase 1.8 task loop。
  10. Phase 1.9 verify/doctor。
  11. Phase 1.10 trial。
- Rollback:
  - Runtime writes are local under `.sdd/runtime.sqlite` and `.sdd/runs/<branch>/<stage>/` stage evidence; no commit/push automation is part of Phase 1。
  - If runtime state is incompatible, use doctor/read-only status, archive stale runs, or repair via explicit later-stage commands; do not silently rewrite Markdown。
  - If generated/evidence contract ids mismatch, doctor reports WARN/FAIL; migration rules say do not auto-rewrite historical evidence。

## 14. Risk Control

| Risk | Impact | Control |
|---|---|---|
| Lifecycle misclassification | Too little SDD for risky change or too much process for small change | Hard gates before scoring, direct whitelist, confidence reasons, escalation triggers, checkpoint/gap report。|
| Prompt/state drift | Commands/agents carry inconsistent workflow logic | Thin command layer; core owns parser/runtime/doctor/verify; assets have contract/version markers。|
| Runtime false pass | RUNNING/stale delegation or invalid artifact treated as success | Delegation liveness validation; terminal event requirement; `sdd-result` contract validation; doctor liveness checks。|
| Acceptance not actually proved | Build passes but requirement unmet | Goal verify acceptance coverage, evidence claims, policy/provenance/ledger checks。|
| Markdown pollution | Runtime modifies semantic source of truth without authorization | Runtime records refs/hashes/projections only; authoring Markdown belongs to stage agents/user-approved commands。|
| Path traversal / unsafe refs | Evidence refs escape `.sdd/runs` | `normalizeBranchStageEvidenceRef()` and safe branch/file segment checks。|
| Legacy/current contract confusion | Old Phase 1 file state conflicts with SQLite/current stage evidence | Explicit compatibility rules; WARN for accepted legacy ids; legacy refs diagnostic-only where current gates require selected evidence。|
| Overlapping writes | Concurrent agents overwrite each other | Phase 1 forbids background write and worktree automation; serial foreground implementation。|
| Doctor overreach | Diagnostic command changes state unexpectedly | Doctor is read-only by Phase 1 contract; no auto-fix。|
| External trial gap | Platform seems validated but business project behavior unknown | Mark Java/Spring/MyBatis real trial as未在现有文档/代码中确认; require future readiness/trial before claiming business rollout。|

## 15. Validation Plan

| Area / Acceptance | Validation Method | Command / Evidence |
|---|---|---|
| Phase status and dependency completeness | Review `PHASE_STATUS.md` and phase artifacts | `D:\project\sdd-agent-platform\specs\master\phases\PHASE_STATUS.md` |
| Lifecycle decision model | Review canonical model and routing algorithm | `D:\project\sdd-agent-platform\docs\architecture\lifecycle-decision-model.md` |
| Architecture baseline | Review architecture doc layer/ADR/source model | `D:\project\sdd-agent-platform\docs\architecture\sdd-agent-platform-architecture.md` |
| Project config parse/render | Unit tests/typecheck should cover; code review confirms parser | `packages/core/src/config/project-config.ts`; suggested `npm run typecheck` |
| Runtime store and run state | Unit tests plus CLI smoke | `sdd run create --branch master --task <task_id> --json`; `sdd run status <run_id>` |
| Task parser gap detection | Focused parser tests and task inspect | `packages/core/src/sdd-docs/task-parser.test.ts`; `sdd tasks inspect <task_id> --branch master --json` |
| Artifact/delegation validation | Unit tests and supplied artifact smoke | `packages/core/src/artifacts/sdd-result.test.ts`; `packages/core/src/delegation/delegation.test.ts` |
| Single task loop | Synthetic supplied artifact loop | `packages/core/src/verification/single-task-loop.test.ts`; `sdd do task <task_id> --branch <branch>` |
| Goal verify coverage | Goal verify focused tests | `packages/core/src/verification/goal-verify.test.ts`; `sdd verify task <task_id> --branch <branch> --json` |
| Doctor read-only diagnostics | Doctor fast/deep JSON/text smoke | `sdd doctor fast --branch master --json` |
| Phase 1 completion | Use recorded trial evidence | `specs/master/phase1.10-validation.md`; `.sdd/runs/20260501-020/...` per `PHASE_STATUS.md` |

本次生成 `docs/plan-1.md` 未运行验证命令；本文件基于已读取文档和代码证据整理，未声称新增验证通过。

## 16. Task Breakdown Rationale

Phase 1 的任务拆分应保留原小阶段依赖，而不是合并成一个“大实现”：

1. 先定 lifecycle decision（1.0），避免 runtime/command 各自固化启发式。
2. 再冻结 architecture baseline（1.1），明确 core/CLI/assets/project workspace 和 source-of-truth 边界。
3. 先落 runtime skeleton（1.2），让后续 parser/artifact/doctor 有稳定执行事实源。
4. 静态 contracts/templates/adapters（1.3）先于 commands/agents/workflows（1.4），避免 prompt asset 无 schema 依托。
5. Parser/task model（1.5）先于 task loop（1.8），因为 task execution 必须先能发现 Task Gap。
6. Artifact/delegation contract（1.6）先于 task loop/doctor hardening，防止 agent evidence 无法校验。
7. Command integration（1.7）在 runtime/parser/assets 后接入，保持 thin entry。
8. Single-task loop（1.8）只做一个 task，保护实现边界并推迟并发。
9. Goal verify/doctor（1.9）在 loop 后加固，避免把 build runner 当 verifier。
10. Trial（1.10）最后验证端到端链路，并把未解决事项进入后续 backlog。

这样的拆分保护了四类边界：semantic docs、runtime truth、agent evidence、user/command checkpoint。

## 17. Risk-driven Plan Requirements

- `state-machine` risk: 本计划包含 §7 runtime/task/delegation 状态设计与 state diagram。
- `concurrency` risk: 本计划包含 §10，明确 Phase 1 串行写、SQLite local write consistency、无 worktree 并发。
- `database` risk: 当前 runtime 使用 `.sdd/runtime.sqlite`，§10 和 §13 描述 WAL/busy timeout、schema compatibility 与 rollback；原 Phase 1 文件型 state 已作为 legacy compatibility 处理。
- `api_schema` risk: §8 覆盖 CLI、contract、project config、task/result/delegation schema。
- `security/path` risk: §10/§14 覆盖 path normalization、safe branch/file segment、高风险动作由 Claude Code 权限和用户确认控制。
- `ci_build` risk: §15 给出最小验证矩阵；本次未运行命令。

## 16. Open Questions

- Phase 1.10 文档明确真实业务仓库 / Java-Spring-MyBatis 试跑不在本次已执行范围；若要对外宣称“真实业务仓库完成 Phase 1 验收”，需要新 trial evidence。
- Current code keeps `PROJECT_CONFIG_CONTRACT = phase-1.2-project-contract` while schema docs define `sdd-project-yml-v1` as canonical;是否需要在后续迁移中统一 contract id，未在现有文档/代码中确认。
- Legacy `sync-back proposal` 在 Phase 1.8/1.10 evidence 中存在，但 Phase 9 active happy path 已移除 sync-back；历史 evidence 如何在所有用户文档中一致标注为 legacy/historical，仍需后续文档治理确认。
- `sdd do task` CLI handler 文件未在本次完整读取；core implementation 已确认，CLI 参数面以当前 help/tests 为准仍需后续核对。
- Phase 1 原始 `state.json/events.jsonl` contracts 与当前 SQLite-first `run-state-contract.md` 文档版本混合存在；面向新用户的最小解释文本是否需要再简化，未在现有文档/代码中确认。

## Phase Gate Checkpoint

- ready_for_tasks: `true`
- blockers:
  - `None for documenting Phase 1 plan baseline; implementation was already completed per PHASE_STATUS.md.`
- required_user_decisions:
  - `If this document is used for public Phase 1 claims, decide whether to explicitly exclude or separately run a Java/Spring/MyBatis real-project trial.`
- checkpoint_summary:
  - Phase 1.0~1.10 completion is documented and code evidence confirms the key current runtime/parser/artifact/verify/doctor surfaces。
  - Current implementation has evolved beyond Phase 1 into SQLite-first runtime and stage evidence refs; this plan preserves that distinction instead of rewriting history。

## 证据来源

实际读取、搜索并在本文引用的文件：

- `D:\project\sdd-agent-platform\templates\plan-template.md`
- `D:\project\sdd-agent-platform\context\memory\MEMORY.md`
- `D:\project\sdd-agent-platform\docs\research\自建_SDD_subagent_工作流平台方案.md`
- `D:\project\sdd-agent-platform\docs\architecture\lifecycle-decision-model.md`
- `D:\project\sdd-agent-platform\docs\architecture\sdd-agent-platform-architecture.md`
- `D:\project\sdd-agent-platform\.sdd\project.yml`
- `D:\project\sdd-agent-platform\specs\master\phases\README.md`
- `D:\project\sdd-agent-platform\specs\master\phases\PHASE_STATUS.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.0-lifecycle-research.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.1-architecture-baseline.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.2-runtime-skeleton.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.3-contract-templates-adapters.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.4-commands-agents-workflows.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.5-sdd-parser-task-model.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.6-artifact-delegation-contract.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.7-claude-code-command-integration.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.8-single-task-loop.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.9-goal-verify-doctor.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-1.10-real-project-trial.md`
- `D:\project\sdd-agent-platform\specs\master\phase1.0-plan.md` and other `D:\project\sdd-agent-platform\specs\master\phase1*.md` matched by repository search for headings/status/validation/task evidence
- `D:\project\sdd-agent-platform\schemas\contracts\project-yml-contract.md`
- `D:\project\sdd-agent-platform\schemas\contracts\run-state-contract.md`
- `D:\project\sdd-agent-platform\schemas\contracts\event-log-contract.md`
- `D:\project\sdd-agent-platform\schemas\contracts\lifecycle-decision-contract.md`
- `D:\project\sdd-agent-platform\schemas\contracts\sdd-task-contract.md`
- `D:\project\sdd-agent-platform\schemas\contracts\sdd-result-contract.md`
- `D:\project\sdd-agent-platform\schemas\contracts\delegation-liveness-contract.md`
- `D:\project\sdd-agent-platform\schemas\contracts\doctor-static-assets-contract.md`
- `D:\project\sdd-agent-platform\adapters\generic.yml`
- `D:\project\sdd-agent-platform\adapters\java-maven.yml`
- `D:\project\sdd-agent-platform\packages\core\src\contracts.ts`
- `D:\project\sdd-agent-platform\packages\core\src\config\project-config.ts`
- `D:\project\sdd-agent-platform\packages\core\src\config\init-project.ts`
- `D:\project\sdd-agent-platform\packages\core\src\runtime-paths.ts`
- `D:\project\sdd-agent-platform\packages\core\src\storage\runtime-store.ts`
- `D:\project\sdd-agent-platform\packages\core\src\run-state\model.ts`
- `D:\project\sdd-agent-platform\packages\core\src\run-state\run-state.ts`
- `D:\project\sdd-agent-platform\packages\core\src\run-state\events.ts`
- `D:\project\sdd-agent-platform\packages\core\src\sdd-docs\task-parser.ts`
- `D:\project\sdd-agent-platform\packages\core\src\sdd-docs\task-inspection.ts`
- `D:\project\sdd-agent-platform\packages\core\src\artifacts\sdd-result.ts`
- `D:\project\sdd-agent-platform\packages\core\src\delegation\validation.ts`
- `D:\project\sdd-agent-platform\packages\core\src\verification\single-task-loop.ts`
- `D:\project\sdd-agent-platform\packages\core\src\verification\goal-verify.ts`
- `D:\project\sdd-agent-platform\packages\core\src\doctor\doctor.ts`
- `D:\project\sdd-agent-platform\packages\cli\src\commands\run.ts`
- `D:\project\sdd-agent-platform\packages\cli\src\commands\doctor.ts`

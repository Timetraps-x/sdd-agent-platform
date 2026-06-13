---
plan_id: phase-6-project-plan
spec_id: phase-6-agent-skill-runtime-harness-and-runtime-hardening
branch: master
lifecycle_profile: full
risk_level: high
owner: platform
reviewers: []
related_phases:
  - phase6.0
  - phase6.1
  - phase6.2
  - phase6.3
  - phase6.4
  - phase6.5
  - phase6.6
  - phase6.7
  - phase6.8
  - phase6.9
  - phase6.10
created_at: 2026-06-03
updated_at: 2026-06-03
status: evidence-based-draft
---

> 归档说明（2026-06-11）：本文是历史 phase/plan 记录，其中 `verifies`、`do`、`test`、`goal-verify` 等名称仅表示当时设计/实现上下文；当前 public lifecycle 已收敛为 `spec -> plan -> tasks -> execute -> ship`，旧名称不再是 runtime/public stage。涉及当前实现时以 `README.md`、`docs/stage/*.md`、`workflows/execute.yml` 和代码 contract 为准。

# Plan: Phase 6 Agent / Skill Runtime Harness 与运行时硬化

本文参考 `D:\project\sdd-agent-platform\templates\plan-template.md` 的 plan 结构，汇总 Phase 6 / 6.x 已规划与已落地的实现细节。正文中文；代码标识、路径、命令、contract id、status enum 保持原文。

本文件只基于已读取的 phase 文档与 `packages` 实现证据。未能由文档或代码确认的能力，明确标注为“未在现有文档/代码中确认”。

## 0. Metadata

- spec_id: `phase-6-agent-skill-runtime-harness-and-runtime-hardening`
- plan_id: `phase-6-project-plan`
- branch: `master`
- lifecycle_profile: `full`
- risk_level: `high`
- owner: `platform`
- reviewers: []
- related_tasks: []
- created_at: `2026-06-03`
- updated_at: `2026-06-03`
- evidence_basis:
  - `specs/master/phase6*.md`
  - `specs/master/phases/phase-6*.md`
  - `packages/core/src/**`
  - `packages/cli/src/**`

## 0.1 Requirement Trace

| Spec / Phase Item | Plan Section | Design Response |
|---|---|---|
| Phase 6.0 Agent / Skill / Team Runtime Harness | §4, §5, §8 | 将 `agent_fit`、`allowed_agents`、`required_artifacts`、`autonomy`、`risk` 转成 router 输入，定义 AgentProfile、SkillCapability、CapabilitySource、ToolPermission、HostAdapter、TeamMode、EvidenceIngestion 等 contract。 |
| Phase 6.1 Resident Agent Worker Runtime | §7, §9, §13 | 增加 `ResidentWorkerRuntimeRecord`、lease/heartbeat/status/inspect；runtime liveness 不改变 completion gate。 |
| Phase 6.2 RC Stabilization | §3, §14, §17 | 收敛 core/CLI/test 边界、CLI UX、package hygiene 与 RC validation checklist；不新增 agent 能力。 |
| Phase 6.3 Declarative Agent/Skill Capability Runtime | §5, §8 | `.sdd/project.yml` 支持 `agent_runtime` 声明；merged registry = built-in baseline + project config declarations；未知、重复、越权声明 fail closed。 |
| Phase 6.4 Spec Partition Entry | §6, §7, §13 | workflow partition resolver 由 `/sdd:spec` 作为入口；`sdd status` 只读查看 partition；branch name 需要 safe partition mapping。 |
| Phase 6.5 Parallel Branch Run Isolation | §7, §9, §13 | run state/index 绑定 `partition`、`gitBranch`、`taskId`、`affectedFiles`、document hashes；latest eligible run 按 partition+task 解析。 |
| Phase 6.6 Documentation Information Architecture | §2, §13 | 文档 IA 区分普通 Markdown、runtime contract assets、SDD execution archive、generated AI entries；高风险迁移先 reference-aware。 |
| Phase 6.7 Token Budget and Output Dedup Runtime | §5, §8, §14 | 统一 JSON/compact JSON 输出、收敛重复 prose，保持 schema/contract/status/path/task id 稳定。 |
| Phase 6.8 Project Document Language Runtime | §8, §13 | `docs_language` 是项目级文档 prose 参数；runtime CLI/JSON/contract 默认英文。 |
| Phase 6.9 Runtime Trust Layer and Fast Path Hardening | §5, §8, §9, §12 | CER/PROV/attestation/policy、InvocationLedger、route cache、doctor trust、team-mode cost routing；weak evidence 不得成为 PASS。 |
| Phase 6.10 Context Budget Runtime and Non-authoritative Log Workers | §5, §8, §9, §12 | `ContextBuildPackage`、evidence summary、log worker summary 均 `authoritative: false` / `usableForPass: false`，用于上下文预算，不用于 PASS。 |

## 1. Background / Context

Phase 6 的总方向不是把 SDD 平台改造成通用多 agent OS，也不是复制外部 agent prompt pack。Phase 6.0 明确将 Claude Code、OpenCode / Oh My OpenAgent、Roo/Cline、cc-sdd、agency-agents、wshobson、Aider / SWE-agent、CrewAI / AutoGen / LangGraph 等外部机制转译为 SDD-owned runtime contract layer：外部来源是素材库、机制库和 capability source，SDD 仍掌握 profile、task state、risk gate、required artifacts、completion truth、verify/doctor。

Phase 6 后续小阶段围绕同一方向补齐：

- 6.1 把一次性 delegation 推进到 resident worker runtime 的 lease/heartbeat/observability。
- 6.2 稳定 RC 形态，不扩大功能。
- 6.3 让 agent/skill/source 从内置 catalog 进入声明式 merged runtime registry。
- 6.4 / 6.5 收口 branch/spec partition 和 run isolation。
- 6.6 建立文档 IA 边界，避免 runtime contract assets 被当作普通 Markdown 随意迁移。
- 6.7 / 6.8 收敛 token 输出和项目文档语言边界。
- 6.9 强化 runtime trust 与 fast path，防止弱证据和缓存污染 PASS。
- 6.10 增加 context budget 与非权威 log worker，降低上下文压力但不改变 truth authority。

## 2. Goals and Non-goals

### Goals

- 建立 SDD-owned agent / skill / team execution harness，让 host-provided agents、skills、MCP、tools 可被 SDD router 选择、约束、记录和审计。
- 将 task metadata、lifecycle risk gate、available capabilities、tool permission、team-mode activation 统一为 `AgentRouterDecision`。
- 提供 built-in + project-config merged runtime registry，允许项目声明额外 profile、skill capability、source、alias、routing rule、adapter mapping。
- 保证外部素材库只作为结构化 metadata / quarantined source，不作为直接 prompt import 或 workflow authority。
- 为 worker liveness、run partition、document hashes、local run index、affected file conflict、runtime trust、context budget 提供可查询 runtime state。
- 把 weak evidence、mention-only PASS、catalog presence、cache hit、summary/log worker 明确排除出 PASS source evidence。
- 保持 runtime CLI/JSON/contract key/status enum/path/task id 英文稳定；文档 prose 可通过项目级 `docs_language` 控制。

### Non-goals

- 不重造 Claude Code agent / skill / command / MCP 体系。
- 不重造 OpenCode plugin runtime、Cline/Roo runtime、CrewAI/AutoGen/LangGraph 多 agent framework 或通用 scheduler。
- 不批量复制外部 agent prompt/persona/model config。
- 不让 team-mode、resident worker、context package、log summary、route cache 绕过 SDD lifecycle risk gate、tool permission、required artifacts、verify、doctor 或 sync-back policy。
- 不在 Phase 6 实现 Phase 8 code graph、embedding store、graph database、impact analysis。
- 不实现 daemon、tmux focus/grid UI、远程 worker fleet 或进程 supervisor；这些在 Phase 6.1 / 6.3 / 6.9 / 6.10 文档中均被列为非目标或未确认。

## 3. Current State Analysis

### 3.1 已确认的文档状态

- `specs/master/phases/phase-6.0-agent-skill-runtime-harness.md` 定义 Phase 6.0 的定位、依赖、调研转译、Anti Big-Prompt 原则、范围、Team-Mode 转译、复用优先级和验收标准。
- `specs/master/phase6.0-plan.md` 明确 contract set、router semantics、external material strategy、team-mode plan、execution flow、安全规则和 implementation order。
- `specs/master/phases/phase-6.1-resident-agent-worker-runtime.md` 和 `specs/master/phase6.1-plan.md` 定义 resident worker runtime record、状态、CLI surface、doctor/inspect 行为。
- `specs/master/phases/phase-6.2-rc-stabilization.md` 到 `phase-6.10-context-budget-runtime-log-workers.md` 明确每个小阶段定位、范围、非目标、交付物和验收标准。

### 3.2 已确认的代码状态

- Contract constants 已存在于 `packages/core/src/contracts.ts`：
  - `AGENT_SKILL_TEAM_RUNTIME_CONTRACT_VERSION`
  - `CAPABILITY_SOURCE_CATALOG_VERSION`
  - `EXTERNAL_AGENT_PACK_IMPORT_POLICY_VERSION`
  - `TOOL_PERMISSION_SPEC_VERSION`
  - `HOST_ADAPTER_CONTRACT_VERSION`
  - `AGENT_ROUTER_CONTRACT_VERSION`
  - `TEAM_MODE_POLICY_VERSION`
  - `EVIDENCE_INGESTION_CONTRACT_VERSION`
  - `AGENT_EXECUTION_RECORD_CONTRACT_VERSION`
  - `TEAM_SESSION_RECORD_CONTRACT_VERSION`
  - `RESIDENT_WORKER_RUNTIME_CONTRACT_VERSION`
  - `INVOCATION_LEDGER_CONTRACT_VERSION`
  - `ROUTE_CACHE_CONTRACT_VERSION`
  - `RUNTIME_PROFILE_CONTRACT_VERSION`
  - `CONTEXT_BUDGET_CONTRACT_VERSION`
  - `EVIDENCE_SUMMARY_CONTRACT_VERSION`
  - `CONTEXT_PACKAGE_CONTRACT_VERSION`
  - `LOG_WORKER_SUMMARY_CONTRACT_VERSION`
- Agent runtime type model 存在于 `packages/core/src/router/agent-runtime.ts`，覆盖 profile、skill capability、capability source、project runtime config、external pack inspection、tool permission、host adapter、team mode、execution/team records、router decision、inspection registry。
- Built-in static runtime catalog 存在于 `packages/core/src/registries/agent-runtime-static.ts`，包含 built-in profiles、model policies、host adapter contract、evidence ingestion contract、delegation waves。
- Registry merge 存在于 `packages/core/src/router/runtime-registry.ts`，将 built-ins 与 project config 合并，并对 duplicate profile/capability/source fail closed。
- Runtime skill import 存在于 `packages/core/src/router/runtime-import.ts`，可把 skill capability/source 写入 `.sdd/project.yml` 的 `agent_runtime` section，并阻止覆盖 built-in source/capability。
- Routing 存在于 `packages/core/src/router/routing.ts`，`routeSddTask(...)` 解析 context、task、stage binding、latest eligible runs、lifecycle/risk gate、routing rules、profile selection、tool permission、team mode、capability decision、cache/profile spans。
- Resident worker runtime 存在于 `packages/core/src/execution/resident-worker.ts`，实现 claim/heartbeat/list/inspect、lease 状态推导和 queue/adapter 校验。
- Local run index 存在于 `packages/core/src/run-state/run-index.ts`，记录 `latestByPartitionTask` 与 `activeByAffectedFile`，并从 runtime state 重建。
- Context budget/runtime projection 存在于 `packages/core/src/context/build-package.ts`、`packages/core/src/context/log-worker.ts`、`packages/cli/src/commands/context.ts`。
- Runtime store 存在于 `packages/core/src/storage/runtime-store.ts`，使用 `.sdd/runtime.sqlite`，包含 runs/events/artifacts/agent_executions/team_sessions/worker_runtimes/projections/activities/stage artifacts 等表。

### 3.3 已知失败模式与约束

- 外部 material 的 catalog presence 不能被解释为 material usage evidence；Phase 6.9 文档明确要求 invocation ledger。
- AC id、复制 acceptance 文本、模板 TODO、`Mentioned in artifacts/...` 不能单独成为 PASS。
- Host session status、tmux pane state、external prompt summary、MCP output without SDD evidence mapping 均不是 canonical truth。
- Context package、evidence summary、log worker summary 是 non-authoritative / unusable for PASS。
- Runtime store 使用 SQLite WAL 和 `busy_timeout = 5000`；更细粒度的跨进程锁策略未在现有 Phase 6 文档/代码中确认。

## 4. Target Design Overview

目标设计采用 contract-first runtime layer：

```text
spec / plan / tasks
  -> lifecycle risk gate
  -> capability source catalog + external pack quarantine
  -> AgentRouterContract
  -> ToolPermissionSpec / TeamModePolicy / DelegationWavePolicy
  -> HostAdapterContract
  -> host agents / skills / MCP / CLI tools / shell / browser
  -> AgentExecutionRecord / TeamSessionRecord / TeamMessageRecord / ResidentWorkerRuntimeRecord
  -> EvidenceIngestionContract / InvocationLedger / policy-backed coverage
  -> runtime.sqlite + run artifacts
  -> verify / doctor / sync-back / status
  -> context budget projections / Phase 8 graph inputs
```

关键边界：

- SDD runtime 负责决策、约束、记录和验证。
- Host adapter 只负责执行投影与返回 provenance。
- 外部 pack 只可通过 quarantine、license/source attribution、scan、SDD mapping 后成为 capability metadata。
- Worker runtime 只提供 liveness / lease / observability，不完成任务、不生成 PASS。
- Fast path/cache 只缓存 derived facts/projections/policy decisions，不成为 correctness boundary。
- Log/context worker 只做摘要/投影/索引，不驱动 workflow state。

## 5. Architecture / Component Design

```plantuml
@startuml
title Phase 6 Component Impact

package "SDD Documents" {
  component "specs/<branch>/spec.md" as Spec
  component "specs/<branch>/plan.md" as Plan
  component "specs/<branch>/tasks.md" as Tasks
}

package "Runtime Contracts" {
  component "AgentProfileContract" as AgentProfile
  component "SkillCapabilityContract" as SkillCapability
  component "CapabilitySourceCatalog" as CapabilitySource
  component "ToolPermissionSpec" as ToolPermission
  component "TeamModePolicy" as TeamMode
  component "EvidenceIngestionContract" as EvidenceIngestion
}

package "Core Runtime" {
  component "buildAgentSkillRuntimeRegistry" as Registry
  component "routeSddTask" as Router
  component "ResidentWorkerRuntime" as Worker
  component "LocalRunIndex" as RunIndex
  component "Runtime Trust / Policy" as Trust
  component "ContextBuildPackage" as ContextPkg
}

package "Host / Tools" {
  component "Claude Code / OpenCode adapter" as Host
  component "MCP / CLI / browser tools" as Tools
}

database ".sdd/runtime.sqlite" as DB

Spec --> Router
Plan --> Router
Tasks --> Router
Registry --> Router
AgentProfile --> Registry
SkillCapability --> Registry
CapabilitySource --> Registry
Router --> ToolPermission
Router --> TeamMode
Router --> Host : host projection
Host --> Tools
Host --> Worker : delegation / background execution
Worker --> DB : worker_runtimes
Router --> DB : projections / route binding
Host --> DB : agent_executions / team_sessions / activities
Trust --> DB : policy decisions / evidence claims
RunIndex --> DB : derived latest run view
ContextPkg --> DB : non-authoritative projection
EvidenceIngestion --> Trust
@enduml
```

### 5.1 Agent / Skill / Source Registry

- Built-in registry 来自 `BUILT_IN_AGENT_PROFILES`、`BUILT_IN_SKILL_CAPABILITIES`、`BUILT_IN_CAPABILITY_SOURCES`。
- Project declarations 来自 `.sdd/project.yml` 的 `agent_runtime`，通过 `parseAgentRuntimeConfig` 注入 `readProjectConfig`。
- `mergeAgentSkillRuntimeRegistry(...)` 合并 built-in 与 project config，并对 duplicate id 产生 `ContractValidationIssue`。
- `importRuntimeSkillCapability(...)` 支持导入 capability/source section，但：
  - `source !== 'project'` 时 `quarantineRequired = true`，`quarantineStatus = 'required'`。
  - `forbiddenAuthority` 包括 lifecycle gate、stage completion、truth-alignment、ship readiness、permission escalation。
  - built-in capability/source 不允许被 project-config overwrite。

### 5.2 Router

`routeSddTask(...)` 的已确认输入包括：

- task id / task text binding；
- resolved branch / partition；
- parsed SDD docs；
- stage route binding；
- latest eligible run state；
- merged runtime registry；
- agent capability catalog；
- lifecycle/risk gate；
- routing rules / aliases / adapter mappings；
- `teamModeActivation`；
- optional content-addressed route cache。

已确认输出包括 `AgentRouterDecision`：`category`、`recommendedProfile`、`allowedProfiles`、`rejectedProfiles`、`requiredCapabilities`、`toolPermission`、`modelPolicy`、`teamMode`、`autonomyCeiling`、`lifecycleGate`、`requiredStages`、`requiredArtifacts`、`blockedReason`、`nextAction`、`capabilityDecision`、`registrySources`、`resolvedAliases`、`routingRuleHits`、`quarantineWarnings`、`adapterMapping`、`cache`、`profile`。

### 5.3 Resident Worker Runtime

- `claimResidentWorkerRuntime(...)` 包装 `runBackgroundExecutor(...)`，成功后写 `ResidentWorkerRuntimeRecord` 并 append `worker_runtime_claimed` event。
- `heartbeatResidentWorkerRuntime(...)` 更新 runtime lease，并同步 delegation `lastHeartbeatAt` / `timeoutSeconds`；terminal delegation 不可 heartbeat 重新激活。
- `listResidentWorkerRuntimes(...)` 与 `inspectResidentWorkerRuntime(...)` 基于 queue item、adapter、lease 派生 active/stale/terminal/blocked 状态。

### 5.4 Runtime Store

`packages/core/src/storage/runtime-store.ts` 已确认 `.sdd/runtime.sqlite` schema 包含：

- run/event/source snapshot 基础表：`runs`、`events`、`source_snapshots`、`projections`。
- Phase 6 agent/team/worker 表：`agent_executions`、`team_sessions`、`worker_runtimes`、`activities`。
- trust/evidence 表：`policy_decisions`、`evidence_claims`、`evidence_attachments`、`artifact_payloads`、`evidence_sets`、`selection_pointers`。
- Phase 6.9/6.10 相关缓存/验证/上下文支撑：`validation_cache_entries`、`validation_cache_uses`、`durable_gaps` 等。

## 6. Interaction / Sequence Design

### 6.1 Task route to execution evidence

```plantuml
@startuml
title Phase 6 Route and Execution Flow
actor User
participant "CLI" as CLI
participant "routeSddTask" as Router
participant "Runtime Registry" as Registry
participant "Lifecycle / Risk Gate" as Risk
participant "HostAdapterContract" as Host
participant "Runtime Store" as Store
participant "Verify / Doctor" as Verify

User -> CLI : sdd tasks route / sdd do task
CLI -> Router : taskId, branch, agent, teamModeActivation
Router -> Registry : buildAgentSkillRuntimeRegistry(projectRoot)
Registry --> Router : profiles, skills, sources, aliases, rules
Router -> Risk : evaluate lifecycle/risk/task gates
Risk --> Router : autonomy ceiling / blocked reason
Router -> Host : profile + toolPermission + evidence targets
Host --> Store : AgentExecutionRecord / TeamSessionRecord / activities
Host --> Store : artifacts / evidence refs
Router --> CLI : AgentRouterDecision + nextAction
CLI -> Verify : later verify/doctor consumes runtime evidence
Verify -> Store : policy-backed coverage / diagnostics
Verify --> User : PASS / FAIL / BLOCKED / next command
@enduml
```

### 6.2 Resident worker lease flow

```plantuml
@startuml
title Resident Worker Runtime Lease Flow
actor User
participant "CLI worker-runtime" as CLI
participant "claimResidentWorkerRuntime" as Claim
participant "runBackgroundExecutor" as Background
participant "Runtime Store" as Store
participant "heartbeatResidentWorkerRuntime" as Heartbeat
participant "Delegation Queue" as Queue

User -> CLI : sdd worker-runtime claim <task_id>
CLI -> Claim : taskId, runId?, agent?, workerAdapterId?
Claim -> Background : claim delegation
Background --> Claim : delegationId, queueItemId, runId
Claim -> Store : recordRuntimeWorkerRuntime(status=claimed)
Claim --> User : runtimeId, leaseExpiresAt

User -> CLI : sdd worker-runtime heartbeat <runtime_id> --run <run_id>
CLI -> Heartbeat : runtimeId, runId
Heartbeat -> Store : readRuntimeWorkerRuntime
Heartbeat -> Queue : find queueItem / delegation status
alt delegation terminal
  Heartbeat -> Store : status=terminal
  Heartbeat --> User : create new delegation id for retry
else lease renewable
  Heartbeat -> Store : status=active, lastHeartbeatAt, leaseExpiresAt
  Heartbeat --> User : active until leaseExpiresAt
end
@enduml
```

### 6.3 Context budget flow

```plantuml
@startuml
title Context Package Projection Flow
actor User
participant "sdd context build" as CLI
participant "buildContextBuildPackage" as Builder
participant "SDD Docs Parser" as Docs
participant "Context Budget" as Budget
participant "Runtime Store" as Store

User -> CLI : sdd context build --task T --mode do --profile brief --json
CLI -> Builder : taskId, mode, agent, profile
Builder -> Docs : resolve branch and inspect task
Docs --> Builder : task, docs refs, gaps
Builder -> Budget : contextBudgetForProfile(profile)
Budget --> Builder : maxBytes / accounting
Builder -> Store : recordRuntimeProjection(context_build)
Builder --> CLI : ContextBuildPackage(authoritative=false, usableForPass=false)
CLI --> User : compact JSON/text
@enduml
```

## 7. State / Data Design

### 7.1 Resident worker state machine

```plantuml
@startuml
title ResidentWorkerRuntime Status
[*] --> claimed : successful claim
claimed --> active : heartbeat within lease
claimed --> stale : leaseExpiresAt < now
active --> active : heartbeat renews lease
active --> stale : lease expires while delegation RUNNING
claimed --> terminal : delegation terminal
active --> terminal : delegation terminal
stale --> active : heartbeat renews non-terminal delegation
stale --> terminal : delegation terminal
[*] --> blocked : claim/inspect contract issue
blocked --> blocked : issue remains
terminal --> terminal : heartbeat cannot reactivate
@enduml
```

已确认字段：`runtimeId`、`runId`、`taskId`、`agent`、`workerAdapterId`、`delegationId`、`queueItemId`、`expectedArtifact`、`status`、`claimedAt`、`lastHeartbeatAt`、`leaseSeconds`、`leaseExpiresAt`、`updatedAt`、`evidenceSummary`。

### 7.2 Router decision data

`AgentRouterDecision` 是 Phase 6 的核心 routing state。它是 derived decision，不是 completion truth。已确认字段见 §5.2。

### 7.3 Registry data

`ProjectAgentRuntimeConfig` 已确认包括：

- `profiles: AgentProfileContract[]`
- `skillCapabilities: SkillCapabilityContract[]`
- `capabilitySources: CapabilitySourceCatalogEntry[]`
- `aliases: Record<string, string>`
- `routingRules: AgentRuntimeRoutingRule[]`
- `adapterMappings: AgentRuntimeAdapterMapping[]`

### 7.4 Runtime store data

`.sdd/runtime.sqlite` 是 runtime mutable state 的主要持久化面。Markdown 文档与 `.sdd/runs/<branch>/<stage>/*.md` 是 durable human/agent-authored semantic evidence；runtime close/recording 不应反向 author Markdown。该边界在现有 `instructions.ts` 的 plan/tasks/do/test/ship instruction 中也被明确为 forbidden side effect：`runtime-authored Markdown artifacts`。

### 7.5 Context/log worker data

`ContextBuildPackage`、`LogWorkerSummary` 均已确认设置：

- `authoritative: false`
- `usableForPass: false`

`LogWorkerSummary` 校验还禁止 `status`、`verdict`、`routeDecision`、`doctorVerdict`、`truthAlignmentReady` 等 workflow decision field。

## 8. Interface / API / Schema Design

### 8.1 CLI Surfaces

已确认或文档声明的 Phase 6 相关 CLI surface：

| Surface | Evidence | Purpose |
|---|---|---|
| `sdd worker-runtime claim <task_id>` | Phase 6.1 文档 / `resident-worker.ts` | 创建 worker runtime record 和 background delegation claim。 |
| `sdd worker-runtime heartbeat <runtime_id> --run <run_id>` | Phase 6.1 文档 / `resident-worker.ts` | 续租 runtime lease；terminal delegation 不可重新激活。 |
| `sdd worker-runtime status --run <run_id>` | Phase 6.1 文档 / `resident-worker.ts` | 汇总 active/stale/terminal/blocked runtime。 |
| `sdd worker-runtime inspect <runtime_id> --run <run_id>` | Phase 6.1 文档 / `resident-worker.ts` | 显示 adapter、queue、lease、安全下一步。 |
| `sdd context build --task <task_id> --mode do|verify|doctor [--agent <agent>] [--branch <branch>] [--profile brief|normal|forensic] [--json|--compact-json]` | `packages/cli/src/commands/context.ts` | 输出 non-authoritative context package。 |
| `sdd evidence summary <run_id> [--task <task_id>] [--json|--compact-json]` | `packages/cli/src/commands/context.ts` | 输出 evidence summary projection。 |
| `sdd plan close --branch <branch> --json` | `packages/core/src/instructions.ts` / user instruction | runtime validate refs/frontmatter/contracts/hashes and writes SQLite only；不 author Markdown。 |

部分 command group 的 handler 文件未在本次读取中逐项确认；例如 `sdd worker-runtime` 的 CLI dispatcher 具体文件未单独读取，命令存在性主要由 Phase 6.1 文档和 core API 支撑。若要求精确 CLI handler，请后续读取 `packages/cli/src/commands/**` 中相关 handler。

### 8.2 Contract / Type Interfaces

核心 TypeScript contracts 已在 `packages/core/src/router/agent-runtime.ts` 确认：

- `AgentProfileContract`
- `SkillCapabilityContract`
- `CapabilitySourceCatalogEntry`
- `ProjectAgentRuntimeConfig`
- `ExternalAgentPackImportInspection`
- `ModelPolicyContract`
- `ToolPermissionSpec`
- `HostAdapterContract`
- `DelegationWavePolicy`
- `TeamModePolicy`
- `EvidenceIngestionContract`
- `AgentExecutionRecord`
- `TeamMessageRecord`
- `TeamSessionRecord`
- `AgentRouterDecision`
- `AgentSkillTeamRuntimeInspection`
- `SkillCapabilityRegistry`
- `CapabilitySourceCatalog`

### 8.3 Project Config Schema

已确认 `ProjectConfig` 在 `packages/core/src/config/project-config.ts` 支持 `agentRuntime?: TAgentRuntimeConfig`，并且 `renderProjectConfig(...)` 明确 `docs_language` 注释：runtime CLI/JSON output remains English。

`agent_runtime` 的 YAML 渲染由 `packages/core/src/router/runtime-import.ts` 的 `renderAgentRuntimeSection(...)` 生成，字段包括：

- `profiles`
- `capability_sources`
- `skill_capabilities`
- `aliases`
- `routing_rules`
- `adapter_mappings`

### 8.4 Runtime Store Schema

已确认 Phase 6 相关 SQLite schema：

- `agent_executions(execution_id, run_id, task_id, profile, status, created_at, updated_at, payload_json)`
- `team_sessions(team_id, run_id, task_id, status, created_at, updated_at, payload_json)`
- `worker_runtimes(runtime_id, run_id, task_id, status, claimed_at, updated_at, payload_json)`
- `activities(activity_id, run_id, task_id, branch, kind, ref, status, created_at, payload_json)`
- `projections(projection_id, projection_type, scope_key, generated_at, payload_json)`
- `validation_cache_entries` / `validation_cache_uses`

## 9. Algorithms

### 9.1 Agent route algorithm

已确认的 `routeSddTask(...)` 算法：

1. Build merged runtime registry。
2. Inspect agent capability catalog。
3. Resolve SDD context / branch / partition。
4. Parse SDD branch docs。
5. Bind stage route for `entry: 'sdd:do'`。
6. Select latest eligible runs by task，构造 `runtimeByTask`。
7. Compute route cache key based on task/branch/agent/team activation/approved/document hashes/policy versions。
8. If cache enabled and hit，返回 non-authoritative cached decision，并附 `cache.status = 'hit'`。
9. Inspect task and blocking gaps。
10. Match routing rules and derive allowed profiles / aliases。
11. Resolve lifecycle/risk decision and workflow gate。
12. Resolve dependency blockers。
13. Choose recommended profile or delegated profile。
14. Compute category、autonomy ceiling、required capabilities、tool permission、model policy、team mode、capability decision。
15. Write route binding projection if unblocked。
16. Write route cache if enabled。
17. Return `AgentRouterDecision` with `nextAction`。

### 9.2 Runtime skill import algorithm

`importRuntimeSkillCapability(...)`：

1. Normalize request：`capabilityId`、`sourceRef`、`sourceId`、name、domains、stages、attribution、allowedEvidenceTypes。
2. Validate required fields。
3. Build current registry；如果目标 id 是 built-in，blocked。
4. Read `.sdd/project.yml` and parse existing `agent_runtime`。
5. Build imported capability source and skill capability。
6. Merge with existing project runtime config；conflict without `force` blocked。
7. Validate merged registry。
8. Render/upsert `agent_runtime` section；`dryRun` returns preview；otherwise write project config。

### 9.3 Resident worker lease algorithm

- Default lease = `900` seconds。
- `leaseExpiresAt = fromIso + leaseSeconds * 1000`。
- Derived status：
  - `blocked` remains blocked。
  - existing `terminal` or terminal queue item => `terminal`。
  - expired lease => `stale`。
  - has `lastHeartbeatAt` => `active`。
  - otherwise `claimed`。

### 9.4 Route cache algorithm

`routeCacheKey(...)` hashes a JSON payload containing route/cache contract versions、router version、team mode policy version、acceptance policy version、runtime version、tool capability/plugin/worker registry versions、task/branch/agent/teamModeActivation/approved/document hashes。Cache metadata explicitly has `authoritative: false`。

### 9.5 Context budget algorithm

`buildContextBuildPackage(...)`：

1. Resolve branch and parse SDD docs。
2. Inspect task。
3. Derive role from agent。
4. Build source refs for `tasks.md`、`plan.md`、`spec.md`、affected files、required artifacts、route cache、run index。
5. Split refs into must/optional/deferred by mode and role。
6. Apply `contextBudgetForProfile(profile)`。
7. Trim optional/deferred/accounting until serialized package fits budget。
8. Record non-authoritative runtime projection。

## 10. Concurrency / Transaction / Consistency Design

| Concern | Confirmed Design | Remaining Gap |
|---|---|---|
| SQLite runtime store concurrency | `PRAGMA foreign_keys = ON`、`PRAGMA busy_timeout = 5000`、`PRAGMA journal_mode = WAL` 已确认。 | 跨进程高并发写入策略、冲突重试策略、长期 transaction 边界未在现有文档/代码中确认。 |
| Worker runtime liveness | Lease/heartbeat/status derive state；terminal delegation 不可 heartbeat 重新激活。 | daemon、remote worker fleet、process supervisor 未确认且 Phase 6 文档列为非目标。 |
| Multi-branch run isolation | local run index 记录 `latestByPartitionTask`、`activeByAffectedFile`；Phase 6.5 要求 partition+task latest eligible run。 | full worktree isolation / 真正后台多 worktree 调度器未确认且非目标。 |
| Route cache consistency | route cache key 包含 runtime/policy/document hashes 和 options；cache metadata `authoritative: false`。 | cache cleanup/eviction policy 未在现有文档/代码中确认。 |
| Evidence consistency | Phase 6.9 要求 CER/PROV/attestation/policy-backed coverage；runtime store 有 policy/evidence tables。 | 所有 weak evidence fixtures 的当前完整覆盖结果未在本次读取中逐项确认。 |
| Context/log worker authority | context/log summary 均 non-authoritative and unusable for PASS；log summary validator 禁 workflow decision fields。 | log worker 实际异步调度/后台执行机制未在现有文档/代码中确认。 |

## 11. Key Design Decisions

| Decision | Reason | Tradeoff | Rejected alternatives |
|---|---|---|---|
| Contract-first 而非 prompt-first | Phase 6.0 明确 Anti Big-Prompt；risk/evidence/state/permission 不应由自然语言 prompt 承载。 | 需要更多 type/contract/schema 与 router 逻辑。 | 批量复制外部 agent prompt；用 persona prompt 表达 workflow state。 |
| Host adapter 是 provenance，不是 truth authority | SDD completion truth 由 artifacts、run state/events、verify、doctor 决定。 | Host status 不能直接简化为 PASS。 | 把 host session done/tmux pane state 当作完成状态。 |
| Team-mode 默认 `auto` | 低风险保持 off，review/validation 用 review-lite，高风险才 hyperplan/security-research。 | 路由解释更复杂。 | 全局强制 team-mode；完全禁用 team-mode。 |
| Project runtime declarations fail closed | Phase 6.3 要求 unknown/duplicate/overreach fail closed。 | 用户导入外部 capability 需补 attribution/evidence。 | 隐式接受第三方 agent pack。 |
| Runtime store 承载 mutable state，Markdown 承载 human/agent-authored evidence | 避免 runtime author/repair Markdown；支持 hash/projection/gate state。 | 需要维护 SQLite schema 和 import/repair diagnostics。 | 让 runtime close 自动生成或修复 Markdown。 |
| Cache / context package / log worker 均 non-authoritative | 避免快路径和摘要污染 PASS。 | 不能直接用摘要降低验证成本。 | TTL-only cache 作为正确性边界；summary 作为 PASS evidence。 |

## 12. Alternatives Considered

| Alternative | Why rejected |
|---|---|
| 直接照搬 Oh My team-mode / tmux grid | Phase 6 文档要求转译为 SDD contract；tmux focus/grid 只可作为 observability，不作为 canonical state。 |
| 将 CrewAI / AutoGen / LangGraph 作为 core runtime | Phase 6.0 明确只借鉴 state/handoff/checkpoint 概念，不作为 Phase 6 core runtime。 |
| 将 external agent pack 直接导入 prompt | 违反 Anti Big-Prompt、license/source attribution、secret/dangerous command scan、permission boundary。 |
| 用 `sdd init` 作为 branch/spec namespace 入口 | Phase 6.4 明确 init 是项目级接入，`/sdd:spec` 才是 workflow partition entry。 |
| 用 run index 作为权威状态 | Phase 6.5 明确 `.sdd/runs/<runId>/state.json` / runtime store 为权威，run index 是可重建派生视图。 |
| 让 log/context worker 输出 workflow verdict | Phase 6.10 和 `log-worker.ts` 均禁止 summary 携带 workflow decision authority。 |

## 13. Risk Control

| Risk | Impact | Control |
|---|---|---|
| 外部 prompt pack 污染 SDD authority | 未授权工具、越权执行、错误完成状态 | quarantine、license/source attribution、hidden Unicode/secret/dangerous command scan、metadata mapping；不直接 prompt import。 |
| Weak evidence 被误判 PASS | 验证结果不可信，Phase 8 graph 输入污染 | Phase 6.9 policy-backed coverage；AC mention-only / TODO / copied text / artifact self-claim 不得 PASS。 |
| Worker stale 继续占用任务 | 并行执行卡住或重复执行 | lease/heartbeat/stale/terminal/blocked 状态；doctor/status 推荐 heartbeat/inspect/reclaim。 |
| Multi-branch run 串扰 | 错分区 verify/sync-back | partition/gitBranch/taskId/document hash snapshot；latest eligible run resolution；wrong branch/stale/conflict gate。 |
| Cache 过期但被信任 | 错误 route 或 coverage | content-addressed key 包含 runtime/policy/document/options versions；cache `authoritative: false`。 |
| Context/log summary 被当成 evidence | 摘要替代证据导致假 PASS | `authoritative: false`、`usableForPass: false`；log summary validator 禁 verdict/status/routeDecision fields。 |
| CLI/JSON 本地化破坏机器消费者 | downstream parser 失效 | Phase 6.8 保持 runtime/CLI/JSON/contract 英文稳定，仅文档 prose 使用 `docs_language`。 |
| Runtime author Markdown | 人机责任边界混乱，hash/handoff 不可信 | instructions 明确 forbidden side effect；runtime close 只校验 refs/contracts/hashes 并写 SQLite。 |

## 14. Compatibility / Rollout / Rollback

### Compatibility

- Built-in profiles/capabilities/sources 保持 baseline；没有 `agent_runtime` 配置时，Phase 6.3 要求现有 router/team-mode/CLI 输出和测试保持兼容。
- `.sdd/project.yml` 新增 `agent_runtime` 是可选声明式扩展。
- `docs_language` 默认 `zh-CN`，runtime CLI/JSON output remains English。
- Local run index 是 derived view，可由 runtime state 重建。
- Route cache 是 derived fast path，miss/stale/incompatible 时重新计算。

### Rollout order

1. 稳定 Phase 6.0 contracts and built-in catalog。
2. 接入 router inspection / route output。
3. 接入 project-config `agent_runtime` merge/import validation。
4. 接入 resident worker runtime claim/heartbeat/status/inspect。
5. 接入 partition/run isolation and local run index。
6. 接入 output dedup / docs_language。
7. 接入 runtime trust / invocation ledger / policy-backed coverage / route cache。
8. 接入 context budget / evidence summary / log worker non-authority。

### Rollback

- Project-config import 可通过移除 `agent_runtime` section 回到 built-in registry；但具体自动 rollback command 未在现有文档/代码中确认。
- Route cache 可忽略或删除 derived `.sdd/cache/routes`；删除策略未在本次读取中确认。
- Local run index 可通过 rebuild 从 runtime state 重建。
- Runtime SQLite schema downgrade 未在现有文档/代码中确认；`runtime-store.ts` 只确认 forward initialization / limited migration and schema mismatch diagnostics。

## 15. Validation Plan

| Area / Acceptance | Validation Method | Command / Evidence |
|---|---|---|
| Phase 6.0 contracts exist | Type/API inspection and tests | `npm run typecheck`; focused tests around `router/agent-runtime.ts` / registries。 |
| Router selects profile/capability/team policy | Focused route regression | `sdd tasks route <task_id> --json` 或对应 CLI route tests。 |
| Project `agent_runtime` declarations fail closed | Config parsing/import tests | tests for duplicate id, missing source_ref, quarantine warning, alias/routing rule hit。 |
| Resident worker claim/heartbeat/status | Runtime API + CLI smoke | `sdd worker-runtime claim <task_id>`; `sdd worker-runtime heartbeat <runtime_id> --run <run_id>`; `sdd worker-runtime status --run <run_id>`。 |
| Run partition isolation | Run index / latest eligible run tests | `sdd run index rebuild`; `sdd run index inspect/query`; verify without `--run` resolves partition+task。 |
| Output dedup / compact JSON | CLI output tests | `--json` / `--compact-json` for status/doctor/tasks route/instructions/run index/sync-back/artifact validate。 |
| `docs_language` boundary | Project config round-trip and generated docs smoke | init/update/spec/plan/tasks templates retain contract keys/status/path/commands in English。 |
| Trust hardening | Weak evidence regression fixtures | TODO/mention-only/self-claim artifacts rejected before PASS; doctor flags trust gaps。 |
| Route cache correctness | Cache hit/miss/invalidation tests | route with `--cache`; mutate document hash/policy version and expect miss/stale。 |
| Context budget | Context package tests and CLI smoke | `sdd context build --task <task_id> --mode do --profile brief --json`; assert `authoritative=false` and budget trim。 |
| Log worker non-authority | Contract validation tests | `validateLogWorkerSummary(...)` rejects verdict/status/routeDecision fields。 |
| Release readiness | RC validation | `npm run typecheck`; `npm test`; `npm run build`; `npm pack --dry-run`; installed CLI workflow。 |

## 16. Task Breakdown Rationale

建议任务边界按 Phase 6.x 的 contract/risk 分层，而不是按文件堆叠：

1. Contract model / built-in catalog：保护 SDD profile、skill、source、permission、host adapter、team-mode 的稳定 schema。
2. Router semantics：保护 task metadata -> execution decision 的可解释性，必须单独验证 risk/lifecycle/dependency/profile/capability/team-mode 输出。
3. Project runtime registry/import：保护外部素材声明 fail closed，避免和 routing 混在一起导致权限绕过。
4. Resident worker runtime：保护 liveness 与 completion truth 分离，单独验证 lease/heartbeat/stale/terminal。
5. Partition/run isolation：保护 multi-branch/latest eligible run/affected file conflict。
6. Output/language：保护 CLI/JSON contract 稳定与 token 预算，不应影响 runtime truth。
7. Trust layer：保护 evidence PASS 判定、invocation ledger、policy-backed coverage、doctor trust。
8. Context/log worker：保护上下文预算与 non-authoritative summary 边界。
9. RC validation/package hygiene：保护发布形态和真实安装工作流。

## 17. Open Questions

- `sdd worker-runtime` CLI dispatcher 的具体文件与 text/json renderer 未在本次读取中逐项确认；core runtime API 与 Phase 6.1 文档已确认。
- External pack quarantine 的 hidden Unicode scan、secret scan、dangerous command scan 的完整实现路径未在本次读取中确认；文档要求已确认，`runtime-import.ts` 只确认声明式 metadata/quarantine status。
- Runtime trust 的 CER / PROV / attestation 完整类型和所有 policy classifier 实现未在本次读取中逐项确认；Phase 6.9 文档要求和 runtime store 部分表已确认。
- Team-mode host actual execution / tmux focus/grid / remote fleet 未在现有文档/代码中确认，且多个 Phase 6 文档将其列为非目标。
- Cache eviction / cleanup policy 未在现有文档/代码中确认。
- Runtime SQLite downgrade/rollback strategy 未在现有文档/代码中确认。
- Log worker 的实际后台调度机制未在现有文档/代码中确认；已确认的是 `LogWorkerSummary` contract validation boundary。

## 18. Risk-driven Plan Requirements

- `state-machine` risk: resident worker status state diagram 已在 §7.1 覆盖。
- `concurrency` risk: worker lease、SQLite WAL/busy_timeout、partition run isolation、active affected file view 已在 §10 覆盖。
- `database` risk: runtime store schema、migration/rollback limitations 已在 §8.4 和 §14 覆盖。
- `api_schema` risk: TypeScript contracts、project config schema、CLI surfaces 已在 §8 覆盖。
- `security` risk: external pack quarantine、tool permission、authorized defensive security-research、no destructive exploitation 已在 §12 / §13 覆盖。
- `ci_build` risk: typecheck/test/build/package dry-run/installed CLI workflow 已在 §15 覆盖。

## Phase Gate Checkpoint

- ready_for_tasks: `true`
- blockers:
  - 本项目级 plan 是证据汇总文档，已足够作为 Phase 6 架构/实现索引；但若要继续生成更低层实现任务，应先补读对应 CLI handler 和 test files，以消除 §17 中的未确认项。
- required_user_decisions: []
- recommended_next_commands:
  - `npm run typecheck`
  - `npm test`
  - `npm run build`
  - `npm pack --dry-run`

## 证据来源

实际读取并引用的文件路径：

- `D:\project\sdd-agent-platform\templates\plan-template.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.0-agent-skill-runtime-harness.md`
- `D:\project\sdd-agent-platform\specs\master\phase6.0-plan.md`
- `D:\project\sdd-agent-platform\specs\master\phase6.1-plan.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.1-resident-agent-worker-runtime.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.2-rc-stabilization.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.3-declarative-agent-skill-capability-runtime.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.4-spec-partition-entry.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.5-parallel-branch-run-isolation.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.6-documentation-information-architecture.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.7-token-budget-output-dedup-runtime.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.8-project-document-language-runtime.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.9-runtime-trust-fast-path-hardening.md`
- `D:\project\sdd-agent-platform\specs\master\phases\phase-6.10-context-budget-runtime-log-workers.md`
- `D:\project\sdd-agent-platform\packages\core\src\contracts.ts`
- `D:\project\sdd-agent-platform\packages\core\src\registries\agent-runtime-static.ts`
- `D:\project\sdd-agent-platform\packages\core\src\router\agent-runtime.ts`
- `D:\project\sdd-agent-platform\packages\core\src\router\runtime-registry.ts`
- `D:\project\sdd-agent-platform\packages\core\src\router\runtime-import.ts`
- `D:\project\sdd-agent-platform\packages\core\src\router\routing.ts`
- `D:\project\sdd-agent-platform\packages\core\src\router\route-cache.ts`
- `D:\project\sdd-agent-platform\packages\core\src\execution\resident-worker.ts`
- `D:\project\sdd-agent-platform\packages\core\src\execution\stage-team-runtime.ts`
- `D:\project\sdd-agent-platform\packages\core\src\run-state\run-index.ts`
- `D:\project\sdd-agent-platform\packages\core\src\config\project-config.ts`
- `D:\project\sdd-agent-platform\packages\core\src\context\build-package.ts`
- `D:\project\sdd-agent-platform\packages\core\src\context\log-worker.ts`
- `D:\project\sdd-agent-platform\packages\core\src\evidence-runtime\contracts.ts`
- `D:\project\sdd-agent-platform\packages\core\src\storage\runtime-store.ts`
- `D:\project\sdd-agent-platform\packages\cli\src\commands\context.ts`
- `D:\project\sdd-agent-platform\packages\core\src\instructions.ts`

补充说明：`packages/core/src/storage/runtime-store.ts` 因文件较大，首次工具输出被保存到 `C:\Users\inshn\.claude\projects\D--project-sdd-agent-platform\80e68f69-82dc-49d7-8e33-ecb2b87f235f\tool-results\mcp-hashline-edit-hashline_read-1780487130424.txt`；已按顺序读取该保存内容的第 1-1981 行，即完整文件内容。

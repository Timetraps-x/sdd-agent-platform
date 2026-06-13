# Agent-Team / Skill / SDD Runtime 工作流模型图

本文是对 SDD 平台 agent-team、skill、runtime 协作机制的模型化整理，不作为 Phase 8.29 的正式命名。目标是把“能够落地”的 spec 到 ship 阶段间模型，以及每个阶段内 runtime / agent / agent-team / skill 的职责边界画清楚。

## 0. 建模边界

Phase 9.11+ active SDD topology is:

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
```

能力目录中存在 `verify` 作为历史/命令映射概念，但阶段模型中统一落到 `goal-verify`。

核心权威边界：

```text
SDD runtime owns workflow state.
Stage chief agent proposes.
Member agents / subagents / skills produce bounded findings and evidence candidates.
User/project owner resolves load-bearing ambiguity.
Gates accept evidence and decide pass/fail.
```

关键不变量：

```text
Chief proposes; runtime adjudicates; user clarifies; gate accepts.
```

## 1. 阶段间工作流模型：从 spec 到 ship

### 1.1 目标

阶段间模型要解决：

- spec 到 ship 如何推进；
- 每个阶段谁拥有状态权威；
- 上一阶段如何决定下一阶段需要的 agent/team/skill；
- handoff 如何避免“LLM 自己宣布完成”；
- direct/simple 如何走轻量路径；
- high-risk/release-critical 如何升级到 agent-team。

### 1.2 阶段间总图

```plantuml
@startuml
' SDD inter-stage workflow model
skinparam shadowing false
skinparam handwritten false
skinparam activity {
  BackgroundColor #FFFFFF
  BorderColor #334155
  FontColor #0F172A
  DiamondBackgroundColor #FEF3C7
  DiamondBorderColor #D97706
}

title SDD 阶段间工作流模型：Runtime 控制状态，Agent-Team 产出 Proposal/Evidence

start

partition "User / Project Owner" {
  :提交需求 / 变更目标;
}

partition "SDD Runtime" {
  :建立 RuntimeScope(branch/task/run);
  :读取 project config、memory、specs、runtime-store;
  :评估 lifecycle risk profile;
}

if (direct/simple?) then (yes)
  partition "SDD Runtime" {
    :选择 lightweight profile;
    :跳过 chief LLM 与 member agents;
    :只保留必要 stage decision 与 evidence requirement;
  }
else (normal/high-risk)
  partition "SDD Runtime" {
    :选择 stage collaboration profile;
    :为当前阶段创建 StageWorkOrder;
    :选择 chief role + 可选 member agents / skills;
  }
endif

partition "spec" {
  :澄清目标、边界、歧义;
  :输出 SpecDecisionRefs / CapabilityReview / HandoffProposal;
}

partition "SDD Runtime" {
  :裁决 spec proposal;
  if (blocking ambiguity?) then (yes)
    :生成 ClarificationGate;
  else (no)
    :提交 spec StageRuntimeDecision;
    :生成 spec -> plan StageHandoffPacket;
  endif
}

partition "User / Project Owner" {
  if (clarification required?) then (yes)
    :回答澄清问题;
  else (no)
  endif
}

partition "plan" {
  :形成方案、架构边界、能力策略;
  :输出 PlanProposal / CapabilityStrategy / HandoffProposal;
}

partition "tasks" {
  :拆分可执行任务、依赖、风险标签;
  :输出 TaskTopology / AgentSkillTopology / WorkUnits;
}

partition "verifies" {
  :设计验证矩阵、验收证据、命令/浏览器/人工检查边界;
  :输出 VerificationPlan / RequiredEvidence;
}

partition "do" {
  :执行实现任务;
  :member/subagent/skill 产出 implementation artifacts 与 candidate evidence;
}

partition "test" {
  :运行验证命令、浏览器检查、artifact validation;
  :输出 command_output / browser_snapshot / execution_record;
}

partition "goal-verify" {
  :比对目标、spec decisions、accepted evidence;
  :输出 GoalVerificationDecision;
}

partition "truthAlignment" {
  :比对 declared truth refs 与 accepted reality refs;
  :输出 TruthAlignmentProjection / TruthReconciliationDecision;
}

partition "ship" {
  :读取 doctor/status/gates/open repairs;
  :输出 ReleaseReadiness / ShipDecision;
}

partition "SDD Runtime" {
  :维护 accepted evidence set;
  :维护 repair lifecycle;
  :维护 stage handoff projections;
  :维护 workflow gate truth;
}

if (ship ready?) then (yes)
  :允许 ship;
  stop
else (no)
  :生成 blocker / repair / next command;
  stop
endif
@enduml
```

### 1.3 阶段间落地规则

| 规则 | 含义 |
|---|---|
| Runtime owns stage state | stage 状态只能由 runtime decision 改变 |
| Chief owns semantic coordination | chief 可以组织阶段认知和 proposals，但不能 gate pass |
| Handoff is runtime-generated | 上一阶段 chief 只能建议 handoff，真正 handoff packet 由 runtime 生成 |
| Receiving stage reconciles | 下一阶段必须接受/拒绝/升级 handoff refs，不能盲信上一阶段文本 |
| Evidence ladder applies | LLM 文本最多先进入 advisory/candidate，不直接进入 accepted evidence |
| Direct/simple no-op | 简单路径保留统一 contract，但不启动重 agent-team |
| High-risk escalates | 高风险路径要求 required capability、independent validation、明确 gate evidence |

## 2. 通用阶段内控制模型

每个阶段都遵循同一个控制骨架，只是 profile、agent topology、required evidence、handoff 内容不同。

```plantuml
@startuml
skinparam shadowing false
title 通用阶段内控制模型：Stage Control Loop

participant "SDD Runtime" as Runtime
participant "Stage Chief Agent" as Chief
participant "Member Agents" as Members
participant "Subagents" as Subagents
participant "Skills / Adapters" as Skills
participant "Runtime Store" as Store
participant "User / Owner" as User

Runtime -> Store: load stage state\naccepted refs\nopen repairs\ncapability catalog
Runtime -> Runtime: choose profile\ndirect/simple/normal/high-risk

alt direct/simple
  Runtime -> Store: commit minimal StageRuntimeDecision
  Runtime -> Store: write lightweight handoff / next action
else normal/high-risk
  Runtime -> Chief: AgentWorkOrder(stage objective, scope, inputRefs, constraints)
  Chief -> Runtime: StageChiefProposal\nambiguities, risks, capabilities, team/skill needs

  loop bounded dispatch
    Runtime -> Members: bounded AgentWorkOrder if allowed
    Members -> Runtime: AgentFindingPacket
    Runtime -> Subagents: delegated WorkOrder if context/offload needed
    Subagents -> Runtime: artifactRef + candidate evidence
    Runtime -> Skills: invoke only if source/trust/permission allow
    Skills -> Runtime: execution/design/candidate evidence
  end

  Runtime -> Runtime: item-level adjudication\nadvisory / workflow-affecting / authority-affecting

  alt blocking ambiguity
    Runtime -> Store: ClarificationGate
    Runtime -> User: ask bounded question/options
    User -> Runtime: answer
    Runtime -> Store: SpecDecisionRecord or StageDecisionRecord
  else missing evidence / invalid proposal
    Runtime -> Store: RuntimeProposalRejection\nreasonCode + requiredNextAction + retryBudget
  else ready
    Runtime -> Store: accepted findings / evidence refs
    Runtime -> Store: StageRuntimeDecision
    Runtime -> Store: StageHandoffPacket
  end
end
@enduml
```

## 3. spec 阶段内模型

### 3.1 阶段职责

`spec` 负责把用户目标转成可执行、可验证、边界清楚的规格。它是 agent-team 最应该前置介入的阶段，因为这里的歧义会放大到后续所有阶段。

重点能力：

- `norm_discovery`
- `uncertainty_resolution`
- `solution-design`
- `frontend-engineering` / `ui-ux-product-design` when UI related
- `security-engineering` when trust boundary related
- `context_curation`

### 3.2 spec 阶段图

```plantuml
@startuml
skinparam shadowing false
title spec 阶段内工作流模型

participant "User" as User
participant "SDD Runtime" as Runtime
participant "Spec Chief Agent\n(solution / framing)" as Chief
participant "Norm Agent" as Norm
participant "Domain Member Agents\n(UI/Security/Backend/etc.)" as Members
participant "Imported Skills\n(read-only/design only)" as Skills
participant "Runtime Store" as Store

User -> Runtime: user request / change goal
Runtime -> Store: load project config, existing specs, memory refs, accepted decisions
Runtime -> Runtime: evaluate lifecycle risk\nselect direct/simple/normal/high-risk

alt direct/simple request
  Runtime -> Store: record lightweight spec decision\npossibly skip full spec if policy allows
  Runtime -> Store: handoff to tasks/do based on lifecycle profile
else needs spec collaboration
  Runtime -> Chief: AgentWorkOrder\nobjective: clarify goal/scope/success criteria
  Chief -> Norm: ask project convention / existing spec alignment
  Norm --> Chief: norm alignment finding

  opt domain-specific risk exists
    Chief -> Runtime: propose member agents / skill material packs
    Runtime -> Members: bounded domain review work orders
    Members --> Runtime: AgentFindingPacket\nrisks, ambiguities, success criteria gaps
    Runtime -> Skills: load/invoke allowed imported skill material\nno lifecycle authority
    Skills --> Runtime: design_context / candidate_evidence
  end

  Chief -> Runtime: StageChiefProposal\n- clarified goal\n- load-bearing ambiguities\n- capability obligations\n- next plan handoff proposal

  Runtime -> Runtime: adjudicate proposal items

  alt load-bearing ambiguity remains
    Runtime -> Store: ClarificationGate(status=needs_clarification)
    Runtime -> User: ask bounded clarification question/options
    User --> Runtime: answer
    Runtime -> Store: SpecDecisionRecord
    Runtime -> Chief: optional reconcile with answered refs
    Chief --> Runtime: updated proposal
  else no blocking ambiguity
    Runtime -> Store: accept advisory/candidate findings as allowed
    Runtime -> Store: StageRuntimeDecision(spec: ready_for_handoff)
    Runtime -> Store: StageHandoffPacket(spec -> plan)\naccepted decisions + must-not-assume constraints
  end
end
@enduml
```

### 3.3 spec 输出

- `SpecDecisionRecord`
- `ClarificationGate`
- `CapabilityReview`
- `StageRuntimeDecision(spec)`
- `StageHandoffPacket(spec -> plan)`

spec 阶段不能输出：

- gate pass；
- ship ready；
- accepted validation evidence；
- implementation completion。

## 4. plan 阶段内模型

### 4.1 阶段职责

`plan` 负责把 spec 决策转为方案、架构边界、技术路线、风险控制和 capability strategy。

重点能力：

- `norm_discovery`
- `performance_planning`
- `solution-design`
- `architecture-design`
- `backend-engineering`
- `frontend-engineering`
- `db-data-engineering`
- `security-engineering`
- `performance-engineering`
- `observability-engineering`
- `ui-ux-product-design`

### 4.2 plan 阶段图

```plantuml
@startuml
skinparam shadowing false
title plan 阶段内工作流模型

participant "SDD Runtime" as Runtime
participant "Plan Chief Agent\n(architecture/solution coordinator)" as Chief
participant "Architecture Agent" as Arch
participant "Professional Agents\nbackend/frontend/db/security/perf/obs/ui" as Pros
participant "Skills / Material Packs" as Skills
participant "Runtime Store" as Store
participant "User" as User

Runtime -> Store: load spec handoff\nSpecDecisionRefs\nopen questions\ncapability catalog
Runtime -> Runtime: reconcile spec -> plan handoff

alt handoff rejected or stale
  Runtime -> Store: HandoffReconciliation(requiresClarification/repair)
  Runtime -> User: ask only if load-bearing owner decision needed
else accepted
  Runtime -> Chief: AgentWorkOrder\nobjective: produce implementation strategy and capability strategy
  Chief -> Arch: request boundary/integration review
  Arch --> Runtime: architecture finding packet

  loop professional capability review when triggered
    Runtime -> Pros: bounded work order per required/optional domain
    Pros --> Runtime: domain finding packet\nrisks, obligations, validation needs
  end

  opt imported/internal skill relevant
    Chief -> Runtime: SkillInvocationProposal
    Runtime -> Skills: invoke/load only if source/trust/permission pass
    Skills --> Runtime: design_context / candidate evidence
  end

  Chief -> Runtime: StageChiefProposal\n- plan options\n- recommended route\n- capability strategy\n- risks\n- tasks handoff proposal

  Runtime -> Runtime: item-level adjudication

  alt plan changes spec assumptions
    Runtime -> Store: proposal rejected: conflicts_with_accepted_decision
    Runtime -> Store: requiredNextAction=ask_clarification or revise spec
  else evidence/decision sufficient
    Runtime -> Store: StageRuntimeDecision(plan: ready_for_handoff)
    Runtime -> Store: CapabilityStrategy refs
    Runtime -> Store: StageHandoffPacket(plan -> tasks)\narchitecture constraints + capability obligations
  end
end
@enduml
```

### 4.3 plan 输出

- `CapabilityStrategy`
- architecture / design decision refs
- plan risk notes
- validation implications
- `StageRuntimeDecision(plan)`
- `StageHandoffPacket(plan -> tasks)`

plan 阶段不能直接决定：

- task completed；
- validation passed；
- ship ready。

## 5. tasks 阶段内模型

### 5.1 阶段职责

`tasks` 负责把 plan 拆成可执行任务、依赖、风险标记、agent/skill 拓扑和 work unit 边界。

重点能力：

- `architecture-design`
- `backend-engineering`
- `frontend-engineering`
- `db-data-engineering`
- `security-engineering`
- `performance-engineering`
- `observability-engineering`
- `release-engineering`
- `ui-ux-product-design`
- `context_curation`

### 5.2 tasks 阶段图

```plantuml
@startuml
skinparam shadowing false
title tasks 阶段内工作流模型

participant "SDD Runtime" as Runtime
participant "Tasks Chief Agent\n(task topology owner)" as Chief
participant "Architecture/Domain Agents" as Domain
participant "Release Agent" as Release
participant "Runtime Store" as Store
participant "User" as User

Runtime -> Store: load plan handoff\narchitecture constraints\ncapability obligations
Runtime -> Runtime: reconcile plan -> tasks handoff
Runtime -> Chief: AgentWorkOrder\nobjective: decompose executable work and dependencies

Chief -> Domain: ask each required domain for task boundaries
Domain --> Runtime: task boundary findings\nfiles/components/risks/evidence needs

Chief -> Release: ask release/dependency/checkpoint review if needed
Release --> Runtime: release topology finding

Chief -> Runtime: StageChiefProposal\n- task list\n- dependency graph\n- per-task risk tags\n- do-stage agent/subagent suggestions\n- verifies-stage evidence needs

Runtime -> Runtime: adjudicate tasks proposal

alt task split violates accepted plan/spec
  Runtime -> Store: RuntimeProposalRejection\nreason=conflicts_with_accepted_decision\nnextAction=revise task topology
else missing owner decision
  Runtime -> Store: ClarificationGate / TaskDecisionQuestion
  Runtime -> User: ask dependency/scope decision
  User --> Runtime: answer
  Runtime -> Store: StageDecisionRecord
else accepted
  Runtime -> Store: WorkUnits\nmain-agent/subagent boundaries
  Runtime -> Store: TaskRiskProfiles
  Runtime -> Store: StageRuntimeDecision(tasks: ready_for_handoff)
  Runtime -> Store: StageHandoffPacket(tasks -> verifies)\ntasks + acceptance refs + evidence expectations
end
@enduml
```

### 5.3 tasks 输出

- task topology；
- work units；
- per-task risk tags；
- suggested agent/subagent topology；
- required capability obligations；
- `StageHandoffPacket(tasks -> verifies)`。

## 6. verifies 阶段内模型

### 6.1 阶段职责

`verifies` 负责把任务和验收目标转成验证矩阵、证据要求、命令/浏览器/人工验证边界。

重点能力：

- `verification_design`
- `testing-quality-engineering`
- `release-engineering`
- `context_curation`

### 6.2 verifies 阶段图

```plantuml
@startuml
skinparam shadowing false
title verifies 阶段内工作流模型

participant "SDD Runtime" as Runtime
participant "Verifies Chief Agent\n(verification design)" as Chief
participant "Testing/Quality Agent" as QA
participant "Release Agent" as Release
participant "Runtime Store" as Store
participant "User" as User

Runtime -> Store: load tasks handoff\ntask topology\nacceptance refs\nrisk tags
Runtime -> Runtime: reconcile tasks -> verifies handoff
Runtime -> Chief: AgentWorkOrder\nobjective: design evidence matrix and validation commands

Chief -> QA: request coverage/evidence design review
QA --> Runtime: verification matrix finding\nrequired commands/artifacts/browser checks

opt release or CI risk
  Chief -> Release: request CI/release validation boundary
  Release --> Runtime: CI/release evidence requirement
end

Chief -> Runtime: StageChiefProposal\n- required evidence by task\n- validation command plan\n- browser/manual evidence boundary\n- test-stage handoff proposal

Runtime -> Runtime: adjudicate verification proposal

alt command/evidence not executable or unsafe
  Runtime -> Store: RuntimeProposalRejection\nreason=missing_required_artifact or unsupported_evidence_type\nnextAction=revise verifies plan
else ambiguous acceptance criterion
  Runtime -> Store: ClarificationGate\nquestion=what counts as done?
  Runtime -> User: ask acceptance boundary
  User --> Runtime: answer
  Runtime -> Store: StageDecisionRecord
else accepted
  Runtime -> Store: RequiredEvidence records
  Runtime -> Store: ValidationCommandPlan refs
  Runtime -> Store: StageRuntimeDecision(verifies: ready_for_handoff)
  Runtime -> Store: StageHandoffPacket(verifies -> do)\nimplementation constraints + evidence obligations
end
@enduml
```

### 6.3 verifies 输出

- verification matrix；
- required evidence records；
- validation command plan；
- browser/manual evidence rules；
- `StageHandoffPacket(verifies -> do)`。

`verifies` 只设计验证，不代表验证已经通过。

## 7. do 阶段内模型

### 7.1 阶段职责

`do` 负责执行实现。这里 agent-team 的重点不是自由讨论，而是按 work unit、scope、constraints 执行，并产生实现 artifact 与 candidate evidence。

重点能力：

- `backend-engineering`
- `frontend-engineering`
- `db-data-engineering`
- `security-engineering`
- `performance-engineering`
- `observability-engineering`
- `ui-ux-product-design`
- `evidence_collection` when implementation produces evidence candidates

### 7.2 do 阶段图

```plantuml
@startuml
skinparam shadowing false
title do 阶段内工作流模型

participant "SDD Runtime" as Runtime
participant "Do Chief Agent\n(implementation coordinator)" as Chief
participant "Main Implementer" as Main
participant "Specialist Member Agents" as Members
participant "Subagents" as Subs
participant "Skills / Tool Adapters" as Skills
participant "Runtime Store" as Store

Runtime -> Store: load verifies handoff\nwork units\nrequired evidence\nopen repairs
Runtime -> Runtime: reconcile verifies -> do handoff
Runtime -> Chief: AgentWorkOrder\nobjective: coordinate implementation within task scopes

Chief -> Runtime: implementation topology proposal\nmain owner + optional specialists/subagents/skills
Runtime -> Runtime: enforce scope/budget/authority policy

Runtime -> Main: execute primary work unit
Main --> Runtime: patch/artifact refs + implementation notes

loop optional bounded specialists
  Runtime -> Members: domain-specific work order\nbackend/frontend/db/security/perf/obs/ui
  Members --> Runtime: implementation finding / patch suggestion / risk note
end

loop optional subagent offload
  Runtime -> Subs: delegated bounded job\nsearch/review/refactor/test-prep
  Subs --> Runtime: artifactRef + candidate evidence
end

opt skill needed
  Chief -> Runtime: SkillInvocationProposal
  Runtime -> Skills: invoke only if allowed\nsource/trust/permission checked
  Skills --> Runtime: execution_record / design_context / candidate evidence
end

Runtime -> Runtime: adjudicate implementation outputs

alt output changes scope or violates accepted decision
  Runtime -> Store: RuntimeProposalRejection\nreason=exceeds_scope/conflicts_with_accepted_decision
else implementation incomplete
  Runtime -> Store: open implementation_repair or continue next work unit
else implementation artifacts ready
  Runtime -> Store: AgentExecutionRecords / WorkUnit status
  Runtime -> Store: candidate evidence refs
  Runtime -> Store: StageRuntimeDecision(do: ready_for_test)
  Runtime -> Store: StageHandoffPacket(do -> test)\nchanged artifacts + validation obligations
end
@enduml
```

### 7.3 do 输出

- implementation artifacts；
- agent/subagent execution records；
- candidate evidence；
- work unit status；
- `StageHandoffPacket(do -> test)`。

`do` 不能输出：

- validation passed；
- accepted evidence set；
- ship ready。

## 8. test 阶段内模型

### 8.1 阶段职责

`test` 负责运行验证命令、浏览器检查、artifact validation，并把结果转成 runtime evidence。这里要严格区分：命令输出是 evidence，gate pass 是 runtime/gate 决策。

重点能力：

- `evidence_collection`
- `verification_design`
- `testing-quality-engineering`
- `backend-engineering` / `frontend-engineering` / other domain agents when failures need diagnosis
- `release-engineering` when CI/package/release validation involved

### 8.2 test 阶段图

```plantuml
@startuml
skinparam shadowing false
title test 阶段内工作流模型

participant "SDD Runtime" as Runtime
participant "Test Chief Agent\n(validation coordinator)" as Chief
participant "Validation Runner" as Runner
participant "Domain Diagnostic Agents" as Diag
participant "Browser / CLI / Artifact Tools" as Tools
participant "Runtime Store" as Store

Runtime -> Store: load do handoff\nrequired evidence\nchanged artifacts\nvalidation command plan
Runtime -> Runtime: reconcile do -> test handoff
Runtime -> Runtime: check validation cache key\ncommand/cwd/env/contracts/source closure

alt safe cache hit
  Runtime -> Store: reuse evidence ref\nnot gate shortcut
else cache miss or unsafe
  Runtime -> Chief: AgentWorkOrder\nobjective: coordinate validation execution
  Chief -> Runner: run validation commands / browser checks / artifact validate
  Runner -> Tools: execute command/browser/artifact checks
  Tools --> Runner: command_output / browser_snapshot / artifact_validation
  Runner --> Runtime: TestEvidenceRun / execution record
end

Runtime -> Runtime: classify evidence\npass/fail/blocked/stale/unsafe

alt validation failed
  Runtime -> Diag: bounded failure diagnosis work order
  Diag --> Runtime: diagnostic finding packet
  Runtime -> Store: open repair\nimplementation_repair / validation_command_repair / environment_repair
  Runtime -> Store: RuntimeProposalRejection or StageRuntimeDecision(test: blocked)
else evidence complete
  Runtime -> Store: accepted evidence candidate for gate review
  Runtime -> Store: StageRuntimeDecision(test: evidence_ready)
  Runtime -> Store: StageHandoffPacket(test -> goal-verify)\naccepted/candidate evidence refs + failure-free command refs
end
@enduml
```

### 8.3 test 输出

- `TestEvidenceRun`
- command output artifacts；
- browser snapshots；
- execution records；
- validation cache refs；
- repair records when failed；
- `StageHandoffPacket(test -> goal-verify)`。

## 9. goal-verify 阶段内模型

### 9.1 阶段职责

`goal-verify` 负责判断实现与验证证据是否满足原始目标、spec decisions 和 acceptance criteria。它是语义验收阶段，不是重新执行所有测试。

重点能力：

- `verification_design`
- `evidence_collection`
- `testing-quality-engineering`
- `context_curation`
- professional agents only when evidence conflicts with domain intent

### 9.2 goal-verify 阶段图

```plantuml
@startuml
skinparam shadowing false
title goal-verify 阶段内工作流模型

participant "SDD Runtime" as Runtime
participant "Goal Verify Chief Agent\n(acceptance reasoning)" as Chief
participant "Independent Reviewer / QA Agent" as QA
participant "Runtime Gate" as Gate
participant "Runtime Store" as Store
participant "User" as User

Runtime -> Store: load test handoff\nSpecDecisionRefs\naccepted/candidate evidence\nrequired evidence\nopen repairs
Runtime -> Runtime: reconcile test -> goal-verify handoff

Runtime -> Gate: check required non-deferred task evidence
Gate --> Runtime: gate packet / missing evidence / repair blockers

alt gate packet structurally incomplete
  Runtime -> Store: StageRuntimeDecision(goal-verify: blocked)
  Runtime -> Store: requiredNextAction=run missing validation or repair
else semantics need review
  Runtime -> Chief: AgentWorkOrder\nobjective: compare goal/spec/plan/tasks against evidence
  Chief -> QA: independent evidence sufficiency review
  QA --> Runtime: evidence sufficiency finding
  Chief --> Runtime: GoalVerificationProposal\nmet/not-met/ambiguous + reasons

  Runtime -> Runtime: adjudicate proposal against gate packet

  alt proposal says pass but gate evidence missing
    Runtime -> Store: reject proposal\nreason=would_change_workflow_truth
    Runtime -> Store: requiredNextAction=produce accepted evidence
  else acceptance ambiguity remains
    Runtime -> User: ask owner acceptance clarification
    User --> Runtime: answer
    Runtime -> Store: StageDecisionRecord
  else goal met
    Runtime -> Store: GoalVerificationDecision(pass)
    Runtime -> Store: StageRuntimeDecision(goal-verify: truth_input_ready)
    Runtime -> Store: TruthAlignmentProjection(sourceStage=goal-verify)
  else goal not met
    Runtime -> Store: open repair / blocked decision
  end
end
@enduml
```

### 9.3 goal-verify 输出

- goal verification decision；
- accepted evidence selection pointer updates if allowed by gate；
- semantic gaps；
- repair proposals；
- truthAlignment source projection / ship gate input。

## 10. truthAlignment / truthReconciliation 模型

### 10.1 职责

`truthAlignment` 不是独立 stage。它是 runtime projection：把 goal-verify 接受的现实证据与 spec/plan/tasks/verifies 声明真相做 refs/hash freshness 和 semantic-impact 对齐。发现 drift/update_required 时，Orchestrator 路由到 owner stage，由 agent/stage-manager 产出 reconciliation evidence。

重点能力：

- `truth_alignment_projection`
- `truth_reconciliation_decision`
- `accepted_evidence_selection`
- `invalidation_frontier`

### 10.2 truthAlignment / reconciliation 图

```plantuml
@startuml
skinparam shadowing false
title truthAlignment / truthReconciliation runtime model

participant "SDD Runtime" as Runtime
participant "Owner Stage Manager\n(spec/plan/tasks/verifies)" as Owner
participant "Runtime Store" as Store
participant "Ship Gate" as ShipGate
participant "Orchestrator" as Orchestrator

Runtime -> Store: load accepted goal verification\naccepted evidence selection\ndeclared truth refs
Runtime -> Runtime: compare refs/hash freshness\nclassify stale/missing/drift

alt aligned
  Runtime -> Store: TruthAlignmentProjection(aligned)
  Runtime -> ShipGate: ship may evaluate readiness
else update required or drift detected
  Runtime -> Store: TruthAlignmentProjection(update_required/drift_detected)
  Runtime -> Orchestrator: route owner stage reconciliation
  Orchestrator -> Owner: produce reconciliation evidence
  Owner --> Runtime: TruthReconciliationDecision\nsemanticImpact + preserved/superseded refs
  Runtime -> Store: register reconciliation projection\nupdate accepted evidence selection
else blocked
  Runtime -> Store: TruthAlignmentProjection(blocked)\nreason=missing accepted evidence or stale material refs
end
@enduml
```

### 10.3 输出

- truthAlignment projection；
- truthReconciliation decision；
- accepted evidence selection pointer updates；
- invalidation frontier / owner-stage routing；
- ship gate input。

## 11. ship 阶段内模型

### 11.1 阶段职责

`ship` 负责最终发布/交付前的 readiness 判断。它读取 runtime truth、doctor、status、accepted evidence、open repairs、capability health、release-critical risk，而不是相信最新 agent 文本。

重点能力：

- `release_summary`
- `sync_back_risk_review`
- `release-engineering`
- `security-engineering`
- `performance-engineering`
- `observability-engineering`
- `db-data-engineering` when migration/data risk exists
- `context_curation`

### 11.2 ship 阶段图

```plantuml
@startuml
skinparam shadowing false
title ship 阶段内工作流模型

participant "SDD Runtime" as Runtime
participant "Ship Chief Agent\n(release summary)" as Chief
participant "Release Agent" as Release
participant "Doctor" as Doctor
participant "Workflow Gate" as Gate
participant "Runtime Store" as Store
participant "User" as User

Runtime -> Store: load truthAlignment/reconciliation projections\naccepted evidence\nopen repairs\ncapability adoption\nworkflow gates
Runtime -> Doctor: run/read diagnostics\nlatest stage/handoff/capability/gate health
Doctor --> Runtime: doctor report PASS/WARN/FAIL
Runtime -> Gate: evaluate ship readiness gates
Gate --> Runtime: gate readiness packet

Runtime -> Chief: AgentWorkOrder\nobjective: summarize release readiness and residual risk
Chief -> Release: release risk review\nCI/package/deploy/rollback
Release --> Runtime: release risk finding
Chief --> Runtime: ShipReadinessProposal\nsummary + blockers + next commands

Runtime -> Runtime: adjudicate ship proposal

alt doctor FAIL or gate blocked or open release-critical repair
  Runtime -> Store: ShipDecision(blocked)
  Runtime -> Store: next action\ndoctor/test/repair command
else WARN requires owner decision
  Runtime -> User: ask ship risk acceptance / defer / repair
  User --> Runtime: decision
  alt accepted
    Runtime -> Store: ShipDecision(ready_with_accepted_risk)
  else defer
    Runtime -> Store: ShipDecision(blocked/deferred)
  end
else all required checks pass
  Runtime -> Store: ShipDecision(ready)
end

Runtime -> Store: StageRuntimeDecision(ship: ready/blocked)
@enduml
```

### 11.3 ship 输出

- release readiness summary；
- ship decision；
- blocked reasons；
- next commands；
- accepted risk refs when applicable。

ship 阶段不能被 chief proposal 直接置为 ready。必须经过 doctor/gate/open repair/capability health 检查。

## 12. 可落地数据对象映射

| 模型对象 | 落地含义 |
|---|---|
| `AgentWorkOrder` | runtime 发给 chief/member/subagent/skill 的受控任务 |
| `AgentFindingPacket` | agent/subagent/skill 的 compact 结果，不直接改 truth |
| `StageChiefProposal` | chief 对澄清、能力、团队、skill、handoff 的结构化建议 |
| `StageRuntimeDecision` | runtime committed decision，是 stage state 的事实来源 |
| `ClarificationGate` | load-bearing ambiguity 的阻塞/澄清记录 |
| `StageDecisionRecord` / `SpecDecisionRecord` | 用户/owner/约定回答后的可引用决策 |
| `RuntimeProposalRejection` | 拒绝 proposal 时的 reason + next action + retry budget |
| `StageHandoffPacket` | runtime 生成的阶段间 handoff，不是 agent 私信 |
| `HandoffReconciliation` | receiving stage 对上一阶段 handoff 的接受/拒绝/升级 |
| `AcceptedEvidenceSet` | gate 使用的证据集合，不等于最新 agent 输出 |
| `WorkflowGateDecision` | gate truth |
| `RepairRecord` | failure/repair lifecycle |

## 13. 每阶段 agent-team 深度差异

| 阶段 | Chief 重点 | Member/Skill 重点 | Runtime 裁决重点 |
|---|---|---|---|
| spec | 目标/边界/歧义 | norm、solution、UI/security 等专业早筛 | clarification 是否阻塞，spec decisions 是否可进入 handoff |
| plan | 方案/架构/能力策略 | architecture、backend/frontend/db/security/perf/obs | 是否违反 spec，capability required 是否成立 |
| tasks | 任务拓扑/依赖/work units | domain task boundary、release topology | task split 是否可执行，agent/subagent 建议是否越界 |
| verifies | 验证矩阵/证据设计 | QA、release validation boundary | required evidence 是否明确可执行 |
| do | 实现协调 | implementer、domain specialists、subagents、skills | scope、patch、candidate evidence、repair |
| test | 验证执行协调 | runner、diagnostic agents、tools | command evidence、cache safety、failure classification |
| goal-verify | 目标语义验收 | QA/independent reviewer | gate packet、accepted evidence、目标是否满足 |
| truthAlignment / reconciliation | 完成事实与声明真相对齐 | owner stage manager、QA/risk review | semantic impact、preserve/supersede/invalidate refs |
| ship | 发布就绪总结 | release/security/perf/obs/data | doctor/gate/open repairs/release-critical blockers |

## 14. 结论

这套模型的关键不是“每阶段都强制多 agent”，而是：

```text
所有阶段都有统一 control loop contract；
direct/simple 走 no-op/lightweight；
normal/high-risk 才启用 chief/member/subagent/skill；
agent-team 只生产 proposal/finding/evidence candidate；
runtime 负责 stage decision、handoff、gate、repair、accepted evidence。
```

最小可落地链路应该从 spec 阶段开始：

```text
spec chief proposal
  -> runtime item-level adjudication
  -> clarification gate / spec decision record
  -> stage runtime decision
  -> spec -> plan handoff packet
```

这条链路打通后，再把同一个骨架扩展到 plan、tasks、verifies、do、test、goal-verify、truthAlignment/reconciliation、ship。

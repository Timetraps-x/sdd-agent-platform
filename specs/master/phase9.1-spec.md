# Phase 9.1 Spec — Spec-to-Plan Stage Collaboration Runtime MVP

## Goal

Implement the first executable vertical slice of Phase 9: a spec-stage artifact closure and collaboration control loop where agent-team/stage-manager authored Markdown artifacts are registered by runtime, runtime persists SQLite truth, and accepted `specs/<branch>/spec.md` hands off to plan through runtime-owned decisions.

This phase proves the platform model:

```text
LifecycleRiskDecision
  -> active lifecycle stage graph
  -> RuntimeNextAction / StageWorkOrder(spec)
      carries truth refs, hard constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy
  -> spec-manager + LLM produce StageCollaborationContract(spec)
      selects stage-local agent roles, skills, materials, evidence strategy, checkpoints, and rework handling
  -> runtime registers and validates the StageCollaborationContract ref/hash/projection in SQLite
  -> validated contract drives spec agent-team execution
      agent-team/stage-manager write specs/<branch>/spec.md and runs/<branch>/spec/*.md artifacts with frontmatter contracts
  -> runtime registers artifact refs/frontmatter/hashes
  -> StageClosureRequest(spec) derived from registered manager/review/artifact projections
  -> RuntimeClosureDecision
  -> ClarificationGate / SpecDecisionRecord / RuntimeProposalRejection / ReworkExhaustedReport classification / RuntimeNextAction
  -> accepted specs/<branch>/spec.md refs/hashes when lifecycle graph activates downstream semantic consumption and closure policy allows it
  -> StageRuntimeDecision(spec), StageOutcome, and StageHandoffPacket(spec -> plan) stored as SQLite projections
```

The MVP is not a spec document generator, not a runtime Markdown artifact generator, and not merely a closure-request adjudicator. It must close the spec stage across three linked surfaces: accepted `specs/<branch>/spec.md` when applicable, agent-authored `runs/<branch>/spec/*.md` audit/context/review/manager evidence, and `runtime.sqlite` projections/mappings.

Phase 9.1 must include a minimal executable `spec-manager + agent-team` path. Deterministic host adapters or fixtures may stand in for real parallel agent execution, but validation must prove that runtime closure consumes stage-manager and agent-team authored artifacts rather than bypassing the team model or authoring Markdown/spec semantics itself.

## References

- `phase9-spec.md` — Phase 9 overall target effect.
- `agent-team-sdd-platform-playbook.md` — platform playbook and spec-first vertical slice rationale.
- `agent-team-skill-runtime-workflow-models.md` — inter-stage and spec-stage models.
- `agent-team-skill-runtime-research-summary.md` — authority/evidence/rejection/coordination research.

## In scope

- Add contracts for:
  - `StageCollaborationProfile` as collaboration intensity only, not a dispatch plan.
  - `StageWorkOrder(spec)` carrying runtime truth refs, hard constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy for `spec-manager`.
  - `StageCollaborationContract(spec)` authored by `spec-manager + LLM`, selecting stage-local agent roles, skills, material packs, evidence strategy, checkpoints, and rework handling.
  - `RegisteredStageCollaborationContract` / `stage_collaboration_contracts` SQLite projection containing ref/hash/status/selected agents/selected skills/materials/evidence plan/checkpoint plan/rework plan/permission projection/validation result, not the Markdown body or LLM rationale.
  - `SpecStageArtifact` frontmatter contracts for agent-authored `runs/<branch>/spec/*.md` evidence.
  - `SpecReviewArtifact` produced by `spec-reviewer` as review evidence in Markdown plus runtime-indexable frontmatter.
  - `SpecManagerArtifact` produced by `spec-manager` as coordination/rework/closure-request evidence in Markdown plus runtime-indexable frontmatter.
  - `StageClosureRequest(spec)` as the structured runtime view derived from registered contract, manager, review, spec, and evidence refs, not as a runtime-authored Markdown artifact.
  - `RuntimeClosureDecision` / `RuntimeAdjudicationResult` for policy-computable closure eligibility.
  - `ReworkExhaustedReport` and `StageOutcome` for automatic stage-internal rework exhaustion and owner classification.
  - `ClarificationGate`
  - `SpecDecisionRecord`
  - `RuntimeProposalRejection`
  - `RuntimeNextAction` for non-terminal closure or routing outcomes, including multiple legal candidates.
  - `RuntimeNextActionPriority` computed from reason-code precedence, upstream graph distance, action-kind precedence, and stable creation order.
  - `StageRuntimeDecision`
  - `StageHandoffPacket(spec -> plan)`
  - `SpecArtifactClosure` / closure refs linking accepted canonical spec refs/hashes, registered run evidence refs/hashes, registered collaboration contract refs, and SQLite projections.
- Derive spec collaboration profile from existing lifecycle risk decision and active lifecycle stage graph.
- Support no-op/lightweight behavior for direct/simple cases without forcing an accepted `spec.md`.
- Build the spec work order from existing project roles and capability substrates, but keep it as runtime constraints and capability surface: candidate profiles such as `spec-manager`, `scout`, `spec-drafter`, `spec-reviewer`, workflow/professional capabilities, and material packs such as `project-norms` and `uncertainty-map` are exposed for stage-manager choice rather than hard-dispatched by runtime.
- Model collaboration as a stage-manager/LLM-authored contract that may choose serial, parallel, or mixed fan-in execution; do not hard-code a serial manager-calls-member sequence or a fixed run-artifact file list.
- Keep `spec-reviewer` inside the agent-team as a reviewer, not as spec writer, final approver, runtime proxy, or default stage manager.
- Support blocking ambiguity -> clarification gate and registered evidence without accepting a downstream-consumable spec.
- Support answered clarification -> spec decision record and accepted spec when the active lifecycle graph allows plan consumption.
- Support valid reviewed spec + approved review artifact + manager closure artifact -> runtime stage decision, accepted `spec.md` refs/hashes, and spec -> plan handoff.
- Support invalid closure requests, missing review, stale evidence, unresolved ambiguity, or authority violation -> actionable rejection/non-terminal next action with reason code, retry/repair guidance, fallback, and evidence without accepting spec.
- Expose spec collaboration and closure health through status/doctor in compact form.

## Out of scope

- Full plan/tasks/verifies/do/test implementation of the same loop.
- Running arbitrary external skills.
- Giving managers, reviewers, agent-team members, closure requests, or skill outputs authority to pass gates, accept canonical artifacts, or mark ship readiness.
- Treating runtime as a semantic spec author or expert reviewer.
- Daemon/monitor as the default trigger; command-triggered reconcile is enough for the MVP.
- Code graph signals; those are Phase 10.

## Spec artifact closure semantics

`spec.md` is the root semantic artifact for downstream plan/tasks/verifies/do/test/goal-verify/ship when the active lifecycle graph declares a semantic consumer edge from spec. Historical Phase 9.10 also validated sync-back as part of the 9-stage baseline. `spec.md` is authored by `spec-drafter` at `specs/<branch>/spec.md`; runtime only validates the current file hash and accepts/rejects the ref.

Spec-stage evidence artifacts are authored by the team under `runs/<branch>/spec/*.md`:

| Artifact | Writer | Purpose | Runtime stores |
|---|---|---|---|
| `runs/<branch>/spec/scout.md` | `scout` subagent | context, constraints, must-not-assume, evidence | ref/hash/summary/index projection |
| `specs/<branch>/spec.md` | `spec-drafter` | canonical semantic spec | document ref/hash/contract hash |
| `runs/<branch>/spec/spec-review-vN.md` | `spec-reviewer` | pass/fail review basis | ref/hash/verdict/counts/target hash projection |
| `runs/<branch>/spec/spec-manager-vN.md` | `spec-manager` | coordination, rework, or closure request basis | ref/hash/recommendation/target/review projection |

Lifecycle-specific behavior:

| Lifecycle | Spec closure behavior | Downstream handoff |
|---|---|---|
| direct | record no-op/skipped runtime decision; do not force accepted `spec.md` unless the request explicitly updates an existing spec-bound workflow object | no spec -> plan handoff |
| compact | accept thin reviewed `spec.md` when downstream semantic artifacts are produced; preserve compact refresh path | handoff references thin spec and hashes |
| full | accept full reviewed `spec.md` as root truth | handoff references spec, hashes, runtime decision, and evidence refs |
| research unresolved | register clarification/research evidence; do not accept downstream-consumable spec | no handoff until answered/resolved |
| research answered | accept spec with resolved uncertainty, assumptions, must-not-assume, and research evidence refs | handoff references accepted spec and hashes |
| blocked | record blocked lifecycle/rejection projection; do not accept spec | no handoff |

`SpecArtifactClosure` must include:

- `runRef` / internal stage run linkage
- `canonicalSpecRef` and current `specHash` / `specContractHash` when accepted
- `runtimeProjectionRefs`
- registered `artifactRefs` from `runs/<branch>/spec/*.md`
- `specAcceptanceStatus`
- `activatedConsumerEdges`
- `noHandoffReason` when no handoff is allowed

A `spec -> plan` handoff is valid only after reviewed `spec.md` is accepted for the active graph and the handoff references the current spec document hash, contract hash, and registered review/manager evidence refs. Runtime must not generate `scout.md`, `review.md`, `manager.md`, `adjudication.md`, `handoff.md`, or any other Markdown artifact.

## Stage collaboration contract registration semantics

`StageCollaborationContract(spec)` is authored by `spec-manager + LLM` as a stage-local execution plan. Runtime must register and validate it before it can drive agent-team execution.

The contract must declare:

```text
basedOnWorkOrderId
selected agent roles and profiles
selected skills/material packs and purpose
evidence obligations mapped to producer roles
accepted artifact contracts planned for each obligation
checkpoints and stop conditions
stage-internal rework handling and max attempts
closure request bindings
```

Runtime registration stores only a thin SQLite projection: contract ref, content hash, contract version, validation status, validation errors, selected agent/skill/material projections, evidence/checkpoint/rework plans, permission/risk projections, timestamps, and the owning work order id. Runtime must not store the full Markdown body, LLM rationale, or treat the collaboration contract as gate truth.

Contract validation checks whether the plan exceeds `StageWorkOrder`: unavailable agent profile, disallowed skill, permission/risk ceiling breach, illegal writable surface, unsupported evidence contract, attempted SQLite/gate authority, or attempted next-stage automation. A rejected collaboration contract returns stage-manager-owned rework while attempts remain; repeated contract failure follows the rework exhaustion path.


## Expected behavior

### Direct/simple

```text
LifecycleRiskDecision profile=direct or low-risk compact
  -> runtime records lightweight spec no-op or skip reason
  -> no stage-manager LLM required
  -> no agent-team expansion
```

### Spec collaboration topology

```text
Runtime
  -> derives StageCollaborationProfile and RuntimeNextAction from LifecycleRiskDecision, active graph, stage state, and policy reason codes
  -> issues StageWorkOrder(spec) with constraints, evidence obligations, capability surface, advisory signals, context refs, and rework policy

spec-manager + LLM
  -> authors StageCollaborationContract(spec)
  -> chooses which agent-team participants, skills, and material packs to use inside the spec stage
  -> maps runtime evidence obligations to planned artifact contracts and producer roles
  -> defines checkpoints, stop conditions, and stage-internal rework handling

runtime
  -> registers and validates the collaboration contract in SQLite
  -> rejects contract overreach without designing the team itself

spec-manager
  -> coordinates stage-local execution using only a validated collaboration contract
  -> may ask scout/spec-drafter/spec-reviewer/capability agents to produce the chosen evidence artifacts
  -> writes runs/<branch>/spec/*.md manager evidence for coordination/rework/closure basis
  -> submits registered refs to runtime for closure reconciliation

agent-team
  -> writes canonical spec content and thick evidence artifacts with frontmatter contracts

runtime
  -> registers artifact refs/frontmatter/hashes into SQLite
  -> validates contracts, authority, refs, freshness, lifecycle legality, review status, and closure policy
  -> records RuntimeClosureDecision, StageRuntimeDecision, rejection, clarification gate, next action, projections, and handoff in SQLite
```

The MVP must connect existing project roles and capabilities instead of using an isolated fixture-only coordinator. `spec-reviewer` is an agent-team reviewer. `spec-manager` is the stage-local coordinator. Runtime owns closure validation and accepted-state recording, but must not author spec semantics, infer missing spec semantics, or treat raw manager/agent output as workflow truth.

### Phased implementation inside 9.1

Phase 9.1 may be implemented in two internal slices, but both remain part of the 9.1 acceptance boundary:

```text
9.1a deterministic team-contract slice
  -> runtime derives spec work order / next action
  -> spec-manager exists as stage-local coordinator contract
  -> agent-team participants are represented by deterministic adapters or fixtures
  -> scout/spec-reviewer/spec-manager outputs are authored as runs/<branch>/spec/*.md artifacts with frontmatter contracts
  -> spec-drafter writes specs/<branch>/spec.md
  -> runtime registers artifacts and closes or returns non-terminal next actions

9.1b topology and fan-in slice
  -> support required participant sets and optional parallel groups
  -> support missing-review / missing-evidence / conflict next actions
  -> support human clarification handoff through Orchestrator
  -> preserve direct/simple no-op without team expansion
```

The implementation must not collapse 9.1a into a runtime-only fixture. Even when agent execution is simulated, the persisted evidence must show distinct `spec-manager` coordination and agent-team outputs.

### RuntimeNextAction selection

Runtime may return multiple legal next-action candidates. Runtime computes legality, reason codes, scope, owner, and deterministic priority; it does not decide user-facing dispatch behavior beyond declaring legal candidates.

```text
Runtime
  -> computes candidates from active graph, stage state, freshness, handoffs, blockers, review status, and policy reason codes
  -> sorts by reason-code precedence, upstream graph distance, action-kind precedence, and stable creation order
  -> marks scope: global | stage | human | runtime
  -> marks owner: orchestrator | stage-manager | user | runtime

Orchestrator
  -> chooses global-scope dispatch/prompt/report behavior from legal candidates
  -> surfaces human-scope actions to the user/project owner

stage-manager
  -> chooses stage-scope rework/evidence/agent-team behavior from legal candidates
  -> cannot bypass higher-priority blockers

runtime
  -> validates any follow-up result before workflow truth changes
```

Managers may choose between legal candidates in their own scope, but they may not bypass a higher-priority blocker. Runtime priority is deterministic policy, not LLM or manager preference.
### Ambiguous spec

```text
Agent-team or spec-manager submits blocking ambiguity candidate in StageClosureRequest
  -> runtime maps the structured reason to `needs_clarification` / ClarificationGate
  -> no downstream-consumable spec is accepted
  -> RuntimeNextAction asks the user/project owner or requests manager rework when the ambiguity is not structured enough
```

### Answered clarification

```text
User/project owner answers
  -> runtime records SpecDecisionRecord
  -> spec stage can reconcile the reviewed candidate using answered refs
```

### Accepted spec closure

```text
Registered manager closure artifact references current specs/<branch>/spec.md hash and approved spec-review-vN.md hash
  -> runtime validates contract, authority, freshness, lifecycle graph, and closure policy
  -> runtime accepts the reviewed specs/<branch>/spec.md ref/hash when lifecycle graph activates semantic downstream consumption
  -> runtime records specHash/specContractHash and registered evidence refs
  -> runtime records StageRuntimeDecision(spec) projection
  -> runtime creates StageHandoffPacket(spec -> plan) projection that points to accepted spec.md, hashes, projection refs, and evidence refs
```

### Invalid closure request

```text
Closure request is missing candidate/review refs, has stale refs, unsupported evidence, unresolved conflicts, authority violations, or non-computable semantic claims
  -> runtime records RuntimeProposalRejection or RuntimeNextAction
  -> output includes reasonCode, requiredNextAction, retry/repair guidance, and evidence refs
```

### Rework exhaustion

```text
Runtime returns stage_internal_rework
  -> spec-manager retries inside the current spec stage while attempts remain
  -> repeated failure or maxAttempts reached produces ReworkExhaustedReport
  -> runtime classifies owner/reason into StageOutcome
  -> Orchestrator handles only the resulting cross-boundary action: ask user, redirect to upstream stage, request authorization/capability change, report blocked, trigger runtime repair, or allow manual re-entry into spec
```

Rework exhaustion must not make Orchestrator perform spec-stage repair, must not let runtime infer missing semantics, and must not auto-forward into plan.

## Acceptance criteria

- AC-1: Spec collaboration profile is derived from LifecycleRiskDecision and preserves direct/simple lightweight paths.
- AC-1a: Spec `StageWorkOrder` exposes runtime truth refs, hard constraints, evidence obligations, accepted artifact contracts, closure predicates, capability surfaces, advisory signals, context refs, and rework policy without prescribing fixed Markdown file names or hard-dispatching an agent team.
- AC-1b: Phase 9.1 separates `spec-manager`, `spec-reviewer`, agent-team participants, and runtime; `spec-reviewer` is a reviewer inside the agent-team, not the stage manager or runtime proxy.
- AC-1c: `spec-manager + LLM` authors `StageCollaborationContract(spec)`, selecting agent-team roles, skills, material packs, evidence strategy, checkpoints, and rework handling within `StageWorkOrder` constraints.
- AC-1d: Runtime registers and validates `StageCollaborationContract(spec)` into SQLite as ref/hash/status/projection metadata and rejects overreach without authoring the contract or treating it as gate truth.
- AC-2: Agent-team and manager output is modeled as agent-authored Markdown artifacts plus runtime-validated projections, not workflow truth by itself.
- AC-2a: Runtime does not generate or modify Markdown artifacts; all spec-stage evidence Markdown is authored under `runs/<branch>/spec/*.md`.
- AC-2b: Every spec-stage run artifact has a frontmatter contract; SQLite stores validated refs/hashes/gate metadata, not Markdown bodies.
- AC-3: Runtime can turn blocking ambiguity into ClarificationGate without accepting downstream-consumable spec.
- AC-4: Runtime can turn an answer into SpecDecisionRecord.
- AC-5: Runtime can accept a valid reviewed `specs/<branch>/spec.md` through registered review and manager closure artifacts into accepted `spec.md` refs/hashes, StageRuntimeDecision, and StageHandoffPacket(spec -> plan).
- AC-5a: Accepted handoff references accepted `spec.md`, `specHash`, `specContractHash`, closure/adjudication projection, registered collaboration contract ref/hash, and registered run evidence artifact refs.
- AC-6: Runtime rejects invalid, stale, missing-review, unresolved-conflict, non-computable, or authority-violating closure requests with actionable rejection/next-action metadata and evidence, without accepting spec.
- AC-6a: Runtime supports stage-internal rework only up to configured limits; exhausted rework records `ReworkExhaustedReport`, classifies a `StageOutcome`, and returns control to Orchestrator only for user decision, redirect, authorization/capability handling, blocked report, runtime repair, or manual re-entry.
- AC-7: Status/doctor expose spec collaboration and closure health without dumping raw agent output.
- AC-8: Tests cover no-op, collaboration contract registration/validation, clarification, answered decision, accepted reviewed spec/handoff, missing review, invalid rejection, authority-boundary cases, rework exhaustion, and prove Phase 9.1 no longer writes runtime-authored Markdown artifacts.
- AC-9: Temp project validation proves ready cases produce accepted `spec.md`, agent-authored `runs/<branch>/spec/*.md` artifacts, registered collaboration contract projection, SQLite projections, and stale-ready hash refs; non-ready cases produce runtime/evidence projections without fake accepted spec.
- AC-10: Runtime next actions for spec closure are computed from structured state, blockers, review status, freshness, handoffs, and policy reason-code mappings; runtime returns non-terminal actions instead of inferring missing spec semantics.
- AC-11: Phase 9.1 validation proves a minimal `spec-manager + agent-team` path exists, even when agent execution is represented by deterministic adapters/fixtures.
- AC-12: Runtime can return multiple next-action candidates with deterministic priority, owner, and scope; Orchestrator handles global/human scope and stage-manager handles stage scope without bypassing higher-priority blockers.

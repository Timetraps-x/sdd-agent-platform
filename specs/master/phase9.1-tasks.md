# Phase 9.1 Tasks — Spec-to-Plan Stage Collaboration Runtime MVP

## PHASE9.1-1 — Define spec-stage collaboration contracts

### Scope

Add contract types for the spec-stage manager/team/runtime vertical slice.

### Deliverables

- `StageCollaborationProfile`
- `StageWorkOrder(spec)`
- `StageCollaborationContract(spec)` authored by `spec-manager + LLM`
- `RegisteredStageCollaborationContract` / `stage_collaboration_contracts` SQLite projection
- `SpecStageArtifact` frontmatter contracts for `runs/<branch>/spec/*.md`
- `RegisteredStageArtifact` / `stage_artifacts` SQLite projection
- `SpecReviewArtifact` for `spec-reviewer` Markdown review evidence
- `SpecManagerArtifact` for `spec-manager` coordination/rework/closure evidence
- `StageClosureRequest(spec)` as a runtime view derived from registered contract/artifact refs/hashes/frontmatter
- `RuntimeClosureDecision` / `RuntimeAdjudicationResult`
- `ReworkExhaustedReport`
- `StageOutcome`
- `RuntimeNextAction`
- `RuntimeNextActionPriority`
- `ClarificationGate`
- `SpecDecisionRecord`
- `RuntimeProposalRejection`
- `StageRuntimeDecision`
- `StageHandoffPacket`
- `SpecArtifactClosure`

### Acceptance

- Contracts compile and are exported through appropriate core subpath boundaries.
- Authority boundary is explicit in type fields: runtime owns legality/closure truth; stage-manager and agent-team own authored inputs only.
- Manager, reviewer, agent-team, and skill outputs cannot represent gate pass, canonical artifact acceptance, workflow completion, or ship readiness as accepted truth.
- Runtime stores refs, hashes, frontmatter projections, verdict/count metadata, closure status, and handoff projections in SQLite; it does not store Markdown bodies.
- `RuntimeNextAction` supports multiple candidates with deterministic priority, owner, scope, reason code, and affected refs.
- `StageCollaborationContract` registration stores ref/hash/status/selected agents/skills/materials/evidence plan/checkpoint plan/rework plan/permission projection/validation result, not the full Markdown body or LLM rationale.

## PHASE9.1-2 — Derive spec work order from lifecycle risk and runtime truth

### Scope

Map existing lifecycle risk decisions and active stage graph/runtime truth to spec-stage WorkOrder constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and rework policy.

### Acceptance

- direct/simple cases produce no-op/lightweight profile and do not require stage-manager LLM or agent-team expansion.
- full/research/blocked cases produce appropriate `StageWorkOrder` constraints and evidence obligations.
- WorkOrder exposes candidate agent profiles/skills/material packs as capability surface and advisory signals, but does not dispatch agents, pick concrete skills, prescribe exact Markdown files, or change workflow truth.
- `spec-reviewer` is modeled as an agent-team reviewer, not as `spec-manager` or runtime proxy.

## PHASE9.1-3 — Implement deterministic collaboration-contract path

### Scope

Implement the 9.1a deterministic collaboration-contract slice before full parallel scheduling.

### Deliverables

- `StageCollaborationContract(spec)` authored by `spec-manager + LLM` or deterministic adapter, based on `StageWorkOrder(spec)`.
- Runtime validation for selected agent profiles, selected skills/material packs, permissions, writable surfaces, evidence contracts, checkpoint/rework plan, and `allowAutoNextStage=false`.
- Runtime registration output: `stage_collaboration_contracts` projection with ref/hash/status and selected team/skill/material/evidence/checkpoint/rework/permission metadata.
- Agent-authored `runs/<branch>/spec/*.md` evidence artifacts chosen by the validated collaboration contract; validation fixtures may include scout/review/manager artifacts but the protocol must not require fixed filenames.
- `specs/<branch>/spec.md` authored or revised by `spec-drafter` as the canonical spec working file when selected by the contract.
- Runtime registration output: `stage_artifacts` projections and a closure view derived from registered contract/artifact refs/hashes/frontmatter.

### Acceptance

- Validation can distinguish spec-manager output from agent-team participant outputs and collaboration-contract projection.
- Runtime closure consumes a validated collaboration contract, registered `runs/<branch>/spec/*.md` refs/frontmatter/hashes, and current `specs/<branch>/spec.md` hash; it does not consume runtime-authored Markdown.
- Fixture/deterministic adapters are allowed, but persisted evidence must show role-separated agent/team artifacts under `runs/<branch>/spec/`.
- `stageRunId` is internal SQLite linkage only and does not appear in artifact paths.
- Missing or stale required evidence obligation produces a non-terminal runtime next action instead of accepted closure.
## PHASE9.1-4 — Implement runtime closure and next-action priority

### Scope

Reconcile registered spec/review/manager artifacts and current canonical spec hash into policy-computable `RuntimeClosureDecision`, rejection, clarification, or next-action candidates.

### Acceptance

- Current `specs/<branch>/spec.md` with validated collaboration contract, fresh approved review, and matching manager closure refs can be accepted as spec refs/hashes when lifecycle allows.
- Missing review or manager closure artifact produces `RuntimeNextAction(collect_more_evidence | stage_internal_rework)`.
- Blocking ambiguity creates `ClarificationGate` / human-scope next action without accepting downstream spec.
- Stale target/review hashes produce refresh or stage-internal rework next action.
- Authority-violating collaboration contract, manager/agent frontmatter, or closure fields are rejected with reason code and evidence refs.
- Multiple next actions are sorted by reason-code precedence, upstream graph distance, action-kind precedence, and stable creation order.
- Orchestrator-owned global/human actions and stage-manager-owned stage actions are distinguishable.

## PHASE9.1-5 — Implement clarification gate and spec decision record

### Scope

Persist/load clarification gates and answered spec decisions.

### Acceptance

- A blocking ambiguity records a `ClarificationGate` and no downstream-consumable spec.
- An answer records a `SpecDecisionRecord`.
- Answered refs can be used by follow-up closure requests.
- Human-scope next actions are surfaced through Orchestrator, while checkpoint content can be prepared by spec-manager.

## PHASE9.1-5a — Handle stage-internal rework exhaustion

### Scope

Persist and classify exhausted stage-internal rework loops.

### Acceptance

- `stage_internal_rework` remains owned by `spec-manager` while attempts remain within WorkOrder policy.
- At the configured limit, `spec-manager` submits `ReworkExhaustedReport` and stops automatic execution.
- Runtime classifies the exhausted loop into `StageOutcome` categories such as human_required, redirect_required, policy_change_required, capability_unavailable, stage_blocked, or runtime_repair_required.
- Orchestrator receives only the classified outcome and handles user decision, backward routing, authorization/capability handling, blocked reporting, runtime repair, or manual re-entry; it does not perform spec-stage rework itself.
## PHASE9.1-6 — Accept reviewed spec and spec -> plan handoff

### Scope

Record runtime-owned `StageRuntimeDecision(spec)`, accept reviewed `spec.md` refs/hashes, and record `StageHandoffPacket(spec -> plan)` as a SQLite projection.

### Acceptance

- Accepted closure confirms reviewed `specs/<branch>/spec.md` refs/hashes instead of treating runtime as the spec author.
- Handoff references accepted `spec.md`, `specHash`, `specContractHash`, runtime closure decision refs, registered collaboration contract ref/hash, evidence refs, and activated consumer edges.
- Recommended plan-stage capability signals remain advisory until plan reconciliation.
- Handoff is a runtime SQLite projection, not a manager/reviewer/agent/team-authored Markdown artifact, and Orchestrator must not auto-run plan.

## PHASE9.1-7 — Expose spec collaboration health

### Scope

Surface compact status/doctor visibility for the spec collaboration loop.

### Acceptance

- Status/doctor can show no-op, needs clarification, missing review/evidence, rejected, ready-for-plan, or blocked states.
- Raw agent output is not dumped.
- Latest closure decision, next action, handoff, rejection, clarification, and role-separated evidence refs are visible.

## PHASE9.1-8 — Validation and regression

### Scope

Add focused tests and temp-sdd validation coverage.

### Acceptance

- Tests cover no-op, collaboration contract registration/validation, clarification, answered decision, accepted reviewed spec/handoff, missing review, stale refs, invalid rejection, next-action priority, rework exhaustion, and authority-boundary cases.
- Temp validation covers direct, compact, full, research clarification, research answered, blocked, missing review, stale/invalid closure, rejected collaboration contract, and exhausted rework cases.
- Ready cases produce accepted `spec.md`, role-separated `runs/<branch>/spec/*.md` artifacts, registered collaboration contract projection, SQLite projections, and fresh spec->plan handoff.
- Non-ready cases produce runtime projections, registered evidence refs, next-action records, or classified StageOutcome without fake accepted spec.
- Typecheck/build pass if implementation touches compiled sources.
- Existing lifecycle risk, stage handoff, doctor/status, and capability tests remain compatible.

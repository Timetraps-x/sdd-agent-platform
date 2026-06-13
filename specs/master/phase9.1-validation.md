# Phase 9.1 Validation — Spec-to-Plan Stage Collaboration Runtime MVP

## Validation goal

Prove that the spec-stage collaboration runtime is executable as a reusable vertical slice with `spec-manager + agent-team + runtime closure`, not merely a spec document generator or runtime-only fixture.

## Required validation scenarios

### 1. Direct/simple no-op

Given a low-risk direct lifecycle decision, spec collaboration should resolve to no-op/lightweight and must not require stage-manager LLM or agent-team expansion.

Expected:

- Stage collaboration profile is no-op/lightweight.
- Minimal stage decision or skip reason is recorded.
- No `specs/<branch>/spec.md` acceptance, `runs/<branch>/spec/*.md` registration, or `StageClosureRequest` reconciliation is required.
- No accepted downstream-consumable spec is faked.

### 2. Minimal spec-manager + agent-team path

Given a compact/full spec lifecycle, validation should show role-separated stage-manager and agent-team artifacts before runtime closure.

Expected:

- `StageWorkOrder(spec)` exists as runtime policy/input state and exposes constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and rework policy.
- `spec-manager + LLM` or deterministic adapter authors `StageCollaborationContract(spec)` from that work order.
- Runtime registers and validates the collaboration contract as a SQLite projection before agent-team execution.
- The validated contract selects stage-local agent roles, skills/materials, evidence strategy, checkpoints, and rework handling.
- Agent-team/stage-manager writes chosen `runs/<branch>/spec/*.md` evidence artifacts with frontmatter contracts; fixtures may include scout/review/manager artifacts but protocol must not require fixed filenames.
- `spec-drafter` writes or updates `specs/<branch>/spec.md` when selected by the contract.
- Runtime registers artifacts as refs/hashes/projections instead of generating Markdown itself.

### 3. Blocking ambiguity

Given agent-team or spec-manager output with load-bearing ambiguity, runtime should create a clarification gate.

Expected:

- `ClarificationGate(status=needs_clarification)` exists.
- Stage is blocked or paused with explicit human-scope or stage-scope next action.
- No handoff to plan is produced yet.
- No downstream-consumable spec is accepted.

### 4. Answered clarification

Given an answer to a clarification gate, runtime should record a spec decision.

Expected:

- `SpecDecisionRecord` exists.
- Decision can be referenced by later closure request.
- Clarification gate is no longer the active blocker for that ambiguity.

### 5. Accepted reviewed spec and handoff

Given a valid manager closure artifact that references current `specs/<branch>/spec.md` and an approved `spec-review-vN.md`, runtime should accept the reviewed spec refs/hashes and handoff.

Expected:

- `StageRuntimeDecision(spec)` exists as runtime projection/state.
- `specs/<branch>/spec.md` is reviewed and accepted as the canonical spec artifact.
- `StageCollaborationContract(spec)` is registered with ref/hash/status and selected team/skill/evidence/checkpoint/rework projection.
- `runs/<branch>/spec/*.md` evidence artifacts are registered with hashes.
- `StageHandoffPacket(spec -> plan)` exists as SQLite/projection state.
- Handoff includes accepted spec ref, `specHash`, `specContractHash`, closure decision refs, collaboration contract ref/hash, evidence refs, activated consumer edges, and must-not-assume constraints.
- Runtime does not write any Phase 9.1 Markdown artifact; all evidence Markdown comes from agent-team or stage-manager authors.

### 6. Missing review / missing evidence next action

Given a closure request that lacks required review or evidence, runtime should return non-terminal next-action candidates instead of accepting closure.

Expected:

- `RuntimeNextAction` includes reason code such as `missing_required_review` or `insufficient_evidence`.
- Candidate has deterministic priority, scope, owner, and affected refs.
- Stage-manager-owned next action is distinguishable from Orchestrator/human-owned next action.
- Runtime does not accept spec or handoff.

### 7. Invalid closure rejection

Given stale refs, unsupported evidence, unresolved conflicts, non-computable semantic claims, or authority-violating fields, runtime should reject actionably.

Expected:

- `RuntimeProposalRejection` or rejection `RuntimeClosureDecision` exists.
- Rejection includes reason code, explanation/message key, required next action candidates, retry/rework guidance, and fallback.
- Runtime does not write gate pass, accepted evidence, repair closure, canonical artifact acceptance, or ship readiness.

### 7a. Rework exhaustion

Given repeated stage-internal rework for the same closure/contract failure reaches the configured limit, runtime should classify ownership and stop automatic retry.

Expected:

- `ReworkExhaustedReport` records attempts, decision ids/reason codes, rejected refs, and manager assessment.
- Runtime records a `StageOutcome` classification such as human_required, redirect_required, policy_change_required, capability_unavailable, stage_blocked, or runtime_repair_required.
- Orchestrator receives only the classified cross-boundary outcome and does not perform spec-stage repair itself.
- No handoff to plan is produced and no accepted spec is faked.
### 8. RuntimeNextAction priority

Given multiple legal next-action candidates, runtime should sort them deterministically.

Expected:

- reason-code precedence is applied before manager/orchestrator preference.
- upstream graph distance selects the earliest stale/blocking ancestor.
- action-kind precedence orders equivalent fixes consistently.
- stable creation order breaks remaining ties.
- Orchestrator/stage-manager can choose behavior only within legal scope and cannot bypass higher-priority blockers.

### 9. Status/doctor compact health

Status and doctor should report collaboration health without raw agent transcript expansion.

Expected:

- Compact state is visible.
- Latest closure decision/handoff/rejection/clarification/next-action refs are visible.
- Role-separated evidence refs under `runs/<branch>/spec/*.md` are visible.
- Raw candidate or transcript text is not dumped.

## Suggested commands

Final commands depend on implementation files, but the minimum validation set should include:

```text
node --test --import tsx "packages/core/src/stage-collaboration.test.ts"
node --import tsx "temp-sdd/phase9.1-agent-team-usage-validation.ts"
node --import tsx "temp-sdd/phase9.1-lifecycle-validation.ts"
npm run build
```

If CLI status/doctor paths are touched, also run focused CLI regression and status/doctor smokes.

## Exit criteria

Phase 9.1 passes only when the runtime can demonstrate:

```text
LifecycleRiskDecision
  -> spec StageWorkOrder
  -> registered StageCollaborationContract(spec) authored by spec-manager + LLM/deterministic adapter
  -> selected agent-team/stage-manager authored runs/<branch>/spec/*.md artifacts
  -> spec-drafter-authored specs/<branch>/spec.md
  -> runtime collaboration-contract and artifact registration in SQLite projections
  -> runtime closure / clarification / rejection / rework exhaustion / next-action decision
  -> accepted spec.md refs/hashes only when valid
  -> runtime-owned spec -> plan handoff projection only when accepted spec is fresh
```

No acceptance may depend on an LLM text claim alone. Ready cases must prove the three truth surfaces are linked: `specs/<branch>/spec.md`, agent-authored `runs/<branch>/spec/*.md`, and `runtime.sqlite`, plus the registered `StageCollaborationContract` projection that selected the stage-local team/skill/evidence plan. Non-ready cases must prove runtime/evidence/next-action or classified StageOutcome projections exist without fake accepted spec, and Phase 9.1 must not create runtime-authored Markdown artifacts.

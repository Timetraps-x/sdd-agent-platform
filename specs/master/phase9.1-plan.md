# Phase 9.1 Plan — Spec-to-Plan Stage Collaboration Runtime MVP

## 1. Design approach

Implement Phase 9.1 as a narrow vertical slice that introduces reusable runtime contracts while only wiring the spec stage deeply enough to prove the model.

The implementation should reuse existing Phase 8 substrates where possible:

- `LifecycleRiskDecision` and required/skipped/blocked stages.
- Runtime store / projections.
- Agent capability catalog and professional capability domains.
- Stage run / workflow handoff concepts.
- Doctor/status visibility patterns.
- Repair/rejection conventions from Phase 8.27.

## 2. Contract layer

Add a dedicated contract module for stage collaboration runtime.

Candidate contracts:

```text
StageCollaborationProfile
StageWorkOrder(spec)
StageCollaborationContract(spec)
RegisteredStageCollaborationContract / stage_collaboration_contracts projection
SpecStageArtifact frontmatter contracts
RegisteredStageArtifact / stage_artifacts projection
SpecReviewArtifact
SpecManagerArtifact
StageClosureRequest(spec) derived from registered contract/artifact refs/hashes/frontmatter
RuntimeClosureDecision / RuntimeAdjudicationResult
ReworkExhaustedReport
StageOutcome
RuntimeNextAction
RuntimeNextActionPriority
ClarificationGate
SpecDecisionRecord
RuntimeProposalRejection
StageRuntimeDecision
StageHandoffPacket
HandoffReconciliationPreview
SpecArtifactClosure
```

Keep contracts generic where possible, but Phase 9.1 must prove the spec-stage path through `spec-manager` and agent-team outputs rather than a runtime-only fixture.

## 3. Runtime derivation

Add a work-order derivation function:

```text
LifecycleRiskDecision + active stage graph + runtime truth -> StageWorkOrder(spec)
```

Rules:

- direct -> no-op/lightweight; no collaboration contract required unless existing spec-bound truth is being updated
- compact low risk -> lightweight or team-lite with minimal evidence obligations
- full -> team-required for spec when spec is required
- research -> scout-first evidence obligations and unresolved-question predicates
- blocked -> blocked profile and no stage execution

Do not allow derivation to dispatch agents, select concrete skills, prescribe exact Markdown files, or decide workflow truth by itself. It only sets runtime-owned constraints, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and execution-control policy.

## 4. Spec-manager, LLM contract, and agent-team path

Phase 9.1 must include an executable stage-manager + agent-team path, implemented in two internal slices if needed.

### 9.1a deterministic collaboration-contract slice

For MVP, real host-agent invocation may be represented by deterministic adapters or fixtures, but the persisted evidence must still be separated by role and authored by the role, not by runtime:

```text
StageWorkOrder(spec)
  -> spec-manager + LLM/deterministic adapter authors StageCollaborationContract(spec)
  -> runtime registers and validates collaboration contract projection in SQLite
  -> validated contract chooses producer roles and accepted evidence contracts
  -> agent-team/stage-manager writes specs/<branch>/spec.md and runs/<branch>/spec/*.md artifacts
  -> runtime registers refs/frontmatter/hashes into SQLite
  -> runtime reconciles StageClosureRequest(spec) from registered contract/artifact projections
```

This keeps Phase 9.1 focused on runtime control semantics without collapsing the model into runtime-authored spec content, runtime-authored Markdown evidence, or runtime hard-dispatch of the stage-local team.

### 9.1b topology and fan-in slice

Add 1-n participant choices, optional parallel groups, missing-review/missing-evidence/conflict next actions, contract rejection, and human clarification handoff through Orchestrator. The topology is selected by the stage-manager/LLM-authored contract within runtime constraints.
## 5. Runtime closure and next-action decisions

Add policy-computable closure validation:

```text
current spec.md + validated StageCollaborationContract + approved review artifact + manager closure artifact -> accept spec refs/hashes when lifecycle allows
missing review or manager artifact -> RuntimeNextAction(collect_more_evidence | stage_internal_rework)
invalid collaboration contract -> RuntimeNextAction(stage_internal_rework) until attempts are exhausted
blocking ambiguity -> ClarificationGate / ask_user_clarification
stale target/review hash -> RuntimeNextAction(refresh_upstream_stage | stage_internal_rework)
capability suggestion -> accepted/rejected/advisory based on policy and evidence refs
workflow-authority attempt -> RuntimeProposalRejection
rework attempts exhausted -> ReworkExhaustedReport -> Runtime StageOutcome classification
```

Runtime rejection or non-terminal next action must include:

- reason code;
- explanation/message key;
- deterministic priority;
- scope and owner;
- required next action candidates;
- retry or rework guidance;
- affected refs/evidence refs.

Priority is computed by policy, not by LLM or manager preference: reason-code precedence, upstream graph distance, action-kind precedence, then stable creation order.

When `stage_internal_rework` reaches its configured limit, stage-manager must stop automatic retry and submit `ReworkExhaustedReport`. Runtime classifies the exhausted attempt as human_required, redirect_required, policy_change_required, capability_unavailable, stage_blocked, or runtime_repair_required, then returns `StageOutcome` to Orchestrator for cross-boundary control only.

## 6. Clarification and decision records

Add a minimal clarification lifecycle:

```text
ClarificationGate(needs_clarification)
  -> user/project-owner answer
  -> SpecDecisionRecord
  -> reviewed candidate can be reconciled
```

For Phase 9.1, answer ingestion can be represented by a core API and focused tests. CLI UX can be additive if small.

## 7. Handoff

Record a runtime-owned handoff projection only after accepted closure:

```text
StageHandoffPacket(spec -> plan)
```

It should include:

- accepted `spec.md` ref;
- `specHash` and `specContractHash`;
- runtime closure decision refs;
- registered collaboration contract ref/hash and validation status;
- registered evidence refs under `runs/<branch>/spec/*.md`;
- unresolved risks / must-not-assume constraints;
- activated consumer edges;
- recommended next-stage capability signals as advisory until plan-stage reconciliation.

The handoff is SQLite/projection state. Runtime must not write a `handoff.md` or any other Markdown representation of the handoff. Orchestrator may surface the next legal command, but it must not auto-run plan.

## 8. Status and doctor

Expose compact health:

```text
spec collaboration: no-op / needs_clarification / ready_for_plan / rejected / blocked
latest clarification gate
latest stage decision
latest handoff ref
closure rejection count
```

Do not print raw manager/agent transcript output.

## 9. Validation strategy

Use focused unit tests first:

- profile/work-order derivation tests;
- collaboration contract registration and validation tests;
- spec-manager work order / coordination artifact tests;
- agent-authored `runs/<branch>/spec/*.md` frontmatter contract registration tests;
- canonical `specs/<branch>/spec.md` document hash/freshness tests;
- runtime closure and next-action priority tests;
- rework exhaustion and StageOutcome owner-classification tests;
- clarification gate tests;
- spec decision record tests;
- handoff packet hash/freshness tests;
- doctor/status compact health tests.

Then run temp-sdd validation that proves the three truth surfaces are linked: accepted specs when ready, agent-authored run evidence artifacts per role, and SQLite projections. Run targeted CLI regression and typecheck/build if implementation touches CLI/public exports.

## 10. Non-goals

Do not build full multi-stage runtime in this phase. Do not call external skills for side effects. Do not implement code graph signals. Do not make manager, reviewer, or agent-team output a gate authority. Do not implement full parallel agent scheduling before the deterministic team-contract slice is validated.

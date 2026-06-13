# Phase 10.20 — Artifact Depth Runtime Hardening

## 1. Context

This phase follows the real EMP sales-analysis SDD run and the 0.3.0 artifact-depth research.

The entry projection/handoff parity for `spec`, `plan`, and `tasks` has been repaired first. The remaining issue is that accepted Markdown artifacts can still be too shallow for downstream work even when their section shape passes runtime close.

0.3.0 target artifacts:

```text
spec.md  = execution-bearing semantic artifact / AI-ready requirement contract
plan.md  = AI-ready Technical Design / Detailed Design
tasks.md = AI-ready Implementation Tickets / Execution Playbook
```

This phase converts the 0.3.0 depth chains from documentation guidance into runtime close-gate signals.

## 2. Problem Statement

Current implementation is partially aligned:

- docs, templates, and agents describe the desired artifact depth;
- `stage-collaboration.ts` already has basic close checks;
- `sdd spec|plan|tasks` and `sdd instructions spec|plan|tasks` now share stage-entry projection.

But runtime still relies heavily on section presence and keyword/regex-style signals. As a result, a document may be accepted while downstream stages still need to rediscover business rules, SQL/API design, task boundaries, validation closure, or failure routes.

## 3. Target Outcome

Runtime close should reject shallow artifacts with actionable reasons before the next stage consumes them.

Depth chains:

```text
spec:  user request -> reframed problem -> domain rule / scope boundary -> AC -> evidence target
plan:  code/data fact -> design implication -> technical decision -> risk control -> validation scenario
tasks: plan decision -> work-unit boundary -> dependency / rollback rationale -> completion evidence -> failure route
```

The goal is not to make runtime author Markdown. Runtime remains the validator of canonical artifacts; agents remain authors/reviewers.

## 4. Scope

### 4.1 In scope for P0

- Add a reusable artifact-depth evaluation module.
- Connect depth evaluation into spec/plan/tasks close gates.
- Return actionable rejection reasons instead of generic readiness failures.
- Add focused regression coverage for good and shallow artifacts.
- Preserve current public lifecycle: `spec -> plan -> tasks -> execute -> ship`.

### 4.2 Out of scope for P0

- Do not restore removed public stages or commands.
- Do not make reviewer side logs runtime primary truth.
- Do not implement full handoff-obligation expansion in this phase.
- Do not require heavy artifacts for trivial low-risk changes beyond current lifecycle risk profile.
- Do not hardcode EMP sales-analysis business rules.

## 5. P0 Runtime Depth Rules

### 5.1 Spec depth

Reject or block when `spec.md` is close-shaped but too shallow for plan:

- missing problem reframing;
- requirements are listed without domain rules or scope boundaries;
- acceptance criteria lack evidence targets;
- ambiguity/open questions are not routed;
- document would force plan to rediscover requirement semantics.

Reason codes:

```text
spec.too_thin.problem_reframing_missing
spec.too_thin.domain_rules_missing
spec.too_thin.acceptance_evidence_missing
spec.ambiguity.unrouted
spec.downstream_guesswork.plan_would_rediscover_requirements
```

### 5.2 Plan depth

Reject or block when `plan.md` lists facts but does not make executable design decisions:

- implementation facts without design implications;
- API shape undecided;
- SQL/data mapping lacks join keys, source fields, grouping, distinct, ownership, or pagination constraints where relevant;
- validation lists test types without scenarios;
- risk controls are not tied to validation hooks;
- task/execute would need to redesign core SQL/API/data behavior.

Reason codes:

```text
plan.too_thin.current_implementation_facts_not_reasoned
plan.too_thin.api_shape_not_decided
plan.too_thin.sql_mapping_missing_join_keys
plan.too_thin.validation_not_scenario_level
plan.dense_but_shallow.code_facts_not_connected_to_decisions
plan.downstream_guesswork.tasks_or_execute_would_redesign
```

### 5.3 Tasks depth

Reject or block when `tasks.md` cannot drive execute safely:

- implementation task lacks work-unit context;
- implementation task lacks validation handoff;
- validation task lacks expected result or validated implementation task refs;
- task lacks failure route;
- rollback unit and execution slice are confused;
- oversized execution slice lacks rationale;
- task pushes plan design uncertainty into execute.

Reason codes:

```text
tasks.too_thin.work_unit_context_missing
tasks.parser.missing_validation_handoff
tasks.parser.missing_validates_implementation_tasks
tasks.validation.expected_result_missing
tasks.failure_route.missing
tasks.boundary.execution_slice_too_large
tasks.boundary.rollback_unit_torn
tasks.plan_repair.design_guesswork_leaked_to_execute
```

## 6. Implementation Targets

Likely files:

```text
packages/core/src/sdd-docs/artifact-depth.ts
packages/core/src/stage-collaboration.ts
packages/core/src/stage-collaboration.test.ts
packages/core/test-fixtures/stage-artifacts/spec/*.md
packages/core/test-fixtures/stage-artifacts/plan/*.md
packages/core/test-fixtures/stage-artifacts/tasks/*.md
```

Optional follow-up files if needed:

```text
templates/spec-template.md
templates/plan-template.md
templates/tasks-template.md
agents/spec-reviewer.md
agents/plan-review-agent.md
agents/task-review-agent.md
```

## 7. Test Direction

Focused tests should prove:

- good spec/plan/tasks artifacts still pass;
- shallow spec without evidence targets fails;
- plan with only code facts fails;
- dense-but-shallow plan fails;
- plan missing SQL/API executable depth fails;
- tasks missing validation handoff fails;
- checklist tasks without completion evidence fail;
- oversized task without execution-slice rationale fails;
- tasks that leak design uncertainty to execute fail with plan repair reason.

## 8. Acceptance Criteria

This phase is complete when:

1. Artifact-depth checks are centralized or clearly reusable, not scattered as more ad-hoc section checks.
2. Spec close catches at least missing evidence target and unrouted ambiguity.
3. Plan close catches code-facts-only, dense-but-shallow, API undecided, SQL mapping too thin, and validation-type-only plans.
4. Tasks close catches missing validation handoff, missing validation expected result, missing failure route, checklist tasks, and unjustified oversized execution units.
5. Close output remains compact and actionable.
6. Existing valid artifacts and existing CLI projection tests continue to pass.
7. No removed public lifecycle command is restored.

## 9. Follow-up Phase Boundary

After the execute-context correction, do not continue this phase by expanding stage handoff obligations into larger runtime contracts.

The follow-up should instead split artifact-depth signals into lightweight runtime blockers and non-blocking quality diagnostics:

```text
phase10.22-stage-artifact-quality-without-runtime-overcontracting.md
```

Runtime may still block unsafe continuation, such as stale accepted refs, missing canonical artifacts, broken lifecycle routes, unresolved downstream guesswork, or missing minimal handoff anchors. It should not make spec, plan, or tasks content quality depend on dense schemas, large obligation matrices, or keyword-heavy compliance. Improve generation, templates, examples, and reviewers first.

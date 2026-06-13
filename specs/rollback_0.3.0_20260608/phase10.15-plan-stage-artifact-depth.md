# Phase 10.15 — Plan Stage Artifact Depth

## 1. Context

This phase upgrades the SDD plan stage so `plan.md` regains 0.3.0-level design depth without becoming a contract form or a dense but shallow engineering log. The source research is `specs/rollback_0.3.0_20260608/stage-artifact-depth-research.md`.

The core principle is:

```text
plan.md reduces design guesswork before tasks.md and execute start.
```

Runtime contract remains a guardrail for close and handoff. The accepted `plan.md` should behave like an AI-ready Technical Design / Detailed Design document.

## 2. Problem Statement

Recent validation showed that a plan can be section-complete and still lack content depth. The shallow form has enough labels and tables but leaves execute guessing:

- which concrete code surfaces matter;
- which conventions are reusable and which are not;
- how request/response fields map to source tables and fields;
- which SQL joins, state rules, failures, rollback paths, and validation scenarios are load-bearing;
- why a design decision follows from observed facts.

The risk is not only thin contract output. A second failure mode is high-density流水账: listing files, fields, APIs, and tests without explaining implication, decision, risk, and validation.

## 3. Target Role

`plan.md` maps to traditional technical design, detailed design, impact analysis, API/data design, state/failure modeling, risk review, and validation strategy.

The target artifact role is:

```text
plan.md = AI-ready Technical Design / Detailed Design
```

It must be deep enough for tasks-manager to derive high-quality work units and for execute to avoid redoing design discovery.

## 4. Stage Principles

### 4.0 Shared Non-negotiables

This phase inherits the shared artifact-depth mechanisms from `stage-artifact-depth-research.md`: Downstream Guesswork Check, Forward Confirmation Ledger, Uncertainty Routing, Reasoned Artifact Depth, and reviewer downstream usability review.

Non-negotiables:

1. Close quality evidence is a summary, not proof. The proof must exist in the artifact substance and reasoning chains.
2. Implementation must start from stage doctrine, agent behavior, and templates before close gate wiring.
3. Runtime contract remains a guardrail; it must not shape `plan.md` into a thin contract document or a dense checklist.

### 4.1 Design Facts Must Be Reasoned

Plan depth comes from reasoning chains:

```text
code/data fact -> design implication -> technical decision -> risk control -> validation scenario
```

A list of code facts is not enough. Each important fact must affect a design decision, risk control, task constraint, or validation scenario.

### 4.2 Confirm Design Before Task Split

Plan stage should confirm code ownership, API/field/SQL mapping, state/failure/rollback behavior, and validation strategy before tasks stage. Unknowns must be routed, not hidden.

### 4.3 No Task Leakage

Plan may define task-stage constraints, rollback units, risk seams, and validation coverage. It must not create task IDs, execution waves, `sdd-task` blocks, or implementation checklists.

### 4.4 Avoid Dense 流水账

The plan is shallow if it lists files, fields, or endpoints without explaining:

- why they are the right surfaces;
- what can be reused;
- what must not be reused;
- which rule or risk changes the design;
- how the design will be validated.

## 5. Artifact Substance Requirements

### 5.1 Current Implementation Map

Required content:

- concrete files, classes, methods, mappers, entities, pages, config, tests;
- existing behavior and conventions;
- reuse / change / do-not-reuse decisions;
- evidence basis or scout gap;
- impact on downstream task split.

Example reasoning pattern:

```text
Observed: Existing renew report uses UpmsRenewReportController and UpmsPlaceRenewOrderMapper.xml.
Implication: response/error/JSP conventions are reusable.
Decision: reuse report controller style, but do not reuse check_time-centric aggregation SQL.
Validation: SQL scenarios must prove asset-pool date semantics.
```

### 5.2 API / DTO / Field / SQL Mapping

Required content:

- endpoint or method surface;
- request/query fields;
- response DTO/VO fields;
- source tables/entities/fields;
- join keys;
- mapper ownership;
- pagination, permission, error behavior;
- fields that must not be misused.

The section must answer: if execute implements this API, what must it not invent?

### 5.3 State / Data / Failure / Rollback Model

Required content:

- state source and state derivation;
- state transitions or read-model derivations;
- failure modes;
- partial success meaning;
- idempotency, retry, concurrency, transaction concerns where relevant;
- rollback unit and recovery behavior;
- stale/dirty data handling;
- performance limits.

Read-only features still need data and failure depth. Analytics, UI, and reporting features often fail through wrong semantics, stale data, bad joins, and weak validation.

### 5.4 Risk Controls

Risks should not be a list of concerns. Each risk must connect to a design constraint or validation path.

Required pattern:

```text
risk -> impact -> design control -> validation hook -> task-stage constraint
```

### 5.5 Scenario Validation Matrix

Validation must be scenario-level, not validation-type-level.

Required content:

- scenario;
- input data shape or user action;
- expected API/UI/SQL result;
- evidence command/check/manual step;
- what this proves;
- what it does not prove.

### 5.6 Task-stage Constraints

Plan should guide task decomposition without creating tasks:

- atomic design boundaries;
- rollback units;
- dependency rationale;
- risky seams;
- validation coverage requirements;
- open questions that block tasks.

## 6. Agent Model

### 6.1 plan-manager

Responsibilities:

- consume accepted spec ref/hash;
- build plan skeleton from requirement review sufficiency;
- select scout domains;
- transform evidence into design facts;
- synthesize final `plan.md`;
- keep task IDs and execution waves out of plan.

### 6.2 plan-scout

Scout output should be structured as evidence-to-plan obligations, not generic notes.

Required evidence groups:

1. surface inventory;
2. convention inventory;
3. data model inventory;
4. risk seam inventory.

Each item should state:

- evidence reference;
- design implication;
- target plan section;
- unresolved gap if any.

### 6.3 plan-review-agent

Reviewer should assess technical design sufficiency and anti-流水账 quality.

Review questions:

- do code/data facts feed decisions?
- are API/field/SQL mappings actionable?
- are state/failure/rollback rules explicit?
- do risks alter design or validation?
- can tasks be derived without redesign?
- would execute still need to scout core design facts?
- is the plan free of task leakage?

Possible outcomes:

- `PASS`;
- `PASS_WITH_MINOR_GAPS`;
- `TOO_THIN_FOR_TASKS`;
- `DENSE_BUT_SHALLOW`;
- `NEEDS_SCOUT_EVIDENCE`;
- `NEEDS_SPEC_CLARIFICATION`.

## 7. Runtime / Close Gate Direction

Plan close should continue to validate canonical `specs/<branch>/plan.md` only. Side logs or reviewer output should not become runtime primary truth.

Add plan artifact depth evaluation that checks:

- concrete implementation surfaces are named or scout gaps are explicitly routed;
- current implementation facts include reuse/change/do-not-reuse decisions;
- API/DTO/field/SQL mapping exists where relevant;
- state/data/failure/rollback model exists where relevant;
- risk controls connect to validation or task-stage constraints;
- validation matrix is scenario-level;
- downstream design guesswork is empty or explicitly routed;
- plan does not leak task IDs, waves, or `sdd-task` blocks.

Suggested close quality evidence:

```md
- technical_design_sufficient: `true | false`
- code_surfaces_grounded: `true | false`
- field_api_sql_mapping_complete: `true | false`
- state_failure_rollback_model_complete: `true | false`
- scenario_validation_matrix_complete: `true | false`
- risk_controls_tied_to_validation: `true | false`
- downstream_design_guesswork_remaining: []
- task_list_leakage_checked: `true | false`
- ready_for_tasks: `true | false`
```

## 8. Implementation Scope

### 8.1 Files to Update

Likely targets:

- `docs/stage/plan.md`
- `templates/plan-template.md`
- `agents/plan-manager.md`
- `agents/plan-scout.md`
- `agents/plan-review-agent.md`
- `workflows/plan.yml`
- `commands/sdd-plan.md`
- `.claude/commands/sdd/plan.md`
- `packages/core/src/instructions.ts`
- `packages/core/src/stage-collaboration.ts`
- new depth module, likely `packages/core/src/sdd-docs/artifact-depth.ts`

### 8.2 Non-goals

This phase should not:

- generate task IDs or execution waves in plan;
- turn plan into code-diff instructions;
- make reviewer side evidence authoritative;
- require full heavy technical design for every trivial change;
- optimize for word count or table count instead of reasoning depth.

## 9. Tests and Validation

### 9.1 Golden Samples

Add fixtures:

```text
packages/core/test-fixtures/stage-artifacts/plan/good.md
packages/core/test-fixtures/stage-artifacts/plan/thin.md
packages/core/test-fixtures/stage-artifacts/plan/borderline.md
packages/core/test-fixtures/stage-artifacts/plan/dense-but-shallow.md
```

Expected behavior:

| Fixture | Expected |
|---|---|
| good | pass depth lint and close |
| thin | reject as `too-thin-for-tasks` |
| borderline | reject or warn with actionable reasons |
| dense-but-shallow | reject as `dense-but-shallow` |

### 9.2 Test Cases

Required cases:

- plan with sections but no concrete code facts is rejected;
- plan with files but no reuse/change decision is rejected or warned;
- plan with API names but no field/source mapping is rejected;
- plan with state rules but no failure/rollback is rejected;
- plan with risk list but no validation hook is rejected;
- plan with validation types but no scenarios is rejected;
- plan with task IDs or `sdd-task` blocks is rejected;
- 0.3.0-style high-depth plan passes.

Relevant tests:

- `packages/core/src/sdd-docs/artifact-depth.test.ts`
- `packages/core/src/stage-collaboration.test.ts`
- `packages/core/src/instructions.test.ts`
- `packages/cli/src/commands/cli-regression.test.ts`

## 10. Acceptance Criteria

This phase is complete when:

- plan stage docs define `plan.md` as AI-ready technical design;
- plan template requires reasoning depth, not only sections;
- plan-scout returns evidence-to-plan obligations;
- plan-review-agent detects thin and dense-but-shallow plans;
- plan close rejects structurally valid but design-thin plans;
- golden tests cover good/thin/borderline/dense-but-shallow plans;
- real stage flow shows tasks can derive work units without redesign and execute no longer needs to scout core design facts.

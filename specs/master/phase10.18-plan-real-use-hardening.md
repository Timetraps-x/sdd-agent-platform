# Phase 10.18 — Plan Stage Real-use Hardening

## 1. Context

This phase is split out from the broader spec/plan/tasks real-use review. It focuses only on the `plan` stage after observing a real EMP sales-analysis run on branch `feat_statistics_20260613`.

The source evidence:

- Real plan-stage log: `E:\inshn_emp\inshn_emp\2026-06-13-175752-command-messagesddspeccommand-message.txt`.
- Accepted real plan artifact: `E:\inshn_emp\inshn_emp\specs\feat_statistics_20260613\plan.md`.
- 0.3.0 depth research: `specs/rollback_0.3.0_20260608/stage-artifact-depth-research.md`.
- Existing phase doc: `specs/rollback_0.3.0_20260608/phase10.15-plan-stage-artifact-depth.md`.

Existing docs, templates, and agents already describe the right target: `plan.md` is an AI-ready Technical Design / Detailed Design artifact. The real run shows the platform has not fully made that target executable at runtime.

Core principle:

```text
plan stage is complete only when accepted spec -> plan handoff, bounded scout evidence, design-depth close, and tasks-ready output are all runtime-driven instead of agent-recovered.
```

## 2. Problem Statement

### 2.1 Real-use failures

The EMP plan run showed these failures:

1. `/sdd:plan` first read default instructions that projected to `master` repair.
2. Even after `sdd plan --branch feat_statistics_20260613`, instructions still asked to repair spec projection.
3. The current legal action bounced back to spec, requiring another `spec close` before plan could proceed.
4. After plan entry, instructions still lacked a visible `planStageWorkOrderHandoff`.
5. The agent proceeded by manually trusting the accepted spec hash, not by consuming a stable handoff payload.
6. Scout used a large broad search budget before plan synthesis, indicating the work order did not scope evidence collection tightly enough.
7. Runtime accepted `plan.md`, but the artifact still left high-risk implementation details approximate, especially SQL join keys, exact API response shape, and ambiguous source fields.

### 2.2 Implementation gap

The current codebase has partial implementation:

- `docs/stage/plan.md`, `templates/plan-template.md`, `agents/plan-manager.md`, `agents/plan-scout.md`, and `agents/plan-review-agent.md` contain the 0.3.0 doctrine.
- `packages/core/src/stage-collaboration.ts` has `validatePlanDepthSignals()` and plan close quality checks.
- `workflows/plan.yml` and generated Claude command assets mention `PlanStageWorkOrderHandoff`.

But real behavior shows the runtime/CLI entry path is not fully aligned:

- stage instructions can still fall back to `master`;
- plan command and plan instructions do not reliably expose the same handoff;
- CLI regression tests do not fully assert `planStageWorkOrderHandoff` parity;
- depth checking is mostly regex/keyword based;
- there are no golden plan fixtures for good/thin/borderline/dense-but-shallow cases;
- reviewer output is described but not enforced as a stage-quality signal.

## 3. Target Outcome

A user can run:

```text
/sdd:plan
```

from current branch `feat_statistics_20260613` after accepted spec close, and the platform consistently resolves:

```text
branch = feat_statistics_20260613
upstreamAcceptedSpecRef = specs/feat_statistics_20260613/spec.md
upstreamAcceptedSpecHash = <accepted hash>
targetPlanRef = specs/feat_statistics_20260613/plan.md
handoffTo = plan-manager
closureCommand = sdd plan close --branch feat_statistics_20260613
```

Expected behavior:

1. `sdd plan --branch x` and `sdd instructions plan --branch x` expose the same runtime projection.
2. Missing or stale accepted spec handoff produces one clear repair reason, not a master fallback.
3. `plan-manager` receives bounded scout obligations instead of broad open-ended exploration.
4. `plan-review-agent` or equivalent downstream-usability review is required for high-risk plan close.
5. Runtime close rejects both thin plans and dense-but-shallow plans with actionable reason codes.
6. Accepted `plan.md` is deep enough for tasks to slice work without redoing core design discovery.

## 4. Scope

### 4.1 In scope

#### A. Plan entry and projection parity

- Remove silent `master` / `main` fallback from plan instructions.
- Ensure `sdd plan --branch x` and `sdd instructions plan --branch x` share one runtime projection builder.
- Include `planStageWorkOrderHandoff` in full and compact outputs when plan entry is legal.
- Include explicit repair reasons when handoff is missing, stale, or upstream spec is not accepted.

#### B. Accepted spec -> plan handoff

Plan entry must expose:

- accepted spec ref;
- accepted spec hash;
- target plan ref;
- plan work order ref;
- required input refs;
- required output kinds;
- scout obligations;
- close command;
- runtime authority status.

#### C. Bounded plan scouting

`PlanStageWorkOrderHandoff` should guide `plan-scout` with scoped evidence groups:

- surface inventory;
- convention inventory;
- data model inventory;
- risk seam inventory;
- validation hook inventory;
- unresolved gaps.

Scout should not re-read the whole repository when the stage work order can narrow target domains.

#### D. Plan artifact depth gate

Enhance plan depth checks to catch:

- code facts without design implications;
- design decisions without evidence;
- API surfaces without request/response/error/pagination shape;
- SQL strategy without join keys, source fields, mapper ownership, grouping, or distinct rules;
- state/data rules without failure and rollback behavior;
- risk lists without design controls and validation hooks;
- validation sections that list test types but not scenarios;
- open design guesses passed to tasks or execute.

#### E. Plan reviewer closure

For medium/high risk plans, require reviewer evidence or an explicit runtime-approved bypass reason. The reviewer should classify:

- `PASS`;
- `PASS_WITH_MINOR_GAPS`;
- `TOO_THIN_FOR_TASKS`;
- `DENSE_BUT_SHALLOW`;
- `NEEDS_SCOUT_EVIDENCE`;
- `NEEDS_SPEC_CLARIFICATION`.

### 4.2 Out of scope

- Do not change spec-stage business semantics.
- Do not create task IDs or task execution topology in plan.
- Do not make scout/reviewer side logs runtime primary truth.
- Do not hardcode EMP sales-analysis rules into platform gates.
- Do not require heavy full design for trivial low-risk changes.

## 5. Artifact Requirements

`plan.md` must remain the canonical artifact. It should include:

1. Upstream accepted spec ref/hash.
2. Planning problem and strategy framing.
3. Current implementation map with fact, implication, and ownership.
4. Target design overview.
5. Responsibility boundaries by layer.
6. Interface/API/schema design.
7. Request/query fields and response DTO/VO shape.
8. Source table/entity/field mapping.
9. SQL ownership, join keys, grouping, pagination, permission, and forbidden misuse.
10. State/data/failure/rollback model.
11. Key decisions and rejected alternatives.
12. Risk controls tied to validation hooks.
13. Scenario validation matrix.
14. Rollout/rollback/compatibility.
15. Task-stage constraints without task leakage.
16. Open questions routed by owner and blocking level.
17. Close quality evidence.

Depth chain:

```text
code/data fact -> design implication -> technical decision -> risk control -> validation scenario
```

## 6. Runtime / Close Gate Direction

### 6.1 Plan entry projection

Suggested projection shape:

```ts
interface PlanStageWorkOrderHandoff {
  contract: 'sdd-plan-stage-work-order-handoff-v1';
  stage: 'plan';
  branch: string;
  partition: string;
  handoffTo: 'plan-manager';
  upstreamAcceptedSpecRef: string;
  upstreamAcceptedSpecHash: string;
  targetPlanRef: string;
  workOrderRef: { ref: string; hash?: string };
  requiredInputRefs: string[];
  requiredOutputKinds: Array<'final_plan' | 'plan_review' | 'manager_closure_request'>;
  scoutObligations: Array<{
    domain: string;
    question: string;
    targetPlanSections: string[];
    expectedEvidenceGroups: string[];
  }>;
  closureCommand: string;
  authority: {
    status: 'ready' | 'blocked' | 'repair';
    canonicalCommand: string;
    reasons: string[];
  };
}
```

### 6.2 Rejection reasons

Plan close should return actionable reason codes:

```text
plan.entry.missing_accepted_spec_handoff
plan.entry.stale_accepted_spec_hash
plan.too_thin.current_implementation_facts_not_reasoned
plan.too_thin.api_shape_not_decided
plan.too_thin.sql_mapping_missing_join_keys
plan.too_thin.field_mapping_ambiguous
plan.too_thin.validation_not_scenario_level
plan.dense_but_shallow.code_facts_not_connected_to_decisions
plan.review.missing_for_high_risk
plan.task_leakage.detected
```

## 7. Implementation Targets

Likely files:

```text
packages/core/src/sdd-docs/context.ts
packages/core/src/lifecycle-graph/kernel.ts
packages/core/src/stage-collaboration.ts
packages/core/src/instructions.ts
packages/core/src/ai-tools.ts
packages/cli/src/commands/instructions.ts
packages/cli/src/commands/stage-close.ts
packages/cli/src/renderers/json.ts
packages/cli/src/commands/cli-regression.test.ts
docs/stage/plan.md
templates/plan-template.md
agents/plan-manager.md
agents/plan-scout.md
agents/plan-review-agent.md
workflows/plan.yml
commands/sdd-plan.md
.claude/commands/sdd/plan.md
```

Important cleanup: align `commands/sdd-plan.md` with the current 0.3.0 plan model. It still contains older phase-1.4 framing and outdated agent references.

## 8. Tests

### 8.1 CLI / projection tests

Add or unskip tests for:

- `sdd plan --branch dev --compact-json` includes `planStageWorkOrderHandoff` when legal.
- `sdd instructions plan --branch dev --compact-json` returns the same branch, target ref, accepted spec ref/hash, work order ref, and canonical command.
- no `master` fallback when current Git branch or explicit branch is non-master.
- stale accepted spec hash blocks with one actionable reason.
- plan entry does not bounce back to spec after accepted spec handoff is fresh.

### 8.2 Plan depth fixtures

Add fixtures:

```text
packages/core/test-fixtures/stage-artifacts/plan/good-technical-design.md
packages/core/test-fixtures/stage-artifacts/plan/thin-code-facts-only.md
packages/core/test-fixtures/stage-artifacts/plan/dense-but-shallow.md
packages/core/test-fixtures/stage-artifacts/plan/missing-sql-join-keys.md
packages/core/test-fixtures/stage-artifacts/plan/api-shape-not-decided.md
packages/core/test-fixtures/stage-artifacts/plan/validation-type-only.md
packages/core/test-fixtures/stage-artifacts/plan/task-leakage.md
```

Expected behavior:

- good design passes;
- thin code facts fail;
- dense-but-shallow fails;
- missing SQL join keys fails for analytics/reporting risk;
- undecided API shape fails or blocks;
- validation type list without scenarios fails;
- task IDs or `sdd-task` blocks fail.

### 8.3 Real flow validation

Run an EMP-style flow:

```text
/sdd:spec @specs/feat_statistics_20260601/销售分析方案.md
/sdd:plan
```

Expected:

- plan entry resolves current branch;
- `planStageWorkOrderHandoff` is visible;
- scout work is bounded;
- `plan.md` is accepted only after technical design depth is sufficient;
- tasks stage can derive work units without redesigning SQL/API semantics.

## 9. Acceptance Criteria

This phase is complete when:

1. `/sdd:plan` no longer projects to `master` repair from a non-master branch.
2. `sdd plan` and `sdd instructions plan` share one runtime projection.
3. `planStageWorkOrderHandoff` is present and stable in legal plan entry output.
4. The handoff includes accepted spec ref/hash and target plan ref.
5. Plan scout is bounded by work order obligations.
6. High-risk plan close requires reviewer signal or explicit bypass reason.
7. Runtime rejects thin and dense-but-shallow plans with structured actionable reasons.
8. Golden fixtures cover good, thin, borderline, dense-but-shallow, and task-leakage plans.
9. Real EMP-style flow proves tasks no longer need to redo core plan discovery.

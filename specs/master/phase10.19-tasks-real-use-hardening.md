# Phase 10.19 — Tasks Stage Real-use Hardening

## 1. Context

This phase focuses only on the `tasks` stage after a real EMP sales-analysis run on branch `feat_statistics_20260613`.

The source evidence:

- Real tasks-stage log: `E:\inshn_emp\inshn_emp\2026-06-13-180524-command-messagesddspeccommand-message.txt`.
- Accepted real tasks artifact: `E:\inshn_emp\inshn_emp\specs\feat_statistics_20260613\tasks.md`.
- 0.3.0 depth research: `specs/rollback_0.3.0_20260608/stage-artifact-depth-research.md`.
- Existing phase doc: `specs/rollback_0.3.0_20260608/phase10.16-tasks-stage-artifact-depth.md`.

Current docs, templates, and agents already describe tasks.md as AI-ready Implementation Tickets / Execution Playbook. The real run shows that runtime and command projection still let the user reach a close-ready tasks artifact through repair loops rather than a stable tasks work order.

Core principle:

```text
tasks stage is complete only when accepted spec+plan -> tasks handoff, slicing quality, validation closure, and execute-ready output are runtime-driven before close.
```

## 2. Problem Statement

### 2.1 Real-use failures

The EMP tasks run showed these failures:

1. `/sdd:tasks` first read default tasks instructions that still projected to `master` repair.
2. The agent proceeded by validating accepted spec/plan hashes manually, not by consuming a clearly visible `tasksStageWorkOrderHandoff`.
3. First generated `tasks.md` missed required fenced metadata fields `taskClass` and `unitType`.
4. Second close attempt revealed implementation tasks lacked `validationHandoff` and validation tasks lacked `validatesImplementationTasks`.
5. Runtime accepted the final tasks only after reactive metadata patches.
6. No independent task-review-agent pass was visible in the real flow.
7. The accepted tasks artifact is useful, but TASK-1 is a large backend bundle and still carries some design uncertainty from plan into execute.

### 2.2 Implementation gap

The current codebase has partial implementation:

- `docs/stage/tasks.md`, `templates/tasks-template.md`, `agents/tasks-manager.md`, and `agents/task-review-agent.md` describe the 0.3.0 target.
- `packages/core/src/stage-collaboration.ts` validates task sections, parser metadata, dependencies, validation handoff, `validatesImplementationTasks`, rollback depth, completion evidence, validation expected results, and failure routes.
- `workflows/tasks.yml` and generated Claude command assets mention `TasksStageWorkOrderHandoff`.

But the real run shows remaining gaps:

- stage instructions can still fall back to `master`;
- `tasksStageWorkOrderHandoff` is not reliably the visible driver of the agent workflow;
- tasks-manager prompt/format does not force parser-required fields before first close;
- reviewer outcome is not enforced for high-risk tasks;
- runtime depth checks are mostly regex/keyword based;
- no golden fixtures prove good/thin/checklist/oversized-task behavior;
- close gate does not identify oversized execution units separately from rollback units.

## 3. Target Outcome

A user can run:

```text
/sdd:tasks
```

from current branch `feat_statistics_20260613` after accepted spec and plan close, and the platform consistently resolves:

```text
branch = feat_statistics_20260613
acceptedSpecRef = specs/feat_statistics_20260613/spec.md
acceptedPlanRef = specs/feat_statistics_20260613/plan.md
targetTasksRef = specs/feat_statistics_20260613/tasks.md
handoffTo = tasks-manager
closureCommand = sdd tasks close --branch feat_statistics_20260613
```

Expected behavior:

1. `sdd tasks --branch x` and `sdd instructions tasks --branch x` expose the same runtime projection.
2. `tasksStageWorkOrderHandoff` gives tasks-manager accepted upstream refs/hashes and slicing obligations.
3. First generated `tasks.md` includes all parser-required metadata.
4. Implementation and validation tasks are paired through explicit handoff metadata.
5. Runtime close rejects checklist tasks, missing failure routes, missing validation expected results, boundary conflicts, and oversized work units that force execute to redesign.
6. High-risk tasks require task-review-agent signal or explicit bypass reason.
7. Accepted tasks are execute-ready without hidden design guessing.

## 4. Scope

### 4.1 In scope

#### A. Tasks entry and projection parity

- Remove silent `master` / `main` fallback from tasks instructions.
- Ensure `sdd tasks --branch x` and `sdd instructions tasks --branch x` share one runtime projection builder.
- Include `tasksStageWorkOrderHandoff` in full and compact outputs when tasks entry is legal.
- Include explicit repair reasons when accepted spec or plan refs/hashes are missing or stale.

#### B. Accepted spec+plan -> tasks handoff

Tasks entry must expose:

- accepted spec ref/hash;
- accepted plan ref/hash;
- target tasks ref;
- work order ref;
- required output kinds;
- slicing obligations;
- validation closure obligations;
- close command;
- runtime authority status.

#### C. Parser-required metadata before close

Tasks-manager and tasks format guidance must make the following non-negotiable in first draft:

- `taskClass`;
- `unitType`;
- `wave`;
- dependencies;
- implementation `validationHandoff`;
- validation `validatesImplementationTasks`;
- affected files/areas;
- source requirements / acceptance refs;
- plan refs;
- boundary, rollback, completion evidence, validation expected result, failure route.

#### D. Slicing quality

Tasks stage must distinguish:

```text
rollback unit != execution slice
```

A task may belong to one rollback unit, but it should not become an oversized implementation bundle that execute must internally redesign. When a rollback unit contains multiple execution slices, tasks.md must either split them safely or explain why keeping them together is required and how execute should sequence them.

#### E. Reviewer closure

For medium/high risk tasks, require task-review evidence or explicit bypass reason. Reviewer should classify:

- `PASS`;
- `PASS_WITH_MINOR_GAPS`;
- `TOO_THIN_FOR_EXECUTE`;
- `CHECKLIST_TASKS`;
- `BOUNDARY_CONFLICT`;
- `VALIDATION_INSUFFICIENT`;
- `NEEDS_PLAN_REPAIR`;
- `NEEDS_SPEC_CLARIFICATION`.

### 4.2 Out of scope

- Do not redesign accepted plan inside tasks.
- Do not implement code.
- Do not run validation commands as completion evidence.
- Do not restore removed public verify/test stages.
- Do not make task-review side logs runtime primary truth.
- Do not hardcode EMP sales-analysis task shapes into platform gates.

## 5. Artifact Requirements

`tasks.md` must remain the canonical artifact. It should include:

1. Accepted spec and plan refs/hashes.
2. Split basis with the chain from plan decisions to work-unit boundaries.
3. Execution order overview with dependency and rollback rationale.
4. Implementation tasks with parser metadata and human-readable execution context.
5. Validation tasks with expected results and explicit `validatesImplementationTasks`.
6. Allowed and forbidden modification boundaries.
7. Rollback unit and parallelism safety.
8. Completion evidence and what does not count.
9. Failure routes to implementation task, tasks repair, plan repair, spec/user decision, or environment diagnostic.
10. Coverage check across requirements, acceptance criteria, plan decisions, risks, and non-goals.
11. Open execution questions routed by owner and blocking level.
12. Close quality evidence.

Depth chain:

```text
plan decision -> work-unit boundary -> dependency / rollback rationale -> completion evidence -> failure route
```

## 6. Runtime / Close Gate Direction

### 6.1 Tasks entry projection

Suggested projection shape:

```ts
interface TasksStageWorkOrderHandoff {
  contract: 'sdd-tasks-stage-work-order-handoff-v1';
  stage: 'tasks';
  branch: string;
  partition: string;
  handoffTo: 'tasks-manager';
  acceptedSpecRef: string;
  acceptedSpecHash: string;
  acceptedPlanRef: string;
  acceptedPlanHash: string;
  targetTasksRef: string;
  workOrderRef: { ref: string; hash?: string };
  requiredInputRefs: string[];
  requiredOutputKinds: Array<'final_tasks' | 'task_review' | 'manager_closure_request'>;
  slicingObligations: Array<{
    sourcePlanSection: string;
    riskOrBoundary: string;
    expectedTaskCoverage: string;
  }>;
  validationClosureObligations: Array<{
    implementationBoundary: string;
    requiredValidationEvidence: string;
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

Tasks close should return actionable reason codes:

```text
tasks.entry.missing_accepted_plan_handoff
tasks.entry.stale_accepted_plan_hash
tasks.parser.missing_task_class
tasks.parser.missing_unit_type
tasks.parser.missing_validation_handoff
tasks.parser.missing_validates_implementation_tasks
tasks.too_thin.work_unit_context_missing
tasks.checklist.no_completion_evidence
tasks.validation.expected_result_missing
tasks.failure_route.missing
tasks.boundary.rollback_unit_torn
tasks.boundary.execution_slice_too_large
tasks.review.missing_for_high_risk
tasks.plan_repair.design_guesswork_leaked_to_execute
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
packages/cli/src/commands/tasks.ts
packages/cli/src/commands/stage-close.ts
packages/cli/src/renderers/json.ts
packages/cli/src/commands/cli-regression.test.ts
docs/stage/tasks.md
templates/tasks-template.md
agents/tasks-manager.md
agents/task-slicer.md
agents/task-review-agent.md
workflows/tasks.yml
commands/sdd-tasks.md
.claude/commands/sdd/tasks.md
```

Important cleanup: ensure every task entry path and generated AI command uses the same parser-required metadata names. Avoid mismatch between `dependencies` and `depends_on`, `affectedAreas` and `affected_files`, unless parser intentionally supports both.

## 8. Tests

### 8.1 CLI / projection tests

Add or unskip tests for:

- `sdd tasks --branch dev --compact-json` includes `tasksStageWorkOrderHandoff` when legal.
- `sdd instructions tasks --branch dev --compact-json` returns the same accepted spec/plan refs/hashes, target tasks ref, work order ref, and canonical command.
- no `master` fallback when current Git branch or explicit branch is non-master.
- stale accepted plan hash blocks with one actionable reason.
- tasks entry does not proceed from latest plan.md unless accepted plan ref/hash matches runtime.

### 8.2 Tasks depth fixtures

Add fixtures:

```text
packages/core/test-fixtures/stage-artifacts/tasks/good-execution-playbook.md
packages/core/test-fixtures/stage-artifacts/tasks/thin-checklist.md
packages/core/test-fixtures/stage-artifacts/tasks/missing-validation-handoff.md
packages/core/test-fixtures/stage-artifacts/tasks/missing-failure-route.md
packages/core/test-fixtures/stage-artifacts/tasks/oversized-backend-bundle.md
packages/core/test-fixtures/stage-artifacts/tasks/torn-rollback-unit.md
packages/core/test-fixtures/stage-artifacts/tasks/design-guesswork-leaked.md
```

Expected behavior:

- good execution playbook passes;
- checklist tasks fail;
- missing handoff fails;
- missing failure route fails;
- oversized execution bundle fails or blocks unless justified;
- torn rollback unit fails;
- tasks that push plan design uncertainty into execute fail with plan repair reason.

### 8.3 Real flow validation

Run an EMP-style flow:

```text
/sdd:spec @specs/feat_statistics_20260601/销售分析方案.md
/sdd:plan
/sdd:tasks
```

Expected:

- tasks entry resolves current branch;
- `tasksStageWorkOrderHandoff` is visible;
- first generated `tasks.md` includes parser-required metadata;
- task-review-agent is invoked or bypass is explicit;
- close output is compact and actionable;
- accepted tasks can drive execute without hidden design guessing.

## 9. Acceptance Criteria

This phase is complete when:

1. `/sdd:tasks` no longer projects to `master` repair from a non-master branch.
2. `sdd tasks` and `sdd instructions tasks` share one runtime projection.
3. `tasksStageWorkOrderHandoff` is present and stable in legal tasks entry output.
4. The handoff includes accepted spec/plan refs/hashes and target tasks ref.
5. First draft tasks generated from official guidance include required parser metadata.
6. Runtime rejects missing validation handoff, missing validation expected results, missing failure routes, checklist tasks, and unjustified oversized execution units.
7. High-risk tasks close requires reviewer signal or explicit bypass reason.
8. Golden fixtures cover good, thin, checklist, missing handoff, oversized bundle, torn rollback, and design-guesswork-leaked tasks.
9. Real EMP-style flow proves execute can start from accepted tasks without redesigning the plan.

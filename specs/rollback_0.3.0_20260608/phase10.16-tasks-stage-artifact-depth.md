# Phase 10.16 — Tasks Stage Artifact Depth

## 1. Context

This phase upgrades the SDD tasks stage so `tasks.md` becomes a high-quality execution basis for `execute`, not just a parseable list of task contract fields. The source research is `specs/rollback_0.3.0_20260608/stage-artifact-depth-research.md`.

The core principle is:

```text
tasks.md reduces execution guesswork before execute starts.
```

Runtime contract remains a guardrail for parsing, routing, and handoff. The accepted `tasks.md` should behave like AI-ready Implementation Tickets / Execution Playbook.

## 2. Problem Statement

Current tasks artifacts can become thin in two ways:

1. Contract-thin: tasks contain IDs, dependencies, affected files, and validation declarations, but little execution context.
2. Checklist-thick: tasks list many items and files but do not explain boundaries, rollback rationale, completion evidence, validation expectations, or failure routing.

Both modes leave execute guessing:

- why a work unit exists;
- which upstream spec/plan rule it implements;
- which files are allowed or forbidden;
- what completion looks like;
- how to validate pass/fail;
- what to do when a field, API, rule, or boundary is unclear.

## 3. Target Role

`tasks.md` maps to traditional sprint backlog decomposition, Jira/Linear tickets, development subtask design, validation checklist, code review slice planning, dependency sequencing, and rollback unit planning.

The target artifact role is:

```text
tasks.md = AI-ready Implementation Tickets / Execution Playbook
```

It must be deep enough for execute agents to implement without inventing business rules, technical design, task boundaries, or validation criteria.

## 4. Stage Principles

### 4.0 Shared Non-negotiables

This phase inherits the shared artifact-depth mechanisms from `stage-artifact-depth-research.md`: Downstream Guesswork Check, Forward Confirmation Ledger, Uncertainty Routing, Reasoned Artifact Depth, and reviewer downstream usability review.

Non-negotiables:

1. Close quality evidence is a summary, not proof. The proof must exist in the artifact substance and reasoning chains.
2. Implementation must start from stage doctrine, agent behavior, and templates before close gate wiring.
3. Runtime contract remains a guardrail; it must not shape `tasks.md` into a thin task contract, a dense checklist, or an implementation script.

### 4.1 Tasks Are Work Units, Not Headings

A task is not a title plus metadata. It is an executable work unit with context, boundary, completion evidence, validation, and failure route.

### 4.2 Split by Rollback and Validation Closure

Tasks should be split by rollback unit, dependency unlock, and validation closure. They should not be mechanically split by file type or generic backend/frontend labels.

### 4.3 Preserve Upstream Semantics

Tasks should not rewrite spec or redesign plan, but each task must carry enough upstream context so execute does not detach from accepted requirements and design.

Tasks should be locally executable but not semantically independent from `spec.md` and `plan.md`. Upstream accepted refs remain the authority for conflict resolution, verification, and scope control.

### 4.4 Anti-流水账: Reasoned Task Depth

Task depth follows the reasoning chain:

```text
plan decision -> work-unit boundary -> dependency / rollback rationale -> completion evidence -> failure route
```

A task list is shallow if it only lists what to modify without explaining why that unit exists, what boundary it protects, how completion is proven, and where failures route.

## 5. Artifact Substance Requirements

### 5.1 Work-unit Context

Each task must explain:

- why the task exists;
- which requirement, acceptance criterion, plan decision, or risk it covers;
- what part of the design it unlocks;
- what execute must not reinterpret.

### 5.2 Upstream Trace

Each task should map to:

- spec requirement IDs;
- acceptance criteria;
- plan sections;
- design decisions;
- risk controls;
- validation scenarios.

The trace should be useful, not decorative. It must help execute understand why the task is shaped that way.

### 5.3 Modification Boundary

Each task must define:

- allowed files/modules/components;
- forbidden files/modules/components;
- allowed new artifacts;
- scope that must not be expanded;
- shared writable ownership if any.

Affected files alone are not enough. Execute needs modification boundaries and non-goals.

### 5.4 Rollback Unit

Each task must state:

- primary rollback unit;
- whether it shares a rollback unit with other tasks;
- why the split does not tear the rollback boundary;
- what should be reverted together if needed.

### 5.5 Dependency and Ordering Rationale

Dependencies should not be only IDs. They must explain:

- what is unlocked;
- why ordering matters;
- whether parallel execution is safe;
- what evidence proves a dependency is satisfied.

### 5.6 Completion Evidence

Each task must define observable completion:

- API behavior;
- UI behavior;
- SQL/result shape;
- file or generated artifact;
- passing test or manual evidence;
- what does not count as completion.

### 5.7 Validation

Validation must include:

- command/check/manual step;
- expected result;
- what the evidence proves;
- what it does not prove;
- failure diagnosis hints.

A command without expected result is not sufficient.

### 5.8 Failure Route

Each task must say where to route failures:

- unclear business rule -> spec/user decision;
- missing technical design -> plan;
- wrong task boundary -> tasks;
- implementation bug -> execute;
- external/environment issue -> diagnostic/doctor route.

## 6. Agent Model

### 6.1 tasks-manager

Responsibilities:

- consume accepted spec and plan refs/hashes;
- build coverage map across requirements, ACs, plan decisions, risks, and non-goals;
- coordinate slicing;
- synthesize final `tasks.md`;
- ensure each task is executable without hidden guessing.

### 6.2 task-slicer

Responsibilities:

- split work by rollback unit, dependency unlock, and validation closure;
- avoid mechanical file-based splits;
- avoid multiple tasks modifying the same rollback unit without rationale;
- keep validation tasks connected to implementation tasks.

### 6.3 task-review-agent

Reviewer should assess task decomposition sufficiency and execute usability.

Review questions:

- can execute start from the task without guessing, while upstream refs remain available for verification and conflict resolution?
- does each task preserve upstream rules and design decisions?
- are modification boundaries explicit?
- are rollback units coherent?
- is validation pass/fail observable?
- is failure routing explicit?
- do tasks avoid scope expansion and redesign?

Possible outcomes:

- `PASS`;
- `PASS_WITH_MINOR_GAPS`;
- `TOO_THIN_FOR_EXECUTE`;
- `CHECKLIST_TASKS`;
- `BOUNDARY_CONFLICT`;
- `VALIDATION_INSUFFICIENT`;
- `NEEDS_PLAN_REPAIR`;
- `NEEDS_SPEC_CLARIFICATION`.

## 7. Runtime / Close Gate Direction

Tasks close should continue to validate canonical `specs/<branch>/tasks.md` only. Runtime projections should remain compact routing/read models, not a replacement for Markdown depth.

Add tasks artifact depth evaluation that checks:

- every task has work-unit context;
- upstream trace is present and meaningful;
- allowed and forbidden modification boundaries are explicit;
- rollback unit is declared;
- dependencies include rationale;
- completion evidence is observable;
- validation includes expected result;
- failure route is explicit;
- open execution questions are empty or routed;
- tasks do not redesign plan or expand scope.

Suggested close quality evidence:

```md
- task_decomposition_sufficient: `true | false`
- work_units_have_context: `true | false`
- upstream_trace_complete: `true | false`
- boundaries_and_rollback_units_defined: `true | false`
- dependency_rationale_complete: `true | false`
- completion_evidence_defined: `true | false`
- validation_expected_results_defined: `true | false`
- failure_routes_defined: `true | false`
- downstream_execution_guesswork_remaining: []
- ready_for_execute: `true | false`
```

## 8. Implementation Scope

### 8.1 Files to Update

Likely targets:

- `docs/stage/tasks.md`
- `templates/tasks-template.md`
- `agents/tasks-manager.md`
- `agents/task-slicer.md`
- `agents/task-review-agent.md`
- `workflows/tasks.yml`
- `commands/sdd-tasks.md`
- `.claude/commands/sdd/tasks.md`
- `packages/core/src/instructions.ts`
- `packages/core/src/sdd-docs/task-parser.ts`
- `packages/core/src/stage-collaboration.ts`
- new depth module, likely `packages/core/src/sdd-docs/artifact-depth.ts`

### 8.2 Non-goals

This phase should not:

- make tasks re-explain the entire spec or plan;
- turn tasks into line-by-line code instructions;
- record execute results in tasks;
- introduce validation as a substitute for implementation completion;
- split tasks so finely that rollback units are torn apart;
- preserve old standalone verify/test stage semantics.

## 9. Tests and Validation

### 9.1 Golden Samples

Add fixtures:

```text
packages/core/test-fixtures/stage-artifacts/tasks/good.md
packages/core/test-fixtures/stage-artifacts/tasks/thin.md
packages/core/test-fixtures/stage-artifacts/tasks/borderline.md
packages/core/test-fixtures/stage-artifacts/tasks/checklist.md
```

Expected behavior:

| Fixture | Expected |
|---|---|
| good | pass depth lint and close |
| thin | reject as `too-thin-for-execute` |
| borderline | reject or warn with actionable reasons |
| checklist | reject as `checklist-tasks` |

### 9.2 Test Cases

Required cases:

- task with metadata but no context is rejected;
- task with affected files but no modification boundary is rejected;
- task with allowed boundary but no forbidden boundary is rejected or warned;
- task without rollback unit is rejected;
- task dependency without rationale is rejected or warned;
- validation command without expected result is rejected;
- task with open execution questions but no route is rejected;
- tasks that share rollback unit without rationale are rejected;
- good tasks with context/boundary/evidence/validation/failure route pass.

Relevant tests:

- `packages/core/src/sdd-docs/artifact-depth.test.ts`
- `packages/core/src/stage-collaboration.test.ts`
- `packages/core/src/sdd-docs/task-parser.test.ts` if added
- `packages/core/src/instructions.test.ts`
- `packages/cli/src/commands/cli-regression.test.ts`

## 10. Acceptance Criteria

This phase is complete when:

- tasks stage docs define `tasks.md` as AI-ready execution playbook;
- tasks template requires work-unit context, boundary, rollback, completion evidence, validation expected result, and failure route;
- tasks-manager/task-slicer/task-review-agent contracts align with task decomposition sufficiency;
- tasks close rejects thin or checklist-style task lists;
- golden tests cover good/thin/borderline/checklist tasks;
- real stage flow shows execute can start from a task without guessing core boundaries, validation, or failure route.

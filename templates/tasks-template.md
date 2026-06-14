---
template: sdd-tasks-template-v2
version: 2.0.0
contract: sdd-tasks-doc-v2
owner: platform-assets/templates
readers:
  - tasks-manager
  - task-slicer
  - task-review-agent
  - task parser
  - execute command
---

# Tasks: <feature-or-change-name>

Template prose may be localized by project `docs_language`; `sdd-task`, YAML keys, task IDs, status values, and parser-sensitive headings remain stable/English. `tasks.md` is an AI-ready execution playbook: locally executable from readable task briefs, while accepted `spec.md` and `plan.md` remain authority for verification and conflict resolution. Metadata anchors support routing; they must not replace task substance.

Content quality comes from readable task briefs. `sdd-task` blocks are routing anchors only; they cannot replace why the task exists, where execute starts, what must not change, what proves completion, and where failures route.

## 0. Metadata

- tasks_id: `<tasks-id>`
- spec_id: `<spec-id>`
- plan_id: `<plan-id>`
- branch: `<branch>`
- status: `draft | ready | in_progress | completed`
- created_at: `<ISO-8601>`
- updated_at: `<ISO-8601>`

## 1. Split Basis

Explain how accepted `spec.md` requirements and accepted `plan.md` decisions become execution units. Use the chain: plan decision -> work-unit boundary -> dependency / rollback rationale -> internal execution sequence -> completion evidence -> one-to-one validation task -> failure route. Preserve scope boundaries, non-goals, design decisions, rollback units, risky seams, and validation strategy without copying the full upstream documents or turning the task list into a runtime form.

Good: split by rollback unit, dependency unlock, and validation closure. If backend Java, SQL, XML/Dubbo wiring, or UI/config must roll back together, keep it in one implementation task and write ordered internal steps.
Bad: split by file type or checklist count when multiple tasks would edit the same rollback unit without rationale; also bad is one huge task with no internal sequence or multiple implementation tasks sharing one validation task.

## 2. Execution Order Overview

| Wave | Tasks | Class | Why now | Dependency / rollback rationale |
|---|---|---|---|---|
| 1 | T1 | implementation | smallest safe implementation boundary | preserves one rollback unit and lists internal sequence when broad |
| 2 | T2 | validation | validates T1 after implementation evidence exists | one-to-one validation for T1 |

## 3. Implementation Tasks

### T1: <implementation task title>

```sdd-task
id: T1
status: pending
taskClass: implementation
unitType: core
wave: 1
dependencies: []
validationHandoff:
  - T2
routingHints:
  - backend
  - runtime
affectedAreas:
  - path/to/file
sourceRequirements:
  - REQ-1
sourceAcceptanceCriteria:
  - AC-1
planRefs:
  - "§7 State / Data Design"
```

Readable task brief: explain why this task exists, where execute should start, what design decision it preserves, what to change, what not to change, why this rollback unit is kept together or split, what internal sequence execute should follow, what proves completion, which validation task proves it, and where failure routes.

Good brief: name the accepted plan decision being implemented, the first file or surface to inspect, the allowed/forbidden scope, the rollback unit, the validation task that proves it, and the failure route.
Bad brief: `Implement backend changes` plus metadata only.

Upstream trace: list the concrete requirement IDs, acceptance criteria, plan sections, design decisions, risk controls, and validation scenarios that shape this task.

Modification boundary: describe allowed files/modules/components, forbidden files/modules/components, allowed new artifacts, shared writable ownership, and scope that must not be expanded. Prefer natural project-native language; duplicate only minimal anchors in metadata.

Rollback unit: state the primary rollback unit, whether it is shared with other tasks, why this split does not tear the rollback boundary, and what should be reverted together.

Internal execution sequence: if this task spans multiple files or layers because they are one rollback unit, list ordered steps such as API/DTO -> service -> SQL/XML wiring -> UI/config consumption. This is not permission to split the rollback unit; it is execute guidance inside the task.

Dependency rationale: explain what this task unlocks, why ordering matters, whether parallel execution is safe, and what evidence proves dependencies are satisfied.

Completion evidence: define observable completion and what does not count as completion. Implementation tasks should include code review and basic code sanity expectations only; full regression or acceptance evidence belongs in validation tasks.

Validation handoff: exactly one validation task validates this implementation task and records expected result evidence.

## 4. Validation Tasks

### T2: <validation task title>

```sdd-task
id: T2
status: pending
taskClass: validation
unitType: validation
wave: 2
dependencies:
  - T1
validatesImplementationTasks:
  - T1
routingHints:
  - validation
affectedAreas:
  - path/to/file
sourceRequirements:
  - REQ-1
sourceAcceptanceCriteria:
  - AC-1
planRefs:
  - "§14 Validation Strategy"
```

Validation scope: describe tests, regression, smoke, acceptance checks, manual inspection, unavailable-validation reasoning, and the upstream acceptance criteria they prove.

Validation mapping: exactly one validation task validates exactly one implementation task. If one real-world scenario checks multiple rollback units, split the scenario into per-task validation checks or explain the boundary conflict before close readiness.

Expected result: define the exact pass result, what evidence is enough to accept the implementation task, and what the evidence does not prove.

Failure routing: describe whether failures return to implementation task, tasks boundary repair, plan repair, spec/user decision, or environment diagnostic route.

## 5. Task Dependencies and Handoff

- T1 must complete before T2 because T2 validates observable behavior produced by T1.
- T1 hands off validation to exactly T2 with completion evidence, affected areas, and known non-goals.
- T2 validates exactly T1 and should not modify implementation scope except to report failure routing.
- Shared rollback units, broad internal sequences, dependency unlocks, and parallelism safety must be explicit for every task relationship.

## 6. Coverage Check

| Spec / Plan Source | Covered By | Work-unit Rationale | Completion / Validation Evidence |
|---|---|---|---|
| REQ-1 / AC-1 / §7 | T1, T2 | implementation plus independent validation | T1 completion evidence and T2 expected result |

## 7. Open Execution Questions

- List unresolved questions that must be answered before execute and route each to spec/user decision, plan repair, tasks repair, execute, or environment diagnostic route.
- If none, write `None`.

## 8. Tasks Close Quality Evidence

Close quality evidence is a summary, not proof. The proof must exist in readable task substance and reasoning chains above; do not add runtime-only metadata to compensate for thin task content.

- task_decomposition_sufficient: `true | false`
- work_units_have_context: `true | false`
- upstream_trace_complete: `true | false`
- boundaries_and_rollback_units_defined: `true | false`
- internal_execution_sequence_defined_for_broad_units: `true | false | not_applicable`
- dependency_rationale_complete: `true | false`
- completion_evidence_defined: `true | false`
- one_to_one_validation_mapping_defined: `true | false`
- validation_expected_results_defined: `true | false`
- failure_routes_defined: `true | false`
- task-review-agent verdict: `approved | changes_requested | blocked`
- review_reconciliation: `blocking findings resolved; review_blockers_remaining: []`
- downstream_execution_guesswork_remaining: []
- ready_for_execute: `true | false`
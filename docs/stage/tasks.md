# Tasks Stage

Tasks stage turns runtime accepted `specs/<branch>/spec.md` and `specs/<branch>/plan.md` into accepted `specs/<branch>/tasks.md`. The artifact is AI-ready Implementation Tickets / Execution Playbook, not a thin parser contract and not a generic backlog.

## Role in the lifecycle

```text
tasks.md -> reduces execution guesswork before execute starts
```

`tasks.md` must carry enough local task context for execute to start without guessing, while accepted `spec.md` and `plan.md` remain authority for verification, conflict resolution, and scope control.

## Runtime boundary

- Entry uses `TasksStageWorkOrderHandoff` from `sdd instructions tasks --json`.
- Tasks stage must read accepted spec and plan by matching accepted refs/hashes.
- `tasks-manager` writes the final `specs/<branch>/tasks.md` candidate.
- `task-slicer` and `task-review-agent` side logs may exist under `.sdd/runs/<branch>/tasks/`.
- Runtime close accepts only final `tasks.md` ref/hash plus close boundary facts.
- Runtime may compile task read models, but Markdown remains the human semantic execution playbook.
- Side evidence is not runtime primary truth.

## Agent model

### tasks-manager

Owns tasks-stage synthesis:

- verify opened spec/plan match accepted refs/hashes;
- build coverage map across requirements, ACs, plan decisions, risks, and non-goals;
- coordinate slicing;
- synthesize final `tasks.md`;
- ensure each task is executable without hidden guessing.

### task-slicer

Read-only slicing agent:

- split by rollback unit, dependency unlock, validation closure, and shared writable ownership;
- avoid mechanical file-type splits;
- identify unsafe parallelism;
- explain dependency and rollback rationale.

### task-review-agent

Pressure-review agent for execute usability:

- can execute start from the task without guessing;
- upstream refs remain available for verification and conflict resolution;
- modification boundaries are explicit;
- rollback units are coherent;
- validation pass/fail is observable;
- failure routing is explicit;
- tasks avoid scope expansion and redesign.

## Artifact requirements

Final `tasks.md` V2 must preserve parser-sensitive `sdd-task` blocks and include:

1. `Split Basis`
2. `Execution Order Overview`
3. `Implementation Tasks`
4. `Validation Tasks`
5. `Task Dependencies and Handoff`
6. `Coverage Check`
7. `Open Execution Questions`
8. `Tasks Close Quality Evidence`

Depth requirement:

```text
plan decision -> work-unit boundary -> dependency / rollback rationale -> completion evidence -> failure route
```

A task list is not close-ready if execute must invent task boundaries, allowed files, forbidden scope, rollback unit, expected validation result, or failure route.

Content quality is produced by `tasks-manager`, `task-slicer`, `task-review-agent`, and readable task examples. Runtime close keeps minimal routing and handoff safety; it should not force metadata-only tasks.

## Close quality evidence

Close evidence is a summary, not proof. The proof must exist in the task substance and reasoning chains.

Expected fields:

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

## Non-goals

Tasks stage must not:

- implement code;
- run validation commands;
- redesign plan or rewrite spec;
- split tasks so finely that rollback units are torn apart;
- record execute results in tasks;
- preserve old standalone verify/test stage semantics;
- treat task-slicer/review side logs as runtime primary truth;
- silently advance to execute while open execution questions remain.

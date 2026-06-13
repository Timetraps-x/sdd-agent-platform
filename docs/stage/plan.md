# Plan Stage

Plan stage turns the runtime accepted `specs/<branch>/spec.md` into an accepted `specs/<branch>/plan.md` V3 artifact. The artifact is an AI-ready Technical Design / Detailed Design document, not a dense checklist, task list, or runtime contract dump.

## Role in the lifecycle

```text
plan.md -> reduces design guesswork before tasks.md and execute start
```

`plan.md` must confirm code ownership, API/field/SQL mapping, state/failure/rollback behavior, risk controls, validation strategy, and task-stage constraints before tasks stage. Runtime stores compact refs, hashes, and projections; the Markdown artifact carries the technical design substance.

## Runtime boundary

- Entry uses `PlanStageWorkOrderHandoff` from `sdd instructions plan --json`.
- Plan stage must read the accepted spec by matching `acceptedSpecRef` and hash.
- `plan-manager` writes the final `specs/<branch>/plan.md` candidate.
- `plan-scout` and `plan-review-agent` side logs may exist under `.sdd/runs/<branch>/plan/`.
- Runtime close accepts only the final `plan.md` ref/hash plus close boundary facts.
- Side evidence is not runtime primary truth.

## Agent model

### plan-manager

Owns plan-stage synthesis:

- verify the opened spec matches the accepted ref/hash;
- frame the technical planning problem;
- select bounded `plan-scout` domains when evidence is needed;
- turn evidence into design obligations;
- write final `plan.md` V3;
- keep task IDs, execution waves, and task decomposition out of plan;
- ask the user only for blocking design tradeoff, compatibility, rollout, or acceptance decisions.

### plan-scout

Read-only evidence agent for bounded plan domains:

- concrete implementation surfaces;
- existing conventions;
- data model and interface facts;
- risk seams;
- validation hooks;
- unresolved gaps.

Scout output must state evidence, design implication, target plan section, and remaining uncertainty.

### plan-review-agent

Pressure-review agent for technical design sufficiency:

- whether code/data facts feed decisions;
- API/DTO/field/SQL mapping depth;
- state/failure/rollback model;
- risk-to-validation links;
- scenario validation matrix;
- task-stage constraints;
- task-list leakage.

The reviewer cannot declare runtime acceptance.

## Artifact requirements

Final `plan.md` V3 must include:

1. `Upstream Spec Trace`
2. `Planning Problem / Strategy Framing`
3. `Current Implementation Map`
4. `Target Design Overview`
5. `Change Topology / Responsibility Boundaries`
6. `Interface / API / Schema Design`
7. `State / Data / Concurrency Design`
8. `Key Design Decisions`
9. `Alternatives Considered`
10. `Risk Controls`
11. `Validation Strategy`
12. `Rollout / Rollback / Compatibility`
13. `Task-stage Constraints`
14. `Open Questions / User Decisions`
15. `Plan Close Quality Evidence`

Depth requirement:

```text
code/data fact -> design implication -> technical decision -> risk control -> validation scenario
```

A plan is not close-ready if tasks-stage must rediscover core design facts or execute must invent API fields, SQL mapping, state rules, rollback boundaries, or validation scenarios.

Content quality is produced by `plan-manager`, `plan-scout`, `plan-review-agent`, and grounded examples. Runtime close should not become a design-quality judge beyond unsafe or incoherent continuation.

## Close quality evidence

Close evidence is a summary, not proof. The proof must exist in the artifact substance and reasoning chains.

Expected fields:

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

## Non-goals

Plan stage must not:

- implement code;
- create task IDs, execution waves, or dependency graphs;
- turn plan into line-by-line code instructions;
- record validation execution results;
- write runtime gate metadata into `plan.md`;
- treat scout/review side logs as accepted runtime truth;
- silently advance to tasks while blocking design decisions remain.

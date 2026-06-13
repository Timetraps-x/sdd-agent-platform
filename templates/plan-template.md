---
template: sdd-plan-template-v3
version: 3.0.0
contract: sdd-plan-doc-v3
owner: platform-assets/templates
readers:
  - plan-manager
  - plan-scout
  - plan-review-agent
  - tasks-manager
  - implementer
  - reviewer
  - validator
  - future graph
---

# Plan: <feature-or-change-name>

Template prose may be localized by project `docs_language`; contract identifiers, metadata keys, IDs, commands, status values, and fenced block names remain stable/English.

Content quality comes from grounded design reasoning, not from filling every section with generic text. Use this template as a scaffold; write `None` only after explaining why a surface truly does not exist.

## 0. Metadata

- spec_id: `<spec-id>`
- plan_id: `<plan-id>`
- branch: `<branch>`
- lifecycle_profile: `compact | full | research`
- risk_level: `low | medium | high`
- owner: `<owner>`
- reviewers: []
- scout_domains: []
- created_at: `<ISO-8601>`
- updated_at: `<ISO-8601>`

## 1. Upstream Spec Trace

Map accepted spec requirements, acceptance criteria, constraints, and non-goals to the plan sections that answer them.

| Spec Item | Plan Section | Strategy Response |
|---|---|---|
| AC-1 | §4 Target Design Overview | `<how this strategy answers the acceptance criterion>` |

## 2. Planning Problem / Strategy Framing

Explain the technical planning problem created by the accepted spec: what must be designed, what must remain stable, and which tradeoffs shape the implementation strategy.

## 3. Current Implementation Map

Describe concrete files, classes, methods, mappers, entities, pages, config, tests, existing behavior, conventions, and ownership boundaries. Each important fact should state whether it is reused, changed, or explicitly not reused, plus the downstream task-split implication or scout gap.

Good: `Mapper X currently joins A.id to B.a_id, so the target design reuses that join and adds C only after deduping by asset key; validation must compare summary and detail totals.`
Bad: `Implementation will determine the SQL and DTO fields.`

## 4. Target Design Overview

Describe the selected technical strategy and why it is the safest path from accepted spec to task-ready implementation.

## 5. Change Topology / Responsibility Boundaries

Describe which modules/files/components own which responsibilities after the change, which boundaries must stay intact, and which ordering/dependency constraints tasks-stage must preserve.

This section may describe atomic design boundaries, risky seams, dependency rationale, and validation coverage requirements. It must not create task IDs, execution waves, dependency graphs, or implementation checklists.

## 6. Interface / API / Schema Design

Describe endpoint or method surface, request/query fields, response DTO/VO fields, source tables/entities/fields, join keys, mapper ownership, pagination, permission, compatibility, and error behavior. Write `None` only after checking and explaining why no interface/schema surface exists.

## 7. State / Data / Concurrency Design

Describe state source and derivation, state transitions or read-model derivations, failure modes, partial success meaning, idempotency, retry, concurrency, transaction concerns, rollback unit, stale/dirty data handling, and performance limits where relevant.

Read-only features still need data and failure depth when wrong semantics, stale data, bad joins, or weak validation could break the outcome.

```plantuml
@startuml
title State / Interaction Impact
[*] --> Current
Current --> Target : planned change
Target --> Target : idempotent retry
@enduml
```

## 8. Key Design Decisions

| Decision | Reason | Tradeoff | Rejected alternatives |
|---|---|---|---|
| `<decision>` | `<reason>` | `<tradeoff>` | `<alternatives>` |

## 9. Alternatives Considered

| Alternative | Why rejected |
|---|---|
| `<alternative>` | `<reason>` |

## 10. Risk Controls

Risks must connect to design constraints and validation paths, not remain a concern list.

| Risk | Impact | Design Control | Validation Hook | Task-stage Constraint |
|---|---|---|---|---|
| `<risk>` | `<impact>` | `<mitigation>` | `<evidence target>` | `<constraint for tasks>` |

## 11. Validation Strategy

Validation must be scenario-level. Explain what evidence should prove the plan is implemented correctly and what that evidence does not prove.

| Scenario | Input Data / User Action | Expected API / UI / SQL Result | Command / Evidence | Proves | Does Not Prove |
|---|---|---|---|---|---|
| `<scenario>` | `<shape or action>` | `<expected result>` | `<command or artifact>` | `<claim proven>` | `<remaining risk>` |

## 12. Rollout / Rollback / Compatibility

Describe compatibility, rollout order, manual gates, release strategy, migration windows, and rollback path when relevant.

## 13. Task-stage Constraints

Do not split tasks here. Describe constraints that tasks-stage must preserve when deriving `specs/<branch>/tasks.md`: atomic design boundaries, ordering constraints, validation coverage requirements, risky seams, and unresolved decisions that block task decomposition.

Allowed: ordering constraints, dependency rationale, task-stage constraints, atomic design boundaries, validation coverage requirements, risky seams.

Forbidden: task IDs, task lists, execution waves, dependency graph, `taskClass`, `sdd-task` blocks, implementation checklist.

## 14. Open Questions / User Decisions

| ID | Question / Decision | Owner | Blocks |
|---|---|---|---|
| Q-1 | `<question>` | `user | plan-manager | tasks-stage | execute-stage` | `<plan close | tasks | execute>` |

## 15. Plan Close Quality Evidence

Close quality evidence is a summary, not proof. The proof must exist in the artifact substance and reasoning chains above.

- technical_design_sufficient: `true | false`
- code_surfaces_grounded: `true | false`
- field_api_sql_mapping_complete: `true | false`
- state_failure_rollback_model_complete: `true | false`
- scenario_validation_matrix_complete: `true | false`
- risk_controls_tied_to_validation: `true | false`
- downstream_design_guesswork_remaining: []
- task_list_leakage_checked: `true | false`
- ready_for_tasks: `true | false`

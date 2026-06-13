# Phase 10.22 — Stage Artifact Quality Without Runtime Over-Contracting

## 1. Context

Phase 10.20 converted artifact-depth guidance into runtime close-gate signals. Phase 10.21 then corrected the execute-stage failure mode: stronger runtime contracts can make agents optimize for schema compliance instead of producing useful execution context.

This phase applies the same correction to `spec`, `plan`, and `tasks`.

```text
Bad direction: make spec/plan/tasks quality depend on larger runtime contracts.
Better direction: improve stage generation and review, with runtime as a lightweight guardrail.
```

## 2. Problem Statement

`spec.md`, `plan.md`, and `tasks.md` are semantic artifacts. They should carry meaning for humans and agents:

- `spec.md`: problem-reframed change-delta contract;
- `plan.md`: executable technical design reasoning;
- `tasks.md`: readable execution playbook.

If artifact-depth checks become broad hard gates, agents can satisfy validators by writing keyword-shaped or metadata-shaped documents that still fail to guide the next stage.

The problem is not that runtime lacks enough fields. The problem is that generation, examples, and reviewer pressure must produce better content before runtime is asked to validate it.

## 3. Target Outcome

Artifact-depth issues are split into:

- `blocker`: unsafe or incoherent to continue;
- `warning`: quality issue that should guide repair/review but should not by itself become a close trap;
- `advisory`: generation/reviewer guidance.

Runtime close consumes only blockers. Warnings and advisories remain available for compact diagnostics, reviewer prompts, and future generation tuning.

## 4. Runtime Boundary

Runtime may block when continuation would be unsafe or semantically incoherent:

- canonical artifact missing;
- accepted ref/hash is stale;
- lifecycle route is broken;
- unresolved downstream guesswork is explicitly present;
- tasks lack minimal implementation-to-validation handoff;
- rollback/dependency state would make execution unsafe.

Runtime should not block only because:

- a natural-language section missed a preferred keyword;
- a metadata mirror is absent when readable context is present;
- a document lacks an obligation matrix;
- quality could be improved but the next stage can still proceed safely;
- the document does not look like a runtime schema.

## 5. P0 Implementation

- Add severity to artifact-depth issues.
- Keep existing issue codes stable.
- Route only `blocker` issues into stage close errors.
- Keep `warning` and `advisory` issues as quality diagnostics.
- Update tests to prove warning-only spec/plan issues do not become artifact-depth blockers.
- Update Phase 10.20 follow-up boundary away from stage handoff obligation expansion.

## 6. Severity Mapping

Initial mapping:

```text
blocker:
  spec.downstream_guesswork.plan_would_rediscover_requirements
  plan.downstream_guesswork.tasks_or_execute_would_redesign
  tasks.parser.missing_validation_handoff
  tasks.parser.missing_validates_implementation_tasks
  tasks.failure_route.missing
  tasks.boundary.rollback_unit_torn
  tasks.plan_repair.design_guesswork_leaked_to_execute

warning:
  spec.too_thin.acceptance_evidence_missing
  spec.ambiguity.unrouted
  plan.too_thin.api_shape_not_decided
  plan.too_thin.sql_mapping_missing_join_keys
  plan.too_thin.validation_not_scenario_level
  plan.dense_but_shallow.code_facts_not_connected_to_decisions
  tasks.too_thin.work_unit_context_missing
  tasks.validation.expected_result_missing
  tasks.boundary.execution_slice_too_large

advisory:
  spec.too_thin.problem_reframing_missing
  spec.too_thin.domain_rules_missing
  plan.too_thin.current_implementation_facts_not_reasoned
```

This mapping is intentionally conservative. Future phases should demote more runtime checks into generation/review feedback when real flows show they are producing schema-shaped documents instead of better artifacts.

## 7. Acceptance Criteria

1. `ArtifactDepthIssue` carries severity.
2. Stage close only consumes artifact-depth blockers.
3. Existing issue codes remain stable for diagnostics.
4. Tests cover warning-only spec/plan diagnostics and blocker tasks diagnostics.
5. Phase 10.20 no longer points to heavier handoff-obligation expansion.
6. No removed lifecycle command surface is restored.

## 8. Follow-up

After P0, inspect the older hard-coded depth-signal checks in `stage-collaboration.ts`. Keep hard blockers only where they protect lifecycle coherence; move content-quality pressure into stage managers, reviewers, templates, and examples.

# Spec Stage

Spec stage turns the user request into an accepted `specs/<branch>/spec.md` V3 artifact. The artifact is an AI-ready PRD / Requirement Review Record, not a runtime contract dump and not a technical plan.

## Role in the lifecycle

```text
spec.md -> reduces requirement guesswork before plan.md starts
```

`spec.md` must confirm or route business meaning, scope, rules, acceptance, and ambiguity before plan stage. Runtime stores compact refs, hashes, and projections; the Markdown artifact carries the semantic substance.

## Runtime boundary

- Entry uses `SpecStageWorkOrderHandoff` from `sdd instructions spec --json`.
- `spec-manager` writes the final `specs/<branch>/spec.md` candidate.
- `scout`, `spec-reviewer`, and `spec-manager` side logs may exist under `.sdd/runs/<branch>/spec/`.
- Runtime close accepts only the final `spec.md` ref/hash plus close boundary facts.
- Subagent side evidence is not runtime primary truth.

## Agent model

### spec-manager

Owns spec-stage synthesis:

- capture the surface request;
- reframe the real problem;
- infer user intent from available context;
- classify ambiguity;
- delegate researchable uncertainty to `scout` when useful;
- request `spec-reviewer` pressure review when close readiness needs scrutiny;
- write final `specs/<branch>/spec.md` V3;
- ask the user only for blocking intent, boundary, tradeoff, or acceptance decisions.

### scout

Read-only evidence agent for knowable uncertainty:

- existing specs and docs;
- code and UI flows;
- historical behavior;
- authorized external references.

Scout must distinguish evidence, inference, safe assumption, remaining uncertainty, and user-owned decisions.

### spec-reviewer

Pressure-review agent for downstream usability:

- problem reframing quality;
- change delta sufficiency;
- domain rules and invariants;
- acceptance evidence readiness;
- ambiguity routing;
- plan/task leakage.

The reviewer cannot declare runtime acceptance.

## Artifact requirements

Final `spec.md` V3 must include:

1. `Problem Reframing / Intent Discovery`
2. `Change Delta`
3. `Scope`
4. `Requirements`
5. `Acceptance Criteria / Evidence Targets`
6. `Definitions / Rules`
7. `Planning Constraints / Signals`
8. `Open Questions / Ambiguity Ledger`
9. `Close Quality Evidence`

Depth requirement:

```text
user request -> reframed problem -> domain rule / scope boundary -> acceptance criterion -> evidence target
```

A spec is not close-ready if plan still needs to guess business intent, scope, domain rules, acceptance meaning, or user-facing success criteria.

Content quality is produced by `spec-manager`, `scout`, `spec-reviewer`, and the template examples. Runtime close should block only unsafe continuation, not merely a section that could be written more elegantly.

## Close quality evidence

Close evidence is a summary, not proof. The proof must exist in the artifact substance and reasoning chains.

Expected fields:

```md
- requirement_review_sufficient: `true | false`
- problem_reframed: `true | false`
- domain_rules_confirmed_or_routed: `true | false`
- acceptance_evidence_targets_defined: `true | false`
- ambiguity_routed: `true | false`
- downstream_business_guesswork_remaining: []
- ready_for_plan: `true | false`
```

## Non-goals

Spec stage must not:

- implement code;
- design technical solutions;
- decompose tasks;
- record validation results;
- write runtime gate metadata into `spec.md`;
- treat scout/review side logs as accepted runtime truth;
- silently advance to plan while blocking user decisions remain.

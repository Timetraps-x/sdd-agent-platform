# Phase 10.14 — Spec Stage Artifact Depth

## 1. Context

This phase upgrades the SDD spec stage from a contract-shaped starter document into an execution-bearing semantic artifact. The source research is `specs/rollback_0.3.0_20260608/stage-artifact-depth-research.md`.

The core principle is:

```text
spec.md reduces requirement guesswork before plan.md starts.
```

Runtime contract remains a guardrail for close and handoff. It must not become the target shape of `spec.md`. The accepted `spec.md` should behave like an AI-ready PRD / Requirement Review Record: it captures enough business meaning, scope, rules, acceptance, and ambiguity routing that plan stage does not need to rediscover or guess the requirement.

## 2. Problem Statement

Current spec stage can pass through structurally correct documents that are still too thin for planning. A thin spec may contain sections for intent, scope, requirements, acceptance criteria, and open questions, but still fail to answer load-bearing questions:

- What is the real problem behind the user request?
- Which behavior changes and which behavior stays unchanged?
- What are the domain rules, states, defaults, permissions, and invariants?
- What does success look like under normal, edge, and regression scenarios?
- Which unknowns are blocking user decisions, which are scoutable, and which are safe assumptions?

When those questions are not resolved or routed in `spec.md`, `plan.md` becomes a second requirements-discovery phase. That breaks the SDD chain.

## 3. Target Role

`spec.md` maps to traditional requirement clarification, PRD, requirement review, and acceptance definition.

The target artifact role is:

```text
spec.md = AI-ready PRD / Requirement Review Record
```

It must preserve content depth without leaking implementation design or task decomposition.

## 4. Stage Principles

### 4.0 Shared Non-negotiables

This phase inherits the shared artifact-depth mechanisms from `stage-artifact-depth-research.md`: Downstream Guesswork Check, Forward Confirmation Ledger, Uncertainty Routing, Reasoned Artifact Depth, and reviewer downstream usability review.

Non-negotiables:

1. Close quality evidence is a summary, not proof. The proof must exist in the artifact substance and reasoning chains.
2. Implementation must start from stage doctrine, agent behavior, and templates before close gate wiring.
3. Runtime contract remains a guardrail; it must not shape `spec.md` into a thin contract document.

### 4.1 Contract Is Guardrail, Not Artifact Goal

`contract: sdd-spec-doc-v3` should validate that a final artifact is closeable. It must not push `spec.md` into a thin contract payload.

### 4.2 Confirm What Can Be Confirmed

Spec stage should aggressively confirm business meaning, scope, rules, acceptance, and ambiguity before handoff. Unknowns must not be hidden inside vague text.

### 4.3 Reduce Downstream Guesswork

A spec is not close-ready if plan still needs to guess business intent, scope, domain rules, acceptance meaning, or user-facing success criteria.

### 4.4 Anti-流水账: Reasoned Spec Depth

A dense spec is still shallow if it only lists requested features. Every key requirement should follow a reasoning chain:

```text
user request -> reframed problem -> domain rule / scope boundary -> acceptance criterion -> evidence target
```

## 5. Artifact Substance Requirements

`spec.md` should carry the following minimum substance.

### 5.1 Problem Reframing / Intent Discovery

Required content:

- surface request;
- reframed problem;
- inferred real intent;
- observable success;
- why the reframing matters for downstream design.

Anti-patterns:

- restating the user request as the problem;
- writing generic background without explaining the real decision boundary;
- omitting observable success.

### 5.2 Change Delta

Required content:

- current behavior;
- target behavior;
- unchanged behavior;
- non-goals;
- compatibility or user-visible behavior constraints.

The delta must be explicit enough that plan stage does not need to infer what changed.

### 5.3 Domain Rules / Invariants

Required content:

- business terms and definitions;
- state meanings;
- defaulting rules;
- permission or visibility rules;
- data meaning and ownership;
- rule precedence when rules conflict;
- invariants that downstream stages must not violate.

### 5.4 Acceptance Criteria / Evidence Targets

Each acceptance criterion should connect to evidence:

```text
requirement -> acceptance criterion -> evidence target
```

Acceptance should include normal, edge, and regression scenarios where relevant. Evidence target can be API response, UI behavior, SQL check, test case, manual check, or runtime observation.

### 5.5 Ambiguity Ledger

Unknowns must be categorized:

- `blocking_user_decision`;
- `needs_scout`;
- `safe_assumption`;
- `defer_to_plan`;
- `defer_to_tasks`;
- `defer_to_execute_verification`;
- `non_goal`.

Prohibited vague routing:

- 后续看情况;
- 实现时决定;
- AI 根据实际情况处理;
- 视具体情况而定。

### 5.6 Forward Confirmation Ledger

`spec.md` should make forward confirmations explicit:

| Item | Confirmed at | Evidence / Basis | Downstream impact | If unresolved |
|---|---|---|---|---|
| Business rule | spec | user/source/scout | plan can design safely | route to user/scout |

This is not a contract table. It is a semantic trace that prevents hidden guessing.

## 6. Agent Model

### 6.1 spec-manager

Responsibilities:

- reframe the user request;
- identify requirement-level ambiguity;
- call scout for knowable uncertainty;
- synthesize final `spec.md`;
- route unresolved questions;
- preserve semantic depth without leaking technical plan or task decomposition.

Required output quality:

- every core requirement ties to intent, rule, boundary, or acceptance;
- unresolved unknowns are categorized;
- the document can be consumed by plan without redoing requirement discovery.

### 6.2 scout

Responsibilities:

- investigate knowable requirement-relevant evidence: existing specs, docs, code, UI flows, historical behavior, and authorized external sources;
- distinguish evidence, inference, and remaining uncertainty;
- avoid product decisions on behalf of the user.

Scout output should answer:

- what is observable now;
- what can be safely inferred;
- what remains a user decision.

### 6.3 spec-reviewer

The reviewer should move from format review to downstream usability review.

Review rubric:

- does plan still need to guess business intent?
- are domain rules and invariants explicit?
- are acceptance criteria evidence-ready?
- are unknowns routed correctly?
- does the spec leak plan/tasks implementation?
- is the spec a requirement review record or a feature checklist?

Possible outcomes:

- `PASS`;
- `PASS_WITH_MINOR_GAPS`;
- `TOO_THIN_FOR_PLAN`;
- `NEEDS_USER_DECISION`;
- `NEEDS_SCOUT_EVIDENCE`.

## 7. Runtime / Close Gate Direction

Spec close should continue to accept only canonical `specs/<branch>/spec.md` as runtime truth. Subagent side evidence must not become primary truth.

Add a spec artifact depth evaluation layer that checks:

- problem reframing is present and not a restatement;
- change delta has current / target / unchanged / non-goal;
- domain rules or explicit no-domain-impact evidence exists;
- acceptance criteria include evidence targets;
- ambiguity is categorized and routed;
- downstream business guesswork is empty or explicitly routed;
- close evidence declares requirement review sufficiency.

Suggested close quality evidence:

```md
- requirement_review_sufficient: `true | false`
- problem_reframed: `true | false`
- domain_rules_confirmed_or_routed: `true | false`
- acceptance_evidence_targets_defined: `true | false`
- ambiguity_routed: `true | false`
- downstream_business_guesswork_remaining: []
- ready_for_plan: `true | false`
```

## 8. Implementation Scope

### 8.1 Files to Update

Likely targets:

- `docs/stage/spec.md`
- `templates/spec-template.md`
- `agents/spec-manager.md`
- `agents/scout.md`
- `agents/spec-reviewer.md`
- `workflows/spec.yml`
- `commands/sdd-spec.md`
- `.claude/commands/sdd/spec.md`
- `packages/core/src/instructions.ts`
- `packages/core/src/stage-collaboration.ts`
- new depth module, likely `packages/core/src/sdd-docs/artifact-depth.ts`

### 8.2 Non-goals

This phase should not:

- add task decomposition to spec;
- add detailed technical design to spec;
- make scout side logs runtime primary truth;
- replace runtime contract;
- introduce a heavy PRD template for every low-risk change.

## 9. Tests and Validation

### 9.1 Golden Samples

Add fixtures:

```text
packages/core/test-fixtures/stage-artifacts/spec/good.md
packages/core/test-fixtures/stage-artifacts/spec/thin.md
packages/core/test-fixtures/stage-artifacts/spec/borderline.md
```

Expected behavior:

| Fixture | Expected |
|---|---|
| good | pass depth lint and close |
| thin | reject as `too-thin-for-plan` |
| borderline | reject or warn with actionable reasons |

### 9.2 Test Cases

Required cases:

- structurally valid spec without domain rules is rejected;
- acceptance criteria without evidence target are rejected;
- open questions without routing are rejected;
- implementation detail leakage is rejected or warned;
- high-density spec with reasoning chains passes.

Relevant tests:

- `packages/core/src/sdd-docs/artifact-depth.test.ts`
- `packages/core/src/stage-collaboration.test.ts`
- `packages/core/src/instructions.test.ts`
- `packages/cli/src/commands/cli-regression.test.ts`

## 10. Acceptance Criteria

This phase is complete when:

- spec stage docs define `spec.md` as AI-ready requirement review record;
- spec template carries requirement review sufficiency, not thin contract shape;
- spec-manager/scout/spec-reviewer contracts align with downstream guesswork reduction;
- spec close rejects thin but structurally valid specs;
- golden tests cover good/thin/borderline specs;
- real stage flow shows plan no longer needs to re-discover business intent, scope, domain rules, or acceptance meaning.

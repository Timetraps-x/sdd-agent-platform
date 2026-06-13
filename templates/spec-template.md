---
template: sdd-spec-template-v3
version: 3.0.0
contract: sdd-spec-doc-v3
owner: platform-assets/templates
readers:
  - spec-manager
  - spec-reviewer
  - plan-manager
  - tasks-manager
  - execute agents
---

# Spec: <feature-or-change-name>

Template prose may be localized by project `docs_language`; contract identifiers, metadata keys, IDs, commands, status values, and fenced block names remain stable/English.

`spec.md` is an AI-ready PRD / Requirement Review Record. Runtime contract is only a close guardrail; the document must reduce downstream requirement guesswork before `plan.md` starts.

Content quality comes from reasoning chains, not from filling every table cell. Use sections and tables as scaffolding; do not add runtime payloads, candidate handoff YAML, or implementation design to make the document look complete.

## 0. Metadata

- spec_id: `<spec-id>`
- branch: `<branch>`
- source_request: `<short user request>`
- status: `draft | review | approved`
- created_at: `<ISO-8601>`
- updated_at: `<ISO-8601>`

## 1. Problem Reframing / Intent Discovery

Required chain: user request -> reframed problem -> domain rule / scope boundary -> acceptance criterion -> evidence target.

Good: `The request asks for a report page, but the real problem is that operators cannot connect sales shipments to renewal risk in one place; scope excludes CRM follow-up workflow.`
Bad: `Build a sales report page with charts.`

- Surface request: `<what the user explicitly asked>`
- Reframed problem: `<the real requirement problem to solve>`
- Inferred real intent: `<why this matters for the user or workflow>`
- Observable success: `<what will be observably true when this is done>`
- Downstream impact: `<why plan can rely on this framing>`

## 2. Change Delta

### Current Behavior

Describe current user-visible or system behavior only as much as needed to understand this change.

### Target Behavior

Describe the target behavior in requirement terms, not implementation terms.

### Delta

State exactly what changes from current behavior to target behavior.

### Unchanged Behavior

List behavior that must remain true so downstream stages do not expand or regress scope.

### Non-goals

List explicitly out-of-scope outcomes, behaviors, or surfaces.

## 3. Scope

### In Scope

- `<included behavior/surface/user flow>`

### Out of Scope

- `<excluded behavior/surface/user flow>`

## 4. Requirements

| ID | Requirement | Priority | Source / Basis | Requirement Reasoning |
|---|---|---|---|---|
| REQ-1 | Requirement. | Must | user/request/spec/scout | `<fact or constraint -> why this requirement exists>` |

## 5. Acceptance Criteria / Evidence Targets

| ID | Acceptance | Covers | Evidence Target | What It Proves | Priority |
|---|---|---|---|---|---|
| AC-1 | Verifiable acceptance criterion. | REQ-1 | API/UI/SQL/test/manual evidence | `<why this proves the requirement>` | Must |

## 6. Definitions / Rules

Only include definitions or rules needed to prevent downstream misunderstanding.

| Item | Definition / Rule | Applies To | Precedence / Invariant |
|---|---|---|---|
| `<term-or-rule>` | `<definition-or-rule>` | `<requirement-or-scope>` | `<what downstream must not violate>` |

## 7. Planning Constraints / Signals

Only include constraints that affect plan-stage design choices. Do not include technical solutions, task breakdown, validation commands, or rollout plans.

| Signal | Why it matters | Required consideration for plan |
|---|---|---|
| `<signal-or-none>` | `<impact>` | `<constraint for plan>` |

## 8. Open Questions / Ambiguity Ledger

### Blocking User Decisions Before Plan

| ID | Question | Why it blocks | Owner |
|---|---|---|---|
| Q-1 | Question. | `<why plan cannot proceed>` | user |

### Researchable / Resolved by Scout

| ID | Question | Evidence / Resolution | Remaining Uncertainty |
|---|---|---|---|

### Safe Assumptions

| ID | Assumption | Basis | Impact if Wrong |
|---|---|---|---|

### Deferred to Plan / Tasks / Execute Verification

| ID | Question | Deferred To | Reason Deferred |
|---|---|---|---|

## 9. Close Quality Evidence

Close quality evidence is a summary, not proof. The proof must exist in the artifact substance and reasoning chains above.

- requirement_review_sufficient: `true | false`
- problem_reframed: `true | false`
- domain_rules_confirmed_or_routed: `true | false`
- acceptance_evidence_targets_defined: `true | false`
- ambiguity_routed: `true | false`
- downstream_business_guesswork_remaining: []
- ready_for_plan: `true | false`
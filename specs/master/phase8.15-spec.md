# Phase 8.15 Spec — Agent-Team Evidence / Proposal / LLM Advisor Substrate

## Goal

Make stage-internal agent-team work runtime-visible and authority-bounded: agents, subagents, teams, and LLM advisors may produce evidence, reviews, gaps, proposals, diagnostics, and advisory assessments, but they cannot decide lifecycle transitions.

## Requirements

- Define runtime contracts for `StageTeamSession`, `RoleAssignment`, `RoleResult`, `FanInEvidenceSet`, and LLM advisor assessments.
- `RoleResult` must be limited to non-final output kinds such as evidence, review, gap, proposal, diagnostic, and gate assessment.
- `RoleResult` must carry an authority ceiling and reject lifecycle transition fields such as `stage_passed`, `task_completed`, `sync_back_approved`, `ship_ready`, or `final_pass`.
- `FanInEvidenceSet` must be a gate input that references role results, durable gaps, proposal payloads, advisor assessments, and canonical evidence.
- LLM advisor assessments must be advisory and may cover evidence sufficiency, gap classification, semantic drift/writeback classification, risk escalation, and recovery suggestions.
- Lifecycle profiles must define explainable team shapes: direct profile defaults to no required team; compact/full/research/recover may activate stronger review/advisor roles.
- Status, doctor, and task evidence view must show stage team sessions, role results, advisor findings, proposals, and open gaps.

## Acceptance criteria

- AC-1: Role results containing lifecycle transition fields fail validation.
- AC-2: Agent/team/subagent records cannot become stage owner or workflow-gate final decider.
- AC-3: Fan-in evidence sets can reference role results, durable gaps, proposals, canonical evidence, and advisor assessments.
- AC-4: LLM advisor assessments are persisted as advisory and cannot override deterministic hard failures.
- AC-5: Status, doctor, and task evidence view expose team/advisor/gap/proposal state without treating it as final gate truth.
- AC-6: Direct/compact/full/research/recover lifecycle profiles have explainable team activation behavior.

## Out of scope

- Final workflow-gate decision synthesis.
- Validation wave execution.
- Autonomous multi-agent code writing workflow.
- Sync-back or semantic writeback apply.

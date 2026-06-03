# Phase 8.16 Spec — Hybrid Workflow Gate Runtime

## Goal

Create a hybrid workflow-gate runtime where deterministic hard checks enforce non-negotiable safety and compatibility, LLM advisor assessments provide semantic judgment, and runtime policy synthesis owns the final `WorkflowGateDecision`.

## Requirements

- Define `WorkflowGateEvidencePacket` as the frozen input shape for scope, documents, task contracts, runtime state, latest eligible selection, evidence, durable gaps, sync-back decisions, fan-in evidence, advisor assessments, and hard-check results.
- Implement deterministic hard checks for schema health, missing/stale docs, contract hash mismatch, blocked/failed/archived runs, latest eligible rejection, missing payloads, digest drift, missing required artifacts, validation failure, dependency blockers, authority violations, and sync-back decision divergence.
- Consume advisory assessments for evidence sufficiency, acceptance semantic coverage, scope drift, risk understatement, gap classification, semantic writeback classification, human decision card explanation, and recovery target suggestion.
- Synthesize `WorkflowGateDecision` with statuses PASS, WARN, BLOCKED, HUMAN_REQUIRED, and ADVISORY_ONLY.
- Enforce monotonic policy: hard BLOCKED cannot be overridden by LLM/advisor output; human approval cannot be satisfied by RoleResult; invalid or low-confidence advisor results escalate according to policy.
- Persist gate decisions with input hash, hard blocks, advisor summary, allowed/forbidden next actions, and `decided_by=runtime_policy`.
- Expose gate decisions through task evidence view, status, doctor, and downstream test/sync-back/ship consumers.

## Acceptance criteria

- AC-1: Hard blocks beat pass-like LLM/advisor recommendations.
- AC-2: Blocked, failed, archived, divergent, or strict-stale runs remain rejected despite advisor confidence.
- AC-3: Advisor high concern escalates to HUMAN_REQUIRED or BLOCKED according to policy.
- AC-4: Direct profile can run hard-check-only without advisor availability.
- AC-5: Human-required gates cannot be satisfied by RoleResult or subagent output.
- AC-6: `WorkflowGateDecision` persists final runtime policy decision with input hash, reasons, hard blocks, advisor summary, and allowed/forbidden next actions.

## Out of scope

- Validation wave runner implementation.
- Semantic writeback apply.
- Giving LLM or agent-team final decision authority.
- Changing specs document content.
- Phase 10 graph signals.

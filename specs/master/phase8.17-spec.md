# Phase 8.17 Spec — Validation / Test / Review Gate Separation

## Goal

Separate verification design, validation execution, evidence sufficiency review, and workflow-gate decisions so `/sdd:test` consumes `verify.md`, runs validation waves, maps evidence to acceptance refs, and calls workflow gates without authoring contracts or writing task runtime ledgers.

## Requirements

- Model `sdd test task` as a one-task validation wave wrapper.
- Add or enhance `sdd test wave` to validate multiple tasks based on validation wave declarations from `tasks.md` and `verify.md`.
- Define `ValidationWavePlan`, `ValidationWaveRun`, `ValidationEnvironmentSession`, and `AcceptanceEvidenceMap`.
- Support validation environment session reuse as a recorded orchestration/evidence-level session; first implementation does not need long-lived shell pooling.
- Map command outputs, artifacts, logs, screenshots, and related evidence back to task ids and acceptance refs.
- Use LLM evidence sufficiency assessment only as advisory input; runtime policy produces final judgment.
- Review gates must consume fan-in evidence, durable gaps, advisor assessments, validation wave runs, and gate evidence packets, then record final state through `WorkflowGateDecision`.
- Validation PASS is not task completion; completion/consolidation remains runtime/gate policy and later semantic writeback responsibility.

## Acceptance criteria

- AC-1: `/sdd:test` returns BLOCKED for missing or stale `verify.md` and does not silently generate it in normal full workflow.
- AC-2: Multiple tasks can run in one validation wave and share a validation environment session record.
- AC-3: Validation evidence maps to task ids and acceptance refs.
- AC-4: LLM sufficiency assessments may warn or escalate but cannot independently PASS a task.
- AC-5: Failed session reuse produces BLOCKED or explicit fallback, not fake evidence.
- AC-6: Review gates produce final status through `WorkflowGateDecision`.

## Out of scope

- Generating or refreshing `verify.md` as default `/sdd:test` behavior.
- Writing validation PASS into `tasks.md`.
- Restoring `/sdd:syncback` as normal UX.
- Letting advisor decide final PASS.
- Final migration of semantic writeback apply.

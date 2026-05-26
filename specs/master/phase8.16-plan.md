# Phase 8.16 Plan — Hybrid Workflow Gate Runtime

## Implementation strategy

1. Add `WorkflowGateEvidencePacket` construction from document state, latest eligible selection, task evidence, durable gaps, sync-back decisions, fan-in evidence, and advisor assessments.
2. Implement deterministic hard-check normalization with stable codes, severity, affected scope, and recovery guidance.
3. Add advisor result consumer that validates advisory payloads and converts concerns into typed policy inputs without granting final authority.
4. Implement runtime policy synthesizer for PASS/WARN/BLOCKED/HUMAN_REQUIRED/ADVISORY_ONLY.
5. Persist `WorkflowGateDecision` in SQLite with input hash and selected evidence references.
6. Wire gate decisions into task evidence view, status, doctor, test runtime, sync-back readiness, and ship readiness.
7. Add regression coverage for hard-block monotonicity and advisor escalation.

## Likely files

- `packages/core/src/workflow-gate/evidence-packet.ts`
- `packages/core/src/workflow-gate/hard-checks.ts`
- `packages/core/src/workflow-gate/policy.ts`
- `packages/core/src/workflow-gate/types.ts`
- `packages/core/src/storage/runtime-store.ts`
- `packages/core/src/run-state/task-evidence.ts`
- `packages/core/src/verification/test-runtime.ts`
- `packages/core/src/sync-back/inspect.ts`
- `packages/core/src/ship/ship.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/commands/cli-regression.test.ts`

## Compatibility strategy

- Existing gate-like outputs remain readable, but new `WorkflowGateDecision` is the final runtime decision source.
- Keep deterministic hard checks usable without advisor records.
- Treat advisor payload parse/validation failures as policy inputs, not runtime crashes where possible.
- Preserve low-level diagnostic commands while making their readiness wording consume gate decisions.

## Validation plan

- Unit tests for hard-check normalization and policy synthesis.
- Runtime-store tests for decision persistence and input hash stability.
- Test/sync-back/ship regressions for consuming `WorkflowGateDecision` instead of ad hoc checks.
- CLI regression for human-readable and JSON gate output.

# Phase 8.15 Plan — Agent-Team Evidence / Proposal / LLM Advisor Substrate

## Implementation strategy

1. Add runtime schema and TypeScript contracts for stage team sessions, role assignments, role results, fan-in evidence sets, and advisor assessments.
2. Extend command-team runtime profiles so lifecycle profiles can explain which roles are required, optional, skipped, or advisory.
3. Add role-result validation that rejects lifecycle authority fields and records authority ceilings.
4. Add fan-in evidence set builders that gather accepted role results, durable gaps, canonical evidence, proposals, and advisor assessments without deciding PASS/BLOCKED.
5. Add LLM advisor payload contracts and storage as advisory records only.
6. Wire task evidence view, status, and doctor to display agent-team/advisor state.

## Likely files

- `packages/core/src/registries/command-team-runtime.ts`
- `packages/core/src/execution/agent-execution-records.ts`
- `packages/core/src/execution/stage-team-runtime.ts`
- `packages/core/src/storage/runtime-store.ts`
- `packages/core/src/run-state/task-evidence.ts`
- `packages/core/src/status/project-status.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/commands/cli-regression.test.ts`

## Compatibility strategy

- Preserve existing Phase 7.7 command-scoped team runtime metadata and use it as seed configuration.
- Existing agent/team runtime records remain readable; new stage-team records are additive and more explicit.
- Direct profile must not regress simple flows by requiring multi-agent review.
- Advisor records must remain optional and advisory-only so workflows work without LLM advisor availability.

## Validation plan

- Contract tests for role result authority validation.
- Runtime-store tests for stage team session, role result, fan-in evidence, and advisor assessment persistence.
- Task evidence/status/doctor tests for visibility.
- CLI regression for compact output and JSON shape.

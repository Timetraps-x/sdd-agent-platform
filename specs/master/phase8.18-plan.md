# Phase 8.18 Plan — Workflow UX Consolidation, Migration, and Phase 10 Readiness

## Implementation strategy

1. Update normal workflow help, instructions, generated slash entries, status next-intent, and docs to use the consolidated post-8.12 flow.
2. Move sync-back/verifies/verify low-level commands into diagnostic/recovery/compatibility documentation and CLI help grouping.
3. Add migration/doctor checks for old verify/tasks contracts, old sync-back state summaries, old proposal payloads, legacy sidecars, old managed projections, and runtime schema mismatch.
4. Add real-case validation matrix covering direct-safe, full SDD, validation waves, blocked selector, formatting-only drift, semantic stale, advisor escalation, hard-fail monotonicity, old sync-back replay, and durable gaps.
5. Update Phase 10 handoff/readiness text so code graph signals are optional advisory inputs only.
6. Run Phase 8.3-8.12 baseline regressions plus new post-8.13 validations.

## Likely files

- `packages/core/src/ai-tools.ts`
- `packages/core/src/instructions.ts`
- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/core/src/sync-back/inspect.ts`
- `packages/core/src/sync-back/apply.ts`
- `packages/core/src/verification/test-runtime.ts`
- `packages/cli/src/help.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/commands/cli-regression.test.ts`
- `.claude/skills/sdd/SKILL.md`
- `.claude/commands/sdd/*.md`
- `README.md`
- `docs/user-guide.md`
- `docs/ai-readme.md`
- `docs/architecture/command-information-architecture.md`
- `docs/architecture/sdd-agent-platform-architecture.md`
- `specs/master/phase10-spec.md`

## Compatibility strategy

- Preserve low-level command behavior and explicit recovery commands for old projects.
- Use doctor/status/explain wording to distinguish imported legacy state from authoritative current gate truth.
- Remove or mark obsolete old managed `/sdd:sync-back` projection through update/drift checks.
- Do not promote legacy sidecars or old sync-back summaries to authoritative PASS without current gate validation.

## Validation plan

- CLI regression for help grouping and generated entry projection.
- Doctor/migration tests for legacy state and schema mismatch diagnostics.
- Real-case E2E matrix in installed/temp projects.
- Phase 8.3-8.12 targeted regression suite plus post-8.13 targeted tests.
- Typecheck and full test suite if feasible after targeted validation is green.

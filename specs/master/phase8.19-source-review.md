# Phase 8.19 Source Review Notes

## Findings

- `/sdd:tasks` is currently instruction-driven for normal authoring; CLI `sdd tasks` is mostly read/inspect/format/list/route/gaps.
- `verify.md` has a deterministic writer in `packages/core/src/verification/verify-contract.ts`.
- `task-parser.ts` enforces only part of the richer task contract.
- `document-hashes.ts` already treats some wave/gate fields as semantic contract inputs, but parser/runtime do not fully expose or consume them.
- `/sdd:do` records runtime state and evidence but does not fully enforce dependency/status/affected-file/verify-before-next readiness from one unified preflight.
- `/sdd:test` gates on verify freshness but executes command/evidence logic mostly from `tasks.md.validation`.
- `sdd test wave` exists, but current behavior is sequential task-loop orchestration under a shared wave/session, not a declaration-driven batch plan.

## Implications

- Phase 8.19 should not redesign everything around new command surfaces first; it should converge the existing parser, verify contract, resolver, and validation-wave runtime.
- The first user-visible improvement should be next-intent behavior: keep doing safe tasks until a batch/wave validation boundary is reached.
- Batch validation should be modeled by contract first, then progressively consumed by `/sdd:test`.
- Repair should remain deferred to avoid turning this phase into a large workflow OS.

## High-priority source touchpoints

- `packages/core/src/sdd-docs/task-parser.ts`
- `packages/core/src/sdd-docs/document-hashes.ts`
- `packages/core/src/verification/verify-contract.ts`
- `packages/core/src/verification/validation-wave.ts`
- `packages/core/src/verification/test-runtime.ts`
- `packages/core/src/verification/single-task-loop.ts`
- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/workflow-state/dependencies.ts`
- `packages/core/src/run-state/model.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/commands/test.ts`
- `.claude/commands/sdd/tasks.md`
- `.claude/commands/sdd/do.md`
- `.claude/commands/sdd/test.md`

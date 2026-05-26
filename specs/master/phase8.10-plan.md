# Phase 8.10 Plan — Workflow UX and AI Host Adapter Contract

## Implementation strategy

1. Introduce host-neutral workflow intent fields in core status/next outputs.
2. Keep canonical CLI commands as stable executable instructions.
3. Extend host adapter contract for projection, unsupported behavior, permission projection, evidence return, provenance, and forbidden authority.
4. Normalize exit-code semantics: inspection/navigation exit 0 on successful inspection; gate/execution commands remain non-zero on blocked/fail.
5. Update renderers to consistently show result, Why, Next, and evidence/gap hints.

## Likely files

- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/status/project-status.ts`
- `packages/core/src/router/agent-runtime.ts`
- `packages/core/src/registries/agent-runtime-static.ts`
- `packages/cli/src/commands/status.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/renderers/issues.ts`
- `packages/cli/src/commands/sync-back.ts`
- `packages/cli/src/commands/cli-regression.test.ts`

## Research checkpoints

Codex and OpenCode projection details must be researched before being marked active. Without evidence, represent them as unsupported/future adapters with explicit reason.

## Validation plan

- CLI regression for `sdd status` missing plan/tasks exit 0
- CLI regression for `sdd test task` and `sdd ship --dry-run` remaining non-zero on gate block
- adapter contract validation tests

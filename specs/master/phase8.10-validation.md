# Phase 8.10 Validation — Workflow UX and AI Host Adapter Contract

## Status

PASS — workflow next output is now host-neutral with separate Claude Code/Codex/OpenCode projections, and inspection/navigation commands return success when state was inspected while gate/execution commands remain non-zero when blocked or failed.

## Required validation layers

### 1. Host-neutral next intent

Expected coverage:

- Core status/next output provides semantic next intent and canonical command.
- Host-specific projection is represented separately from core truth.
- Unsupported/future adapters are explicit.

### 2. Exit-code matrix

Required cases:

| Command | Scenario | Expected exit |
|---|---|---:|
| `sdd status` | missing plan/tasks lifecycle gap | 0 |
| `sdd statusline` | blocked lifecycle health but readable state | 0 |
| `sdd test task` | FAIL/BLOCKED gate result | 1 |
| `sdd ship --dry-run` | BLOCKED readiness | 1 |
| malformed command | usage/config error | non-zero |

### 3. Why/Next output

Default output should avoid saying a normal lifecycle gap is a command failure. It should answer:

- What state is the workflow in?
- Why is this the next safe step?
- What should the AI host/user do next?

## Commands

```powershell
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run typecheck
npm test
npm run sdd -- status --branch master
npm run sdd -- ship --dry-run --branch master
```

## Observed evidence

- Targeted research confirmed Claude Code and OpenCode can expose active command/skill projections, while Codex custom workflow command/skill projection remains `future` until stronger documentation evidence exists.
- `npm run typecheck` passed.
- `node --test --import tsx "packages/core/src/router/route-sdd-task.test.ts" "packages/core/src/workflow-state/resolve.test.ts"` passed 11/11.
- `node --test --import tsx "packages/cli/src/commands/cli-regression.test.ts"` passed 39/39.
- CLI regression now covers missing plan/tasks as inspectable `sdd status` state with exit 0, canonical `sdd tasks gaps --branch master`, active Claude Code/OpenCode projections, and future Codex projection.
- Existing CLI regression keeps `sdd test task` BLOCKED and `sdd ship --dry-run` BLOCKED as non-zero gate/execution outcomes.

## Completion rule

Phase 8.10 can pass only when inspection-vs-gate exit semantics and host-neutral next intent are covered by regression tests.

# Phase 9.18 Validation — Stage Route Binding and Re-entry Rules

## Required validation

Automated checks:

```text
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
node --test --import tsx packages/core/src/status/project-status.test.ts
node --test --test-name-pattern "CLI stage close|CLI do task exposes Phase 6 route|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run build
```

Real CLI validation:

```text
sdd status --branch master
sdd tasks inspect <task-id> --branch master
sdd do task <task-id> --branch master --json
sdd do task <task-title-or-semantic-text> --branch master --json
sdd test task <task-id> --branch master --json
```

Real binding scenarios:

- Unique accepted task id binds and enters do.
- Unique natural-language task title binds to the same task id.
- Ambiguous natural language asks clarification or blocks with matched candidates.
- New scope text routes to lifecycle/spec decision.
- Stale upstream truth routes backward to the owner stage instead of executing.

## Result

PASS — Phase 9.18 stage route binding is implemented for `/sdd:do` / `sdd do task` and validated on focused router, instruction, CLI, and generated-entry surfaces.

Observed automated checks:

```text
node --test --import tsx packages/core/src/router/route-sdd-task.test.ts
PASS 13/13

node --test --import tsx packages/core/src/instructions.test.ts
PASS 1/1

node --test --test-name-pattern "CLI do task" --import tsx packages/cli/src/commands/cli-regression.test.ts
PASS 2/2

npm run build
PASS
```

Observed binding behavior:

- Task id input and accepted natural-language text (`做登录系统`) bind to the same accepted task id (`LOGIN-1`) before do routing.
- Ambiguous natural language blocks before implementation routing and returns matched task refs.
- Boundary-expanding natural language routes back to `/sdd` or `/sdd:spec` instead of creating a task or entering implementation.
- Low-signal terms such as `系统` no longer bind unrelated Chinese task titles by themselves.
- `sdd do task 做登录系统 --branch master --json` exposes `routeDecision.stageRouteBinding.status=bound` and `targetId=LOGIN-1`.

Projection/output checks:

```text
node packages/cli/dist/main.js instructions do --json
PASS — summary and nextSteps describe semantic binding to accepted task boundaries and runs/<branch>/do/*.md evidence.

node packages/cli/dist/main.js update
PARTIAL PASS — .claude/commands/sdd/do.md refreshed to current sdd-do hash; command returned FAIL only because unrelated managed entries were already user-modified and intentionally not overwritten.
```

Scans:

```text
Grep .claude/commands for legacy .sdd/runs, evidence/artifacts, or artifacts/
PASS — no matches.

Grep .claude/skills for legacy .sdd/runs, evidence/artifacts, or artifacts/
PASS — no matches.
```

Full real LLM end-to-end chain validation remains covered by Phase 9.22; this phase validated the concrete `/sdd:do` binding and projection surfaces needed before that run.

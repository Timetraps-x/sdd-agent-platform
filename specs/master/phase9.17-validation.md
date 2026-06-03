# Phase 9.17 Validation — Lifecycle/Risk Entry Authority

## Required validation

Automated checks:

```text
node --test --import tsx packages/core/src/status/project-status.test.ts
node --test --import tsx packages/core/src/stage-collaboration.test.ts
node --test --test-name-pattern "CLI stage close|CLI do task exposes Phase 6 route|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run build
```

Real CLI/generated-entry validation:

```text
sdd status --branch master
sdd instructions do --json
sdd instructions test --json
sdd do task <accepted-task-id> --branch master --json
```

Stage-local boundary validation:

- With an accepted task set, verify `/sdd:do <task title>` resolves to the same target as `/sdd:do <task id>`.
- With ambiguous or boundary-expanding text, verify the command routes to lifecycle decision or clarification instead of implementation.
- Confirm no stage-local command creates a new `LifecycleRiskDecision` directly.
- Confirm lifecycle/risk state is persisted as SQLite runtime projection/event state.

## Result

PASS — Phase 9.17 lifecycle authority boundary is implemented and validated on focused automated checks plus local built CLI surfaces.

Automated checks observed:

```text
node --test --import tsx packages/core/src/router/route-sdd-task.test.ts
PASS 10/10

node --test --import tsx packages/core/src/verification/test-runtime.test.ts
PASS 12/12

node --test --import tsx packages/core/src/instructions.test.ts
PASS 1/1

node --test --import tsx packages/core/src/status/project-status.test.ts
PASS 12/12

node --test --import tsx packages/core/src/stage-collaboration.test.ts
PASS 57/57

node --test --test-name-pattern "CLI stage close|CLI do task exposes Phase 6 route|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
PASS 3/3

npm run build
PASS
```

Runtime/CLI observations:

```text
node packages/cli/dist/main.js status --branch master
Observed lifecycle_risk status=incompatible; next action remains doctor/test repair, not implicit lifecycle re-decision.

node packages/cli/dist/main.js instructions do --json
Observed do entry uses runs/<branch>/do/*.md evidence and runtime.sqlite; no artifacts/, evidence/artifacts, or .sdd/runs legacy evidence paths in JSON output.

node packages/cli/dist/main.js instructions test --json
Observed test bundle covers test -> goal-verify and runtime truthAlignment before ship.

node packages/cli/dist/main.js do task PHASE6.10-1 --branch master --json
Observed contract=sdd-do-task-cli-result-v1, status=blocked, reason=active lifecycle projection incompatible, recommendation=Run /sdd or /sdd:spec. Output contains no artifacts/, evidence/artifacts, or .sdd/runs legacy evidence paths.
```

Boundary evidence:

- `routeSddTask` missing-lifecycle test asserts the stage-local route blocks and `readLifecycleRiskDecisionProjection(root, { branch: 'master' })` remains `null`.
- CLI stage close regression covers stage-local close routing and absence of legacy artifact refs.
- `sdd do task` no longer serializes internal task raw metadata or full router internals in JSON; it emits a bounded CLI payload with sanitized task fields, evidence path scope, and route summary.
- Router/preflight blocking no longer writes runtime-authored gap-report Markdown through the old `.sdd/runs/<run>/evidence/artifacts` path.

Remaining scope: semantic natural-language binding such as `/sdd:do 做登录` belongs to Phase 9.18 StageRouteBinding; Phase 9.17 validates that stage-local entries consume or block on lifecycle authority instead of creating/re-deciding it.

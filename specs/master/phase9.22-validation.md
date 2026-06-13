# Phase 9.22 Validation — Phase 9 Target Effects and Real Validation Matrix

## Required validation

Automated support checks:

```text
node --test --import tsx packages/core/src/instructions.test.ts
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
node --test --import tsx packages/core/src/status/project-status.test.ts
node --test --import tsx packages/core/src/stage-collaboration.test.ts
node --test --test-name-pattern "CLI stage close|CLI do task exposes Phase 6 route|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run build
```

Real validation surfaces:

```text
npm pack --dry-run --json
npm pack
npm install -g <packed tarball>
sdd init --ai claude-code --json
sdd status --branch master
sdd instructions spec --json
sdd instructions tasks --json
sdd instructions do --json
sdd instructions test --json
sdd instructions ship --json
```

Scenario matrix:

| Scenario | Required output |
|---|---|
| Clean 8-stage happy path | `ship_ready`; no active sync-back stage |
| Semantic do binding | task id and accepted task title resolve to same task boundary |
| Ambiguous stage input | clarification/block/route; no implementation |
| Lifecycle re-decision | lifecycle decision updated only through `/sdd` or `/sdd:spec` |
| Docs-only reconciliation | accepted evidence preserved after owner-stage doc catch-up |
| Code-gap partial rerun | affected do/test frontier reruns append-only; unaffected evidence preserved |
| Stale evidence gate | status/ship blocks with stale refs and selection reasons |
| Replay immutability | repeated close/status produces Markdown hash diff count `0` |

## Result

PASS — Phase 9.22 real validation matrix completed against installed CLI and real LLM-style stage-manager/agent-authored Markdown evidence.

Automated support checks executed on 2026-06-01:

```text
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
  PASS 21/21
node --test --import tsx packages/core/src/instructions.test.ts
  PASS 1/1
node --test --import tsx packages/core/src/status/project-status.test.ts
  PASS 14/14
node --test --import tsx packages/core/src/stage-collaboration.test.ts
  PASS 57/57
node --test --test-name-pattern "CLI stage close|CLI do task exposes Phase 6 route|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
  PASS 3/3
npm run build
  PASS
```

Real installed-CLI validation executed from:

```text
C:\Users\inshn\AppData\Local\Temp\sdd-phase922-real-20260601-005912-566695\npm-prefix\sdd.cmd
```

Observed scenario results:

| Scenario | Result | Evidence |
|---|---|---|
| Clean 8-stage happy path | PASS | Installed CLI closed `spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship`; final `ship close` returned `health=ship_ready`; repeated close produced `MARKDOWN_DIFF_COUNT=0`. |
| Semantic do binding | PASS | `sdd do task T1 --branch master --json` and `sdd do task 做登录系统 --branch master --json` both resolved to task `T1`; evidence surface reported `agent-authored runs/<branch>/do/*.md evidence; runtime writes runtime.sqlite only`. |
| Ambiguous stage input | PASS | `sdd do task 登录 --branch master --json` blocked because the text matched both `T1` and `T2`; no implementation was executed. |
| Lifecycle re-decision boundary | PASS | Stage-local `plan close` with missing runtime lifecycle projection blocked and instructed the user to run `/sdd` or `/sdd:spec`; stage-local entries did not create/re-decide lifecycle risk. |
| Docs-only reconciliation | PASS | After mutating `specs/master/tasks.md`, status routed to `sdd tasks close --branch master --compact-json` with `truthReconciliation=documentation_catchup:tasks:tasks`; accepted evidence was preserved. |
| Code-gap partial rerun | PASS | Goal-verify v2 declared material `implementation_mismatch` owned by `do`; status routed `do -> test close -> test close --target goal-verify -> ship close`; do/test/goal-verify evidence was append-only (`implementation-v2.md`, `validation-v2.md`, `goal-verification-v3.md`), and unaffected stages were not rerun. |
| Stale evidence gate | PASS | Mutating accepted goal-verify evidence made status route to `sdd test close --branch master --target goal-verify --compact-json`; direct `ship close` rejected stale truthAlignment accepted reality refs. |
| Replay immutability | PASS | Repeated `ship close` plus `status` in the code-gap scenario produced `MARKDOWN_DIFF_COUNT=0`. |

Forbidden legacy surface scan:

```text
FORBIDDEN_MATCH_COUNT=0
Scanned outputs did not contain sync-back, .sdd/runs, evidence/artifacts, or artifacts/*.md happy-path semantics.
```

Implementation note from validation: material code-gap routing initially stayed on `test close` after a real test stage close because resolver frontier completion read only synthetic `RunState.phase`. The fix now reads the real Phase 9 test adjudication projection (`phase9_6_test_collaboration_adjudication`) and advances status to `sdd test close --branch <branch> --target goal-verify --compact-json` after accepted post-truth test evidence.

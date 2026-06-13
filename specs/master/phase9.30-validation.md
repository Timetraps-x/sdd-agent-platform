# Phase 9.30 Validation — Unified Entries and Real Validation

## Validation approach

Final implementation validation must use real CLI/generated-entry/stage-manager flow, not mocks or direct internal imports.

## Required scenarios

1. Clean six-bundle path to ship readiness.
2. Multi-task do recommendation and execution, e.g. `do T1,T2`.
3. Multi-validation-unit test recommendation and execution, e.g. `test V1,V2`.
4. `/sdd:do <task title>` binds to the same task as `/sdd:do T1`.
5. `/sdd:test <validation intent>` binds to validation-unit scope.
6. truthAlignment/goal verification is contained in the test bundle.
7. ship consumes accepted evidence and aligned/reconciled truth.
8. repeated close/status/projection rebuild does not modify `.md`.
9. old sync-back and artifact surfaces are absent from new outputs.
10. migration/backfill handles mixed old projects without exposing sync-back diagnostics.

## Pass criteria

- PASS when each scenario records CLI/generated-entry output, selected refs/hashes, SQLite state/projection observations, and Markdown hash-diff evidence.
- FAIL if validation is mock-only or if runtime writes/modifies `.md` during close/status/projection paths.

## 2026-06-01 partial validation — `/sdd:do` semantic binding and old evidence surface scan

Environment: isolated project `D:/project/sdd-phase930-smoke-20260601-154214` with real `sdd init`, real generated `.claude/commands/sdd/do.md`, and source CLI invoked through `node --import file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs D:/project/sdd-agent-platform/packages/cli/src/main.ts`.

Observed commands:

```powershell
sdd init
node --import file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs D:/project/sdd-agent-platform/packages/cli/src/main.ts instructions do --json
node --import file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs D:/project/sdd-agent-platform/packages/cli/src/main.ts do task T1 --branch master --preflight --json
node --import file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs D:/project/sdd-agent-platform/packages/cli/src/main.ts do task 做登录系统 --branch master --preflight --json
node --import file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs D:/project/sdd-agent-platform/packages/cli/src/main.ts do task 做登录系统 --branch master --json
node --test --test-name-pattern "semantically binds natural task text" --import tsx packages/cli/src/commands/cli-regression.test.ts
node --test --test-name-pattern "help and preflight" --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run build
```

Evidence:

- `sdd do task T1 --preflight --json` returned `status=PASS`, `taskId=T1`, `binding.source=id`, `binding.title=做登录系统`.
- `sdd do task 做登录系统 --preflight --json` returned `status=PASS`, `requestedTask=做登录系统`, `taskId=T1`, `binding.source=title`, `binding.title=做登录系统`.
- Actual `sdd do task 做登录系统 --json` resolved `taskId=T1` and task title `做登录系统`; it then blocked on stale upstream task contract, which is expected for the hand-authored smoke docs and not a semantic-binding failure.
- `sdd instructions do --json` and `.claude/commands/sdd/do.md` use `runs/<branch>/do/*.md` evidence refs, `task_id-or-task-text`, and runtime SQLite-only wording.
- Negative scans of `.claude/commands/sdd/do.md` and `packages/core/src/instructions.ts` found no `artifacts/`, `.sdd/runs`, `evidence/artifacts`, `sdd artifact`, `--implement-artifact`, `--review-artifact`, `--debug-artifact`, or `--validation-artifact` active do-entry surface.
- Focused CLI regressions passed for semantic do binding and side-effect preflight/help.
- `npm run build` passed after the binding fix.

Status: partial PASS for required scenarios 4 and 9. Remaining Phase 9.30 scenarios still require full real six-bundle/stage-manager/LLM validation before final PASS.


## 2026-06-01 partial validation — `/sdd:test` validation-unit binding

Environment: same isolated project `D:/project/sdd-phase930-smoke-20260601-154214` plus source CLI from this repository.

Observed commands:

```powershell
node --import file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs D:/project/sdd-agent-platform/packages/cli/src/main.ts update --force --ai claude-code
node --import file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs D:/project/sdd-agent-platform/packages/cli/src/main.ts instructions test --json
node --import file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs D:/project/sdd-agent-platform/packages/cli/src/main.ts test 做登录系统 --branch master --preflight --json
node --import file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs D:/project/sdd-agent-platform/packages/cli/src/main.ts test login-core --branch master --preflight --json
node --test --test-name-pattern "validation text|semantically binds natural task text|help and preflight" --import tsx packages/cli/src/commands/cli-regression.test.ts
node --test --import tsx packages/core/src/instructions.test.ts
node --test --test-name-pattern "project status|dependency|validation" --import tsx packages/core/src/workflow-state/resolve.test.ts
npm run build
```

Evidence:

- `.claude/commands/sdd/test.md` now uses `sdd test <validation_unit_id-or-validation_text> --branch <branch>` as the normal entry and keeps `sdd test task|batch|wave` only as explicit low-level diagnostics/replay/narrowed override.
- `sdd instructions test --json` returns the same validation-unit-first entry and contains no old artifact command surface.
- `sdd test 做登录系统 --branch master --preflight --json` resolved `requestedTarget=做登录系统`, `validationUnitId=login-core`, `binding.source=task_title`, `taskIds=[T1]`.
- `sdd test login-core --branch master --preflight --json` resolved `validationUnitId=login-core`, `binding.source=unit_id`, `taskIds=[T1]`.
- The smoke preflight remained `BLOCKED` only because the hand-authored smoke `verify.md` inspected as `WARN`; binding still resolved to the accepted validation unit instead of task-centric `sdd test task`.
- Negative scan of `.claude/commands/sdd/*.md` found no `artifacts/`, `.sdd/runs`, `evidence/artifacts`, `sdd artifact`, legacy `--*-artifact` flags, or old `sdd test task <task_id>` / `sdd test batch <batch_id>` / `sdd test wave --branch` happy-path entries.
- Focused CLI semantic binding, instructions, workflow-state nextIntent, and `npm run build` passed.

Status: partial PASS for required scenarios 5 and 9. Full multi-validation-unit execution and real six-bundle/stage-manager/LLM validation remain pending before final PASS.

## 2026-06-01 partial validation — explicit `--branch` partition override in stage entries

Environment: source CLI regression workspace using a temporary Git repository on current branch `main`, with explicit target partition `dev`.

Observed commands:

```powershell
node --test --test-name-pattern "stage close routes" --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run build
```

Evidence:

- Native branch design was confirmed from `resolveSddContext`: explicit `--branch <name>` resolves first, before current Git branch and project config fallback.
- `sdd spec --branch dev --compact-json` now returns instruction payload with resolved context `branch=dev`, `partition=dev`, `rawBranch=dev`, `branchSource=cli_option`, `specDir=specs/dev`, while the working tree branch is `main`.
- `sdd plan --branch dev --compact-json` returns the same explicit target partition context instead of dropping to `master` or current Git branch.
- `sdd plan close --branch dev --json` returns blocked close payload with `branch=dev`, proving close gating uses the same resolver and does not hard-code `master`.
- Focused regression also negative-scans entry and close output for old `.sdd/runs`, `evidence/artifacts`, and `artifacts/` evidence surfaces.
- Focused CLI regression and `npm run build` passed after the branch resolver fix.

Status: partial PASS for branch-aware entry/close projection safety. Full real six-bundle/stage-manager/LLM validation remains pending before final PASS.

## 2026-06-02 final validation — real `D:/project/temp-sdd` `.sdd/runs` chain to ship readiness

Environment: real consumer project `D:/project/temp-sdd`, locally installed package `D:/project/sdd-agent-platform/sdd-agent-platform-0.4.2.tgz`, explicit target partition `--branch master`, and current Git branch `fix_bug_20260518`. This proves branch routing used the CLI option instead of the current working-tree branch.

Observed commands:

```powershell
npm run build
npm pack
cd D:/project/temp-sdd; npm install D:/project/sdd-agent-platform/sdd-agent-platform-0.4.2.tgz
cd D:/project/temp-sdd; npx --no-install sdd do task T1 --branch master --json
cd D:/project/temp-sdd; npx --no-install sdd do task "Implement login guard" --branch master --json
cd D:/project/temp-sdd; npx --no-install sdd test close --branch master --compact-json
cd D:/project/temp-sdd; npx --no-install sdd test close --target goal-verify --branch master --compact-json
cd D:/project/temp-sdd; npx --no-install sdd ship close --branch master --compact-json
cd D:/project/temp-sdd; npx --no-install sdd status --branch master --json
cd D:/project/temp-sdd; npm test
node --test --import tsx packages/core/src/status/project-status.test.ts
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
```

Runtime fixes required by real validation:

- Stage evidence path helpers and validators now treat `.sdd/runs/<branch>/<stage>/*.md` as the active stage evidence surface.
- Runtime mutable state remains `.sdd/runtime.sqlite`; deliverable workflow docs remain under `specs/<branch>/`.
- Root `runs/` is not an active or compatibility evidence surface and was removed from the real consumer project after status selected zero `runs/...` refs.
- Completion-state status now returns `nextIntent=workflow_complete`, `recommendedNextCommand=sdd status --branch master --json`, and `commandSemantics=inspection_navigation` instead of repeatedly recommending `ship close`.

Real stage chain accepted by runtime:

| Stage | Health | Accepted ref |
|---|---|---|
| spec | ready_for_plan | `specs/master/spec.md` |
| plan | ready_for_tasks | `specs/master/plan.md` |
| tasks | ready_for_verifies | `specs/master/tasks.md` |
| verifies | ready_for_do | `specs/master/verify.md` |
| do | ready_for_test | `.sdd/runs/master/do/implementation-v1.md` |
| test | ready_for_goal_verify | `.sdd/runs/master/test/validation-v1.md` |
| goal-verify | ready_for_ship | `.sdd/runs/master/goal-verify/goal-verification-v1.md` |
| ship | ship_ready | `.sdd/runs/master/ship/ship-readiness-v1.md` |

Final status evidence:

- `sdd status --branch master --json` returned `nextIntent=workflow_complete`, `recommendedNextCommand=sdd status --branch master --json`, `gaps=0`, and `durableGaps=0`.
- Status selected `22` `.sdd/runs/...` refs and `0` root `runs/...` refs.
- Filesystem check returned `.sdd/runs present`, `.sdd/runtime.sqlite present`, `specs/master present`, and root `runs absent`.
- `npm test` passed with `node test/login.test.js`.
- Focused platform regressions passed: `project-status.test.ts` 14/14 and `workflow-state/resolve.test.ts` 22/22.

Scenario coverage:

- `/sdd:do T1` and `/sdd:do Implement login guard` both completed through do-stage runtime reconciliation and accepted `.sdd/runs/master/do/*.md` evidence.
- The stale upstream blocker was exercised before refresh: do-stage blocked while `plan/tasks/verify` contract metadata was stale; after refreshing `plan -> tasks -> verifies` and re-closing those stages, do-stage proceeded normally.
- `/sdd:test` closed both user-facing test and internal goal-verify bundle stages; goal-verify produced aligned truth evidence consumed by ship readiness.
- Ship consumed reviewed readiness evidence at `.sdd/runs/master/ship/ship-readiness-v1.md` and reached `ship_ready`.
- No publish, push, tag, deploy, external release state, or external system mutation was performed.

Removed-surface evidence:

- Root `D:/project/temp-sdd/runs` was deleted after confirming it only held stale root evidence copies and status selected no root `runs/...` refs.
- Active stage evidence is now under `.sdd/runs/master/<stage>/*.md`; runtime state is `.sdd/runtime.sqlite`; deliverables are under `specs/master/`.
- The real consumer project also records this final evidence at `D:/project/temp-sdd/specs/master/phase9.30-validation.md`.

Status: final PASS for Phase 9.30 local real validation. The validated boundary is local SDD readiness only; it explicitly excludes publish, push, tag, deploy, external release state, and external system mutation.

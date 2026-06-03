# Phase 9.30 Continuation Anchor

Last updated: 2026-06-01

## Current objective

Complete Phase 9.30 real validation for unified entries and real stage flow. This is not done until the real CLI/generated-entry/stage-manager-style flow reaches ship readiness and records evidence in `specs/master/phase9.30-validation.md`.

Required target effects:

- User-visible bundle topology: `spec -> plan -> tasks -> do -> test -> ship`.
- Internal runtime topology: `spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship`.
- `/sdd:tasks` owns internal `tasks -> verifies`.
- `/sdd:test` owns internal `test -> goal-verify`.
- `/sdd:do T1` and `/sdd:do <task title/text>` bind to the same task boundary.
- `/sdd:test <validation intent>` binds to validation-unit scope from accepted `verify.md`.
- Multi-target entries work: `sdd do task T1,T2` and `sdd test V1,V2`.
- `truthAlignment` is produced by goal-verify/test bundle and consumed by ship.
- `sync-back` is fully absent from active topology and outputs; do not keep historical diagnostics.
- Old evidence surfaces are absent from new outputs: `.sdd/runs`, `evidence/artifacts`, generic `artifacts/`, `sdd artifact`, `--implement-artifact`, `--review-artifact`, `--debug-artifact`, `--validation-artifact`.
- New evidence surface is `runs/<branch>/<stage>/*.md`.
- Runtime must not author or mutate Markdown; runtime writes SQLite projections/state only.
- Explicit `--branch <branch>` must be preserved everywhere and wins over current Git branch.

## Completed in current work

Implemented focused CLI support for multi-target unified entries:

- `packages/cli/src/commands/verify.ts`
  - `sdd do task <task_id-or-task_text>[,<task_id-or-task_text>...]` now splits comma-separated targets and reuses existing single-target binding/preflight/execution.
  - Multi-target `--run` is rejected because one run id cannot safely be reused for multiple tasks.
  - Batch JSON contract: `sdd-do-task-batch-cli-result-v1`.
  - Batch evidence wording uses `runs/<branch>/do/*.md` and runtime SQLite-only language.

- `packages/cli/src/commands/test.ts`
  - `sdd test <validation_unit_id-or-validation_text>[,<validation_unit_id-or-validation_text>...]` now splits comma-separated targets and reuses existing validation-unit binding/preflight/execution.
  - Batch JSON contract: `sdd-test-validation-unit-batch-cli-result-v1`.

- `packages/cli/src/commands/cli-regression.test.ts`
  - Added regression: `CLI do task semantically binds multiple task targets and avoids legacy evidence paths`.
  - Added regression: `CLI test semantically binds multiple validation units and avoids legacy evidence paths`.

Focused checks already passed:

```powershell
node --test --test-name-pattern "multiple task targets|multiple validation units|semantically binds natural task text|validation text" --import tsx "packages/cli/src/commands/cli-regression.test.ts"
npm run build
```

Observed focused test result: 4 tests passed, 0 failed. Build passed.

## Existing recorded partial validation

`specs/master/phase9.30-validation.md` already records partial PASS evidence for:

- scenario 4: `/sdd:do <task title>` binds to the same task as `/sdd:do T1`.
- scenario 5: `/sdd:test <validation intent>` binds to validation-unit scope.
- scenario 9: old artifact/sync-back surfaces absent in those entry scans.
- explicit `--branch` partition override in stage entries/close paths.

Do not claim final Phase 9.30 PASS yet. The full real six-bundle/stage-manager/LLM validation remains pending.

## Real validation project

Use the isolated project:

```text
D:/project/sdd-phase930-full-20260601-164620
```

It currently contains only init/generated-entry/runtime files:

```text
.sdd/project.yml
.sdd/runtime.sqlite
.claude/skills/sdd/SKILL.md
.claude/commands/sdd/{doctor,update,spec,plan,tasks,test,do,ship}.md
```

Important gotcha: when running source CLI against this project, set cwd to the isolated project. Earlier I accidentally ran `status` in the main repo cwd and got main repo state. Correct PowerShell pattern:

```powershell
Push-Location "D:/project/sdd-phase930-full-20260601-164620"
node --import "file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs" "D:/project/sdd-agent-platform/packages/cli/src/main.ts" status --branch master --compact-json
Pop-Location
```

Correct status in the isolated project shows `workflowStatus=not_started` and recommends `sdd spec --branch master`.

## Runtime acceptance rules already inspected

Key files:

- `packages/core/src/stage-collaboration.ts`
- `packages/core/src/stage-artifacts.ts`
- `packages/core/src/stage-collaboration-contracts.ts`
- `packages/core/src/sdd-docs/document-hashes.ts`

Important rules for evidence generation:

- Stage collaboration contract version: `sdd-stage-collaboration-contract-v1`.
- Collaboration contracts must be in `runs/<branch>/<stage>/<stage>-collaboration-contract-vN.md` or `<stage>-collaboration-contract.md`.
- Collaboration contracts must validate against active `StageWorkOrder`:
  - `workOrderId` must match generated work order id.
  - `producer` must match stage manager.
  - `selectedAgents` must cover work order `agentTeam`.
  - `selectedSkills` must be a subset of work order required/optional capabilities.
  - `evidenceContracts` must exactly include expected contracts for required output kinds.
  - `allowAutoWithinStage: true`.
  - `allowAutoNextStage: false`.
  - `writableRefs` must be within `runs/<branch>/<stage>/` or allowed canonical doc for that stage.

Stage manager producers:

```text
spec-manager
plan-manager
tasks-manager
verifies-manager
do-manager
test-manager
goal-verify-manager
ship-manager
```

Allowed canonical writable refs:

```text
spec -> specs/<branch>/spec.md
plan -> specs/<branch>/plan.md
tasks -> specs/<branch>/tasks.md
verifies -> specs/<branch>/verify.md
ship -> specs/<branch>/release.md
```

Evidence artifact rules:

- `spec`: `spec_review` by `spec-reviewer`, manager closure by `spec-manager`.
- `plan`: `plan_review` by `plan-reviewer`, manager closure by `plan-manager`.
- `tasks`: `tasks_review` by `tasks-reviewer`, manager closure by `tasks-manager`.
- `verifies`: `verifies_review` by `verifies-reviewer`, manager closure by `verifies-manager`.
- `do`: `implementation_evidence` by `implementer`, `code_review` by `code-reviewer`, manager closure by `do-manager`.
- `test`: `test_execution` by `test-runner`, `validation_evidence` by `validator`, `test_review` by `test-reviewer`, manager closure by `test-manager`.
- `goal-verify`: `goal_verification` by `goal-validator`, `goal_review` by `goal-reviewer`, manager closure by `goal-verify-manager`.
- `ship`: `ship_readiness` by `ship-validator`, `release_review` by `release-reviewer`, manager closure by `ship-manager`.

Review artifacts require frontmatter fields:

```yaml
targetRef:
  kind: document|artifact
  ref: <ref>
  hash: <hash>
targetHash: <hash>
verdict: approved
findingCount: 0
blockingCount: 0
```

Manager artifacts require frontmatter fields:

```yaml
targetRef:
  kind: document|artifact
  ref: <ref>
  hash: <hash>
targetHash: <hash>
reviewRef:
  kind: artifact
  ref: <review-ref>
  hash: <review-hash>
reviewHash: <review-hash>
recommendation: close_stage
```

Hashes used by runtime:

- `hashDocumentContent(content)` for exact doc/evidence hash.
- `hashSemanticDocument(content)` for semantic canonical doc hash.
- `hashTasksContract(content)` for `tasks.md` contract hash.

## Next concrete work

1. In `D:/project/sdd-phase930-full-20260601-164620`, generate minimal real files:

```text
specs/master/spec.md
specs/master/plan.md
specs/master/tasks.md
specs/master/verify.md
specs/master/release.md
src/login.ts
test/login.test.js
runs/master/spec/*.md
runs/master/plan/*.md
runs/master/tasks/*.md
runs/master/verifies/*.md
runs/master/do/*.md
runs/master/test/*.md
runs/master/goal-verify/*.md
runs/master/ship/*.md
```

2. Generate evidence with exact current hashes in frontmatter. Prefer a small source-repo helper script only if needed; do not bypass the real CLI close commands.

3. Run the real source CLI chain from the isolated project cwd:

```powershell
node --import "file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs" "D:/project/sdd-agent-platform/packages/cli/src/main.ts" spec close --branch master --json
node --import "file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs" "D:/project/sdd-agent-platform/packages/cli/src/main.ts" plan close --branch master --json
node --import "file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs" "D:/project/sdd-agent-platform/packages/cli/src/main.ts" tasks close --branch master --json
node --import "file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs" "D:/project/sdd-agent-platform/packages/cli/src/main.ts" tasks close --target verifies --branch master --json
node --import "file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs" "D:/project/sdd-agent-platform/packages/cli/src/main.ts" do task T1,T2 --branch master --json
node --import "file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs" "D:/project/sdd-agent-platform/packages/cli/src/main.ts" test login-core,login-edge --branch master --json
node --import "file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs" "D:/project/sdd-agent-platform/packages/cli/src/main.ts" test close --branch master --json
node --import "file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs" "D:/project/sdd-agent-platform/packages/cli/src/main.ts" test close --target goal-verify --branch master --json
node --import "file:///D:/project/sdd-agent-platform/node_modules/tsx/dist/loader.mjs" "D:/project/sdd-agent-platform/packages/cli/src/main.ts" ship close --branch master --json
```

Adjust exact `test` validation unit ids to whatever `verify.md` defines.

4. If any close blocks, fix the actual generated Markdown/evidence or runtime bug and rerun. Do not claim PASS from mock/direct imports.

5. Capture and append evidence to `specs/master/phase9.30-validation.md`:

- observed CLI/generated-entry output,
- selected accepted refs/hashes,
- SQLite projection observations,
- Markdown hash-diff evidence proving repeated close/status/projection rebuild does not modify `.md`,
- negative scans proving old surfaces and sync-back diagnostics are absent,
- mixed old project migration/backfill behavior without sync-back diagnostics.

## Important user constraints to preserve

- User explicitly rejected simulation-only validation: `模拟的东西一点用都没有`.
- User explicitly required real LLM/stage flow: `你用LLM去走各个阶段的真实验证`.
- User explicitly corrected that real validation must be completed before claiming target effects: `真实验证跑过没,9.23到9.30的目标效果达到了么`.
- User explicitly said: `你做啊,想啥呢,做梦啊`.
- User explicitly said some work can be delegated: `有些可以交给subagent执行`.
- User explicitly required no historical sync-back diagnostics: `不保留历史诊断`.
- User explicitly required preserving `--branch`: `--branch 这个别丢了啊,这可是一项核心设计,比如再main分支操作其他分支(dev)的run`.


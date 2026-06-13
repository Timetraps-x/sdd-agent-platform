# Phase 9.16 Validation — Command Bundle Routing and Intra-Entry Stage Automation

## Required validation

Automated checks:

```text
node --test --import tsx packages/core/src/instructions.test.ts
node --test --test-name-pattern "CLI stage close|CLI do task exposes Phase 6 route|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run build
```

Real CLI/install validation:

```text
npm pack --dry-run --json
npm pack
npm install -g <packed tarball>
sdd init --ai claude-code --json
sdd instructions tasks --json
sdd instructions test --json
sdd instructions do --json
```

Generated entry validation:

- Inspect generated `.claude/commands/sdd/tasks.md`.
- Inspect generated `.claude/commands/sdd/test.md`.
- Confirm no generated `/sdd/verifies` or `/sdd/goal-verify` entry exists.
- Confirm `/sdd:tasks` maps to `tasks close` then `verifies close`.
- Confirm `/sdd:test` maps to test evidence/close then `goal-verify close`.
- Confirm new entry text does not expose legacy `.sdd/runs/<branch>/evidence/artifacts`, generic `artifacts/*.md`, `sync-back`, `sync_back`, or `ready_for_sync_back` happy-path semantics.

Real LLM-style runtime validation:

- Create a clean temp project.
- Run `sdd init` from the installed package.
- Let LLM/stage-manager authored docs/evidence use `specs/<branch>/*.md` and `runs/<branch>/<stage>/*.md`.
- Drive the `tasks -> verifies` and `test -> goal-verify` bundle paths through CLI surfaces.
- Record observed outputs here after implementation.

## Result

PASS — completed against installed CLI in clean temp project `D:\\temp-sdd\\phase9.16-real-20260531-61828174` after packing and global install from `sdd-agent-platform-0.4.2.tgz`.

Automated checks passed:

```text
node --test --import tsx packages/core/src/instructions.test.ts
# pass 1/1
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
# pass 16/16
node --test --import tsx packages/core/src/status/project-status.test.ts
# pass 12/12
node --test --import tsx packages/core/src/stage-collaboration.test.ts
# pass 57/57
node --test --test-name-pattern "CLI stage close|CLI do task exposes Phase 6 route|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
# pass 3/3
npm run build
# pass
npm pack --dry-run --json
# pass
npm pack
# produced sdd-agent-platform-0.4.2.tgz
npm install -g .\sdd-agent-platform-0.4.2.tgz
# pass
```

Installed CLI / generated entry validation passed:

- `sdd init --ai claude-code --json` generated only `/sdd:doctor`, `/sdd:update`, `/sdd:spec`, `/sdd:plan`, `/sdd:tasks`, `/sdd:test`, `/sdd:do`, and `/sdd:ship`; no `/sdd:verifies`, `/sdd:goal-verify`, or `/sdd:sync-back` entry was generated.
- Generated `.claude/commands/sdd/*.md` scan matched zero legacy strings for `sync-back`, `sync_back`, `ready_for_sync_back`, `.sdd/runs`, `evidence/artifacts`, `artifacts/implement-`, `artifacts/review-`, `artifacts/validation-`, and literal `artifacts/*.md`.
- Installed `sdd instructions do|tasks|test|ship --json` plus `sdd status --branch master` scan matched zero for the same legacy strings.
- `/sdd:tasks` entry and `sdd instructions tasks --json` expose `tasks -> verifies` as one user-visible bundle and close verifies through `sdd tasks close --target verifies`.
- `/sdd:test` entry and `sdd instructions test --json` expose `test -> goal-verify` as one user-visible bundle and close goal verification through `sdd test close --target goal-verify`.
- `/sdd:do` entry and `sdd instructions do --json` require agent-authored `runs/<branch>/do/*.md` evidence and runtime-only SQLite reconciliation.

Real clean-temp stage flow passed:

```text
sdd tasks close --branch master --target verifies --json
# health=ready_for_do after refreshing verify.md to current tasks contract hash

sdd do task LOGIN-1 --branch master --json
# runId=20260531-007 status=completed
# acceptedArtifacts=runs/master/do/code-review-v1.md,runs/master/do/do-manager-v1.md,runs/master/do/implementation-v1.md

sdd test task LOGIN-1 --branch master --json
# commandStatus=PASS for node src/login.js
# policyJudgment=BLOCKED because command success alone did not provide semantic acceptance evidence

sdd test close --branch master --json
# health=ready_for_goal_verify acceptedRef=runs/master/test/validation-v1.md

sdd status --branch master
# next_intent bundle=test target=goal-verify display=/sdd:test target=goal-verify close --branch master --compact-json

sdd test close --branch master --target goal-verify --json
# health=ready_for_ship truthAlignmentProjectionRef recorded

sdd status --branch master
# next_intent bundle=ship target=ship display=/sdd:ship close --branch master --compact-json
# full_stage_chain status=partial completed=7/8 contracts=7/8 adjudications=7 handoffs=6 final=ready_for_ship

sdd ship close --branch master --json
# runId=20260531-011 health=ship_ready acceptedRef=runs/master/ship/ship-readiness-v1.md

sdd status --branch master
# full_stage_chain status=ready completed=8/8 contracts=8/8 adjudications=8 handoffs=6 final=ship_ready
```

Replay/idempotency checks passed:

- Replaying `sdd ship close --branch master --json` produced `runId=20260531-012`, `health=ship_ready`, and Markdown file hash diff count `0` across `specs/**/*.md` and `runs/**/*.md`.
- Replaying `sdd do task LOGIN-1 --branch master --json` produced `runId=20260531-013`, `status=completed`, Markdown file hash diff count `0`, and zero matches for the legacy forbidden strings in the `sdd do task` output.
- The status handoff bug found during real validation was fixed: after completed `goal-verify`, stale/fresh `test->goal-verify` handoff no longer overrides status; `fullStageChain.finalHealth` now reports the farthest completed stage health (`ready_for_ship` before ship, `ship_ready` after ship).

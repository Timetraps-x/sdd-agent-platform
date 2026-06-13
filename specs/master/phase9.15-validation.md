# Phase 9.15 Validation — Eight-Stage Real LLM Validation

## Automated checks run

```text
node --test --import tsx packages/core/src/status/project-status.test.ts
PASS: 10/10

node --test --import tsx packages/core/src/instructions.test.ts
PASS: 1/1

node --test --import tsx packages/core/src/config/init-project.test.ts
PASS: 10/10

node --test --test-name-pattern "CLI stage close|CLI do task exposes Phase 6 route|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
PASS: 3/3

npm run build
PASS: tsc -b tsconfig.build.json
```

## Real LLM validation

Clean project:

```text
C:\\Users\\inshn\\AppData\\Local\\Temp\\sdd-phase9-real-yq2JaR
```

Active close sequence:

```text
sdd spec close --branch master --compact-json
sdd plan close --branch master --compact-json
sdd tasks close --branch master --compact-json
sdd verifies close --branch master --compact-json
sdd do task <task_id> --branch master --compact-json
sdd test close --branch master --compact-json
sdd goal-verify close --branch master --compact-json
sdd ship close --branch master --compact-json
```

Required observations:

- Final health reaches `ship_ready`.
- Active full-stage chain has 8 stages.
- Every active stage has a validated StageCollaborationContract projection.
- TruthAlignment is aligned or validly reconciled before ship.
- Runtime close creates/mutates no Markdown.
- No active output uses sync-back stage semantics or legacy artifact path semantics.

## Result

PASS — clean 8-stage real validation completed through the repo-local CLI surface.

Observed stage outcomes:

```text
spec        ready_for_plan         completed  specs/master/spec.md
plan        ready_for_tasks        completed  specs/master/plan.md
tasks       ready_for_verifies     completed  specs/master/tasks.md
verifies    ready_for_do           completed  specs/master/verify.md
do          completed                         runs/master/do/{implementation,code-review,do-manager}-v1.md
test        ready_for_goal_verify  completed  runs/master/test/validation-v1.md
goal-verify ready_for_ship         completed  runs/master/goal-verify/goal-verification-v1.md
ship        ship_ready             completed  runs/master/ship/ship-readiness-v1.md
```

Final status:

```text
fullStageChain.finalHealth=ship_ready
recommendedNextCommand=sdd ship close --branch master --compact-json
markdownFileCount=34
markdownReplayUnchanged=true
forbiddenLegacySemanticsFound=false
npm test=PASS (login validation passed)
built CLI sdd instructions do --json exposes runs/<branch>/do/*.md stage evidence and no legacy artifact path semantics
built CLI sdd instructions verify --json is low-level diagnostics and points primary lifecycle to test -> goal-verify -> truthAlignment -> ship
```
Accepted refs were limited to `specs/master/*.md` and `runs/master/<stage>/*.md`; no accepted refs used `.sdd/runs/<branch>/evidence/artifacts`, generic `artifacts/*.md`, `sync-back`, `sync_back`, or `ready_for_sync_back` semantics.

One issue was found during real validation and fixed: `status` originally let task-level validation intent override an already closed `ship_ready` full-stage chain. `getProjectStatus` now keeps closed full-stage-chain truth ahead of task-level next intent, with a focused regression in `packages/core/src/status/project-status.test.ts`.

## Branch validation added on 2026-05-31

Command:

```text
node "D:\\temp-sdd\\phase9-branch-validation.mjs"
PASS
```

Validated scenarios:

1. Docs-only reconciliation after `goal-verify`:
   - Initial `goal-verify close` accepted the goal-verification artifact but returned `health=blocked` because `truthAlignmentStatus=update_required`.
   - Initial `ship close` returned `health=rejected` with reason `Ship closure requires aligned truthAlignment; current status is update_required`.
   - Only `specs/master/verify.md` was updated and `verifies close` returned `ready_for_do`.
   - Re-run `goal-verify close` returned `ready_for_ship`; `ship close` returned `ship_ready`.
   - `runs/master/do/*.md` and `runs/master/test/*.md` file sets stayed unchanged across the docs-only reconciliation.

2. Code-gap partial rerun after `goal-verify`:
   - Initial `goal-verify close` returned `health=rejected` for `openGapCount=1`.
   - Initial `ship close` rejected unresolved truthAlignment with status `blocked`.
   - Only affected task `T2` appended new do evidence: `implementation-v2.md`, `code-review-v2.md`, `do-manager-v2.md`, and a second do contract.
   - Existing `T1` evidence remained auditable as `implementation-v1.md`, `code-review-v1.md`, and `do-manager-v1.md`.
   - Re-run test evidence appended `test-execution-v2.md`, `validation-v2.md`, `test-review-v2.md`, and `test-manager-v2.md`.
   - Re-run `goal-verify close` returned `ready_for_ship`; `ship close` returned `ship_ready`.

Observed result summary:

```text
docsOnly.root=D:\temp-sdd\phase9-docs-only-3oSFAG
docsOnly.driftGoalVerify=blocked/blocked
docsOnly.blockedShip=rejected/rejected
docsOnly.alignedGoalVerify=ready_for_ship/completed
docsOnly.shipReady=ship_ready/completed
docsOnly.doEvidenceUnchanged=true
docsOnly.testEvidenceUnchanged=true
docsOnly.finalHealth=ship_ready

codeGap.root=D:\temp-sdd\phase9-code-gap-NzrOHb
codeGap.gapGoalVerify=rejected/rejected
codeGap.blockedShip=rejected/rejected
codeGap.doT1=completed runId=20260531-001
codeGap.doT2=completed runId=20260531-002
codeGap.alignedGoalVerify=ready_for_ship/completed
codeGap.shipReady=ship_ready/completed
codeGap.finalHealth=ship_ready
forbiddenLegacySemanticsFound=false
outputCount=32
```

The branch validation output was scanned for `sync-back`, `sync_back`, `ready_for_sync_back`, `.sdd/runs/<branch>/evidence/artifacts`, generic `artifacts/implement-*`, `artifacts/review-*`, `artifacts/validation-*`, and sync-back proposal strings. No forbidden legacy semantics appeared in CLI output.

Post-fix checks:

```text
npm run build
PASS: tsc -b tsconfig.build.json

node --test --import tsx "packages/core/src/stage-collaboration.test.ts"
PASS: 57/57
```

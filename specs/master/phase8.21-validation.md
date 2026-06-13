# Phase 8.21 Validation — Runtime Truth and Gate Correctness P0

## Targeted automated checks

```powershell
npm run build
npm run typecheck
node --test --import tsx packages/core/src/workflow-state/*.test.ts
node --test --import tsx packages/core/src/workflow-gate/*.test.ts
node --test --import tsx packages/core/src/verification/*.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
```

## Required regression cases

1. **T1-only ship guard**
   - Given T1 accepted PASS and T2 pending.
   - Expect status next command is not `sdd ship`.
   - Expect ship dry-run BLOCKED with missing T2 reason.

2. **Missing implementation test guard**
   - Given T2 has no implementation artifact.
   - Run `sdd test task T2`.
   - Expect BLOCKED diagnostic.
   - Expect task implementation status not changed to `implemented`.

3. **Task gate scope**
   - Given T1 current, T2 pending/downstream blocker.
   - Evaluate task gate for T1.
   - Expect no dependency blocker from T2.

4. **Ship gate scope**
   - Same project.
   - Evaluate ship gate.
   - Expect missing T2/Tn blockers.

5. **Sync-back decision state**
   - Given blocked test loop.
   - Expect `sync_back_decisions.status != proposed`.

6. **Observed vs accepted explanation**
   - Given old strict_stale T1 and newer PASS T1.
   - Expect status shows newer accepted and old rejected reason.

## Full release-scope checks

```powershell
npm test
npm pack --dry-run --json
npm run sdd -- agent-runtime validate
npm run sdd -- status --branch master
npm run sdd -- doctor --latest-only
```

## Manual smoke

Use a temp initialized project with three tasks:

- T1 accepted PASS。
- T2 pending。
- T3 pending。

Expected:

- `/sdd` recommends do/test continuation, not ship。
- `sdd ship --branch <branch> --dry-run` BLOCKED。
- blocked diagnostic artifacts are visible but not proposed sync-back cards。

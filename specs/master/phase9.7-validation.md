# Phase 9.7 Validation — Goal-Verify-to-Sync-Back Stage Collaboration Runtime

## Required scenarios

1. Ready goal verification with validated collaboration contract produces goal-verify -> sync-back handoff.
2. Missing coverage produces non-terminal next action.
3. Stale accepted test input blocks closure.
4. Open durable gap rejects closure.
5. Blocking review or manager rework recommendation produces no handoff.
6. Authority-violating collaboration contract rejects closure.
7. Rework exhaustion produces ReworkExhaustedReport and classified StageOutcome.
8. Runtime does not create or modify Markdown.

## Expected ready artifacts/state

```text
registered StageCollaborationContract(goal-verify) projection
accepted upstream truth refs
runs/<branch>/goal-verify/goal-verification-v1.md
runs/<branch>/goal-verify/goal-review-v1.md
runs/<branch>/goal-verify/goal-verify-manager-v1.md
.sdd/runtime.sqlite
```

## Suggested commands

```text
node --test --import tsx "packages/core/src/stage-collaboration.test.ts"
node --import tsx "temp-sdd/phase9.7-goal-verify-stage-validation.ts"
npm run build
```

## Exit criteria

Ready cases link goal verification evidence, registered collaboration contract, and runtime projections. Non-ready cases produce rejection/next-action/gap or classified StageOutcome projections without accepted goal verification or runtime-authored Markdown.

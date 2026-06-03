# Phase 9.8 Validation — Sync-Back-to-Ship Stage Collaboration Runtime

## Required scenarios

1. Ready sync-back decision with validated collaboration contract produces sync-back -> ship handoff.
2. Missing sync-back review produces non-terminal next action.
3. Stale accepted goal-verify input blocks closure.
4. Observed document hash drift rejects closure.
5. Policy-denied sync-back rejects closure.
6. Blocking review or manager rework recommendation produces no handoff.
7. Authority-violating collaboration contract rejects closure.
8. Rework exhaustion produces ReworkExhaustedReport and classified StageOutcome.
9. Runtime does not create or modify Markdown.

## Expected ready artifacts/state

```text
registered StageCollaborationContract(sync-back) projection
observed canonical doc refs/hashes when changed
runs/<branch>/sync-back/sync-back-proposal-v1.md
runs/<branch>/sync-back/sync-back-review-v1.md
runs/<branch>/sync-back/sync-back-manager-v1.md
.sdd/runtime.sqlite
```

## Suggested commands

```text
node --test --import tsx "packages/core/src/stage-collaboration.test.ts"
node --import tsx "temp-sdd/phase9.8-sync-back-stage-validation.ts"
npm run build
```

## Exit criteria

Ready cases link observed document hashes, agent-authored sync-back evidence, registered collaboration contract, and runtime projections. Non-ready cases produce rejection/next-action or classified StageOutcome projections without applied sync-back truth or runtime-authored Markdown; ship remains a manually routed next stage.

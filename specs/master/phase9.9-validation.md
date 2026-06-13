# Phase 9.9 Validation — Ship Stage Collaboration Runtime

## Required scenarios

1. Ready ship evidence with validated collaboration contract records final ship-ready projection.
2. Missing release review produces non-terminal next action.
3. Stale accepted sync-back input blocks ship readiness.
4. Open doctor/capability/repair/gap blocker rejects ship readiness.
5. Release doc hash drift rejects closure when release doc is required.
6. Authority-violating collaboration contract rejects closure.
7. Rework exhaustion produces ReworkExhaustedReport and classified StageOutcome.
8. Runtime does not create or modify Markdown and performs no external release side effects.

## Expected ready artifacts/state

```text
registered StageCollaborationContract(ship) projection
accepted upstream truth refs
optional specs/<branch>/release.md
runs/<branch>/ship/ship-readiness-v1.md
runs/<branch>/ship/release-review-v1.md
runs/<branch>/ship/ship-manager-v1.md
.sdd/runtime.sqlite
```

## Suggested commands

```text
node --test --import tsx "packages/core/src/stage-collaboration.test.ts"
node --import tsx "temp-sdd/phase9.9-ship-stage-validation.ts"
npm run build
```

## Exit criteria

Ready cases link upstream truth, release/readiness evidence, registered collaboration contract, and runtime final readiness projection. Non-ready cases produce rejection/next-action or classified StageOutcome projections without ship-ready truth, runtime-authored Markdown, or external release side effects.

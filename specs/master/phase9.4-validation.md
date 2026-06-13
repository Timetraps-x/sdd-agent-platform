# Phase 9.4 Validation — Verifies-to-Do Stage Collaboration Runtime

## Required scenarios

1. Ready reviewed verify contract with validated collaboration contract produces accepted verifies decision and verifies -> do handoff.
2. Missing verifies review produces non-terminal next action.
3. Stale verifies review target hash rejects closure.
4. Stale accepted tasks input blocks verify acceptance.
5. Incomplete acceptance coverage rejects closure.
6. Blocking review or manager rework recommendation produces no handoff.
7. Authority-violating collaboration contract rejects closure.
8. Rework exhaustion produces ReworkExhaustedReport and classified StageOutcome.
9. Runtime does not create or modify Markdown.

## Expected ready artifacts

```text
registered StageCollaborationContract(verifies) projection
specs/<branch>/verify.md
runs/<branch>/verifies/verifies-review-v1.md
runs/<branch>/verifies/verifies-manager-v1.md
runs/<branch>/verifies/*.md optional verification/capability evidence
.sdd/runtime.sqlite
```

## Suggested commands

```text
node --test --import tsx "packages/core/src/stage-collaboration.test.ts"
node --import tsx "temp-sdd/phase9.4-verifies-stage-validation.ts"
npm run build
```

## Exit criteria

Ready cases link canonical verify contract, agent-authored verifies evidence, registered collaboration contract, and runtime projections. Non-ready cases produce rejection/next-action or classified StageOutcome projections without accepted verify contract or runtime-authored Markdown.

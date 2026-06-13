# Phase 9.6 Validation — Test-to-Goal-Verify Stage Collaboration Runtime

## Required scenarios

1. Ready mapped test evidence with validated collaboration contract produces test -> goal-verify handoff.
2. Missing command evidence produces non-terminal next action.
3. Stale accepted do input blocks test closure.
4. Failing/blocking tests reject closure.
5. Unmapped acceptance evidence rejects closure.
6. Blocking review or manager rework recommendation produces no handoff.
7. Authority-violating collaboration contract rejects closure.
8. Rework exhaustion produces ReworkExhaustedReport and classified StageOutcome.
9. Runtime does not create or modify Markdown.

## Expected ready artifacts/state

```text
registered StageCollaborationContract(test) projection
runtime test_runs/test_steps projections
runs/<branch>/test/test-execution-v1.md
runs/<branch>/test/validation-v1.md
runs/<branch>/test/test-manager-v1.md
.sdd/runtime.sqlite
```

## Suggested commands

```text
node --test --import tsx "packages/core/src/stage-collaboration.test.ts"
node --import tsx "temp-sdd/phase9.6-test-stage-validation.ts"
npm run build
```

## Exit criteria

Ready cases link structured test evidence, agent-authored test evidence, registered collaboration contract, and runtime projections. Non-ready cases produce rejection/next-action or classified StageOutcome projections without accepted test closure or runtime-authored Markdown.

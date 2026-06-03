# Phase 9.5 Validation — Do-to-Test Stage Collaboration Runtime

## Required scenarios

1. Ready reviewed implementation state with validated collaboration contract produces do -> test handoff.
2. Missing code review produces non-terminal next action.
3. Changed-file hash drift rejects closure.
4. Stale accepted verifies input blocks implementation acceptance.
5. Task boundary violation rejects closure.
6. Blocking review or manager rework recommendation produces no handoff.
7. Authority-violating collaboration contract rejects closure.
8. Rework exhaustion produces ReworkExhaustedReport and classified StageOutcome.
9. Runtime does not create or modify Markdown or source files.

## Expected ready artifacts/state

```text
registered StageCollaborationContract(do) projection
workspace changed file refs/hashes
runs/<branch>/do/implementation-v1.md
runs/<branch>/do/code-review-v1.md
runs/<branch>/do/do-manager-v1.md
.sdd/runtime.sqlite
```

## Suggested commands

```text
node --test --import tsx "packages/core/src/stage-collaboration.test.ts"
node --import tsx "temp-sdd/phase9.5-do-stage-validation.ts"
npm run build
```

## Exit criteria

Ready cases link observed implementation state, agent-authored do evidence, registered collaboration contract, and runtime projections. Non-ready cases produce rejection/next-action or classified StageOutcome projections without accepted implementation state or runtime-authored Markdown.

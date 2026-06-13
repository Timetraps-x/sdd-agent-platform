# Phase 9.3 Validation — Tasks-to-Verifies Stage Collaboration Runtime

## Required scenarios

1. Ready reviewed tasks with validated collaboration contract produce accepted tasks and tasks -> verifies handoff.
2. Missing tasks review produces non-terminal next action.
3. Stale tasks review target hash rejects closure.
4. Stale accepted plan input blocks tasks acceptance.
5. Duplicate or invalid task ids reject closure.
6. Blocking review or manager rework recommendation produces no handoff.
7. Authority-violating collaboration contract rejects closure.
8. Rework exhaustion produces ReworkExhaustedReport and classified StageOutcome.
9. Runtime does not create or modify Markdown.

## Expected ready artifacts

```text
registered StageCollaborationContract(tasks) projection
specs/<branch>/tasks.md
runs/<branch>/tasks/tasks-review-v1.md
runs/<branch>/tasks/tasks-manager-v1.md
runs/<branch>/tasks/*.md optional task slicing/capability evidence
.sdd/runtime.sqlite
```

## Suggested commands

```text
node --test --import tsx "packages/core/src/stage-collaboration.test.ts"
node --import tsx "temp-sdd/phase9.3-tasks-stage-validation.ts"
npm run build
```

## Exit criteria

Ready cases link canonical tasks, agent-authored tasks evidence, registered collaboration contract, and runtime projections. Non-ready cases produce rejection/next-action or classified StageOutcome projections without accepted tasks or runtime-authored Markdown.

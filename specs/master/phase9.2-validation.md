# Phase 9.2 Validation — Plan-to-Tasks Stage Collaboration Runtime

## Required scenarios

1. Ready reviewed plan with validated collaboration contract produces accepted plan and plan -> tasks handoff.
2. Missing plan review produces non-terminal next action.
3. Stale plan review target hash rejects closure.
4. Stale accepted spec input blocks plan acceptance.
5. Blocking review or manager rework recommendation produces no handoff.
6. Authority-violating frontmatter or collaboration contract rejects closure.
7. Rework exhaustion produces ReworkExhaustedReport and classified StageOutcome.
8. Runtime does not create or modify Markdown.

## Expected ready artifacts

```text
registered StageCollaborationContract(plan) projection
specs/<branch>/plan.md
runs/<branch>/plan/plan-review-v1.md
runs/<branch>/plan/plan-manager-v1.md
runs/<branch>/plan/*.md optional scout/capability evidence
.sdd/runtime.sqlite
```

## Suggested commands

```text
node --test --import tsx "packages/core/src/stage-collaboration.test.ts"
node --import tsx "temp-sdd/phase9.2-plan-stage-validation.ts"
npm run build
```

## Exit criteria

Ready cases link canonical plan, agent-authored plan evidence, registered collaboration contract, and runtime projections. Non-ready cases produce rejection/next-action or classified StageOutcome projections without accepted plan or runtime-authored Markdown.

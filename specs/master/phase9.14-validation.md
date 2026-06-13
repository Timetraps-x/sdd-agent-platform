# Phase 9.14 Validation — Ship Gate from Truth Alignment

## Planned checks

```text
node --test --import tsx packages/core/src/stage-collaboration.test.ts
node --test --import tsx packages/core/src/instructions.test.ts
node --test --test-name-pattern "CLI stage close|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run build
```

## Required observations

- Ship blocks without truthAlignment/reconciliation truth.
- Ship blocks on stale, drifted, or material-unresolved truth.
- Ship reaches `ship_ready` when accepted upstream evidence is fresh and truth is aligned/reconciled.
- Ship output does not require sync-back handoff or legacy artifact path semantics.
- Runtime does not create or mutate Markdown.

## Result

Pending implementation.

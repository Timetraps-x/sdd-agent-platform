# Phase 9.12 Validation — Truth Alignment Runtime Projection

## Planned checks

```text
node --test --import tsx packages/core/src/stage-collaboration.test.ts
node --test --import tsx packages/core/src/instructions.test.ts
node --test --test-name-pattern "CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run build
```

## Required observations

- TruthAlignment reports missing/blocked before goal-verify accepted reality exists.
- TruthAlignment reports aligned when declared truth and accepted reality refs are fresh and semantically aligned.
- Stale declared truth or accepted reality prevents ship-ready claims.
- Outputs remain ref/hash/projection based and do not read runtime-authored Markdown.

## Result

Pending implementation.

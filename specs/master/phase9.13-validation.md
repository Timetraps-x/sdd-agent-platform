# Phase 9.13 Validation — Truth Reconciliation and Evidence Selection

## Planned checks

```text
node --test --import tsx packages/core/src/stage-collaboration.test.ts
node --test --import tsx packages/core/src/instructions.test.ts
node --test --test-name-pattern "CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run build
```

## Required observations

- Downstream read models consume accepted evidence pointers only.
- Superseded, rejected, quarantined, and stale refs remain auditable but inactive.
- Semantic-impact `none` can preserve selected evidence after documentation catch-up.
- Material changes route to the minimal affected frontier.
- Runtime does not create or mutate Markdown.

## Result

Pending implementation.

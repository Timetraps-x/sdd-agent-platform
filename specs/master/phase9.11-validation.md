# Phase 9.11 Validation — Remove Sync-Back Stage

## Planned checks

```text
node --test --import tsx packages/core/src/stage-collaboration.test.ts
node --test --import tsx packages/core/src/instructions.test.ts
node --test --test-name-pattern "CLI stage close|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run build
```

## Required observations

- Active full-stage chain reports 8 stages.
- Active CLI/status/instruction output does not recommend `sdd sync-back close`.
- Goal-verify no longer reports active `ready_for_sync_back`.
- Ship no longer requires active sync-back handoff.
- Runtime Markdown immutability remains unchanged.

## Result

Pending implementation.

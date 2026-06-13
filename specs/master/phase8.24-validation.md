# Phase 8.24 Validation — Runtime Performance and Validation Observability

## Targeted checks

```powershell
npm run build
npm run typecheck
node --test --import tsx packages/core/src/verification/*.test.ts
node --test --import tsx packages/core/src/workflow-state/*.test.ts
node --test --import tsx packages/core/src/doctor/*.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
```

## Required cases

1. **Waiting dominated run**
   - Synthetic 13h event gap。
   - Expect waiting/queue dominates, active runtime small。

2. **Validation step persistence**
   - Run validation with two commands。
   - Expect two test_steps with duration and exit code。

3. **Failed command step**
   - Command exits non-zero。
   - Step persisted as failed with digest/summary。

4. **Missing old test_steps**
   - Old run without steps。
   - Doctor WARN, gate unaffected。

5. **Renderer additive JSON**
   - Existing JSON consumers still parse。

## Full regression

```powershell
npm test
npm run sdd -- status --branch master --json
npm run sdd -- doctor --latest-only
npm pack --dry-run --json
```

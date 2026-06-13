# Phase 8.27 Validation — Failure Repair Contract

## Targeted checks

```powershell
npm run build
npm run typecheck
node --test --import tsx packages/core/src/verification/*.test.ts
node --test --import tsx packages/core/src/workflow-state/*.test.ts
node --test --import tsx packages/core/src/workflow-gate/*.test.ts
node --test --import tsx packages/core/src/doctor/*.test.ts
```

## Required cases

1. **Validation command repair**
   - Unsupported manual command。
   - Expect validation_command_repair。

2. **Artifact repair**
   - Missing required artifact。
   - Expect artifact_repair。

3. **Implementation repair**
   - Compile/test fail after implementation evidence。
   - Expect implementation_repair。

4. **Migration repair**
   - Legacy 0.4.x path/hash mismatch。
   - Expect migration_repair。

5. **Next-intent repair**
   - Open blocking repair exists。
   - Status recommends repair, not repeated failing test。

6. **Repair closure**
   - New PASS evidence resolves repair。

## Full regression

```powershell
npm test
npm run sdd -- status --branch master
npm run sdd -- doctor --latest-only
npm pack --dry-run --json
```

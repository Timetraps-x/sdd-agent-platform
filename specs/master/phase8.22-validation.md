# Phase 8.22 Validation — Terminal Replay and Delegation Liveness

## Targeted checks

```powershell
npm run build
npm run typecheck
node --test --import tsx packages/core/src/execution/background-executor.test.ts
node --test --import tsx packages/core/src/artifacts/*.test.ts
node --test --import tsx packages/core/src/verification/*.test.ts
```

## Required cases

1. **Duplicate implementer artifact**
   - Existing terminal `B-T1-implementer-001` accepted digest A。
   - Re-ingest same path digest A。
   - Expect duplicate accepted, no blocker。

2. **Changed implementer artifact retry**
   - Existing terminal digest A。
   - Re-ingest digest B。
   - Expect new attempt id, retryOf old id。

3. **Terminal immutable**
   - Verify old delegation status remains terminal。

4. **Validator replay**
   - Same rules apply to validator artifact。

5. **Real-project replay reproduction**
   - Simulate T1 contract refresh then replay。
   - Expect no “already terminal” blocking gap。

## Full regression

```powershell
npm test
npm run sdd -- doctor --latest-only
npm pack --dry-run --json
```

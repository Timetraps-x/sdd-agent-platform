# Phase 8.23 Validation — Accepted Evidence Set and Selection Pointer

## Targeted checks

```powershell
npm run build
npm run typecheck
node --test --import tsx packages/core/src/storage/*.test.ts
node --test --import tsx packages/core/src/workflow-gate/*.test.ts
node --test --import tsx packages/core/src/workflow-state/*.test.ts
node --test --import tsx packages/core/src/doctor/*.test.ts
```

## Required cases

1. **Latest active does not override accepted**
   - Accept payload A。
   - Write newer payload B same logical ref。
   - Gate still uses A until PASS updates pointer。

2. **Scoped digest drift**
   - Drift unselected old payload。
   - Current task gate not blocked。
   - Doctor warns。

3. **Selected digest drift**
   - Drift selected payload。
   - Gate BLOCKED。

4. **Legacy fallback**
   - Runtime without evidence_sets。
   - Resolve selected evidence via latest eligible fallback。
   - Doctor recommends migration/rebuild。

5. **Batch evidence set**
   - Batch PASS creates one evidence set with multiple task artifacts。
   - Selection pointer is batch scoped。

## Full regression

```powershell
npm test
npm run sdd -- status --branch master --json
npm run sdd -- doctor --latest-only
npm pack --dry-run --json
```

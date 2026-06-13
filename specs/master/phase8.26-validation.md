# Phase 8.26 Validation — Validation Evidence Cache and Batch Performance

## Targeted checks

```powershell
npm run build
npm run typecheck
node --test --import tsx packages/core/src/verification/*.test.ts
node --test --import tsx packages/core/src/storage/*.test.ts
node --test --import tsx packages/core/src/workflow-gate/*.test.ts
```

## Required cases

1. **Batch cache hit**
   - Three tasks share same deterministic validation。
   - Expect command executed once, three mappings。

2. **Contract hash miss**
   - Change verify contract hash。
   - Expect cache miss。

3. **Source closure miss**
   - Change affected file hash。
   - Expect cache miss。

4. **Unsafe command**
   - Command marked external/manual/non-deterministic。
   - Expect no cache entry。

5. **Evidence mapping**
   - Cache hit still creates accepted validation evidence for current scope。

## Full regression

```powershell
npm test
npm run sdd -- doctor --latest-only
npm pack --dry-run --json
```

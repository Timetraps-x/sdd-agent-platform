# Phase 8.25 Validation — Migration and Recovery UX for Mixed 0.4.x Projects

## Targeted checks

```powershell
npm run build
npm run typecheck
node --test --import tsx packages/core/src/doctor/*.test.ts
node --test --import tsx packages/core/src/workflow-state/*.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
```

## Required cases

1. **Legacy artifact path**
   - tasks.md uses `specs/<branch>/artifacts/implement-T2.md`。
   - Expect diagnostic suggests `artifacts/implement-T2.md`。

2. **Missing verify contract hash**
   - verify.md missing based_on_tasks_contract_hash。
   - Expect recovery plan indicates refresh required。

3. **Strict stale dimension**
   - Only tasks contract hash changed。
   - Expect rejection reason names tasks contract drift。

4. **Dry-run fixer**
   - Run fixer in dry-run。
   - Expect no file write and patch preview。

5. **No authority downgrade**
   - Legacy stale run remains observed only。

## Full regression

```powershell
npm test
npm run sdd -- doctor --latest-only
npm pack --dry-run --json
```

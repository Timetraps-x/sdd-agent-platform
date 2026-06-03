# Phase 8.28 Validation — Full Lifecycle Professional Capability Adoption

## Targeted checks

```powershell
npm run build
npm run typecheck
node --test --import tsx packages/core/src/router/*.test.ts
node --test --import tsx packages/core/src/instructions.test.ts
node --test --import tsx packages/core/src/doctor/*.test.ts
node --test --import tsx packages/core/src/lifecycle/*.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
```

## Required cases

1. **Frontend-first page**
   - Spec identifies frontend/ui_ux。
   - Plan records frontend-first strategy。
   - Tasks split prototype/page validation before backend integration when appropriate。

2. **DB/data workflow**
   - DB/data capability affects plan/tasks/test。
   - Ship sees unresolved DB migration risk。

3. **Security-sensitive API**
   - Security capability unresolved blocks ship if release-critical。

4. **Performance-sensitive report**
   - Performance validation required at test/ship。

5. **External skill boundary**
   - Imported user-global/external skill can be candidate evidence only。
   - It cannot close stage/gate/ship。

6. **Low-risk direct workflow**
   - Small doc/code change does not require all 11 domain reviews。

## Full regression

```powershell
npm test
npm run sdd -- agent-capabilities validate
npm run sdd -- agent-runtime validate
npm run sdd -- status --branch master --json
npm run sdd -- doctor --latest-only
npm pack --dry-run --json
```

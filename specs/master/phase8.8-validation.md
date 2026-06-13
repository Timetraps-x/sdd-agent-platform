# Phase 8.8 Validation — Sync-back Capability Gate

## Status

PASS — sync-back inspect now surfaces capability readiness from recorded test evidence while sync-back apply remains governed by accepted runtime validation evidence and apply policy.

## Required validation layers

### 1. Inspect readiness

- Sync-back inspect shows required/missing capability domains.
- Accepted/candidate/quarantined evidence states are visible.
- Stale capability decisions are visible.

### 2. Apply boundary

- Apply writes only after accepted evidence and policy pass.
- Quarantined evidence cannot make apply ready.
- Blocked apply has structured Why/Next.

### 3. Validation commands

```powershell
npm test -- --test-name-pattern "sync-back"
npm run typecheck
npm run sdd -- sync-back inspect --branch master
```

## Observed evidence

- `node --test --import tsx "packages/core/src/sync-back/sync-back.test.ts"` passed 16/16.
- `npm run typecheck` passed.
- Focused regression covers a real `runSddTest` PASS payload flowing into sync-back inspect, with `capabilityReadiness.status=runtime_evidence_ready`, candidate `security-engineering`, quarantined external sources visible, no accepted capability evidence, and `authoritativeForApply=false`.
- Sync-back approval card carries the same capability readiness summary, while apply without approval remains blocked by existing policy for review-risk tasks.
- Sync-back apply success now returns users to `sdd status --branch <branch>` for workflow intent inspection rather than unconditionally recommending ship.

## Completion rule

Mark PASS only when sync-back remains task-scoped, policy-backed, and immune to non-authoritative external output.

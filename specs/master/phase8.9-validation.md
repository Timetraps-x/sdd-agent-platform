# Phase 8.9 Validation — Capability Visibility in Status, Doctor and Ship

## Status

PASS — status, doctor, and ship now expose compact capability health while release-critical gaps remain blocked by accepted runtime evidence requirements rather than advisory external output.

## Required validation layers

### 1. Status visibility

- Capability health appears compactly in status.
- Absent capability projections are safe.

### 2. Doctor visibility

- Missing baseline packs, unsafe sources, missing provenance, quarantine misuse, stale decisions, and adapter issues are reported.

### 3. Ship readiness

- Release-critical capability gaps can block ship dry-run.
- Non-authoritative external output is not accepted as readiness pass.

### 4. Validation commands

```powershell
npm run typecheck
npm test -- --test-name-pattern "status|doctor|ship|capability"
npm run sdd -- status --branch master --json
npm run sdd -- doctor --latest-only
npm run sdd -- ship --dry-run --branch master
```

## Observed evidence

- `node --test --import tsx "packages/core/src/doctor/doctor.test.ts"` passed 19/19, including Phase 8.9 status/doctor/ship capability-health regression coverage.
- `npm run typecheck` passed.
- `npm run sdd -- status --branch master --json` passed and emitted machine-readable `capabilityHealth` with baseline coverage 11/11, 16 material packs, source quarantine/denied/future-adapter counters, evidence counters, and release-critical gaps.
- `npm run sdd -- doctor --latest-only --branch master --json` passed with WARN and a `capability_health` check reporting baseline coverage, source counters, candidate evidence count, and release-critical gaps.
- `npm run sdd -- ship --dry-run --branch master` returned expected BLOCKED (`exit=1`) because `capability_health=warn` had release-critical gaps; this preserves ship readiness as a gate rather than accepting advisory capability output.

## Completion rule

Mark PASS only when status, doctor, and ship expose capability health without breaking absent-safe projects.

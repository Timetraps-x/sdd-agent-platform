# Phase 8.7 Validation — Capability Evidence Boundaries and Test Runtime

## Status

PASS — `sdd test task` now exposes capability evidence classifications beside command evidence while preserving command evidence plus acceptance mapping as the only PASS boundary.

## Required validation layers

### 1. Evidence classification

- Capability outputs are classified as accepted, candidate, quarantined, diagnostic, or blocked.
- Candidate/quarantined output is visible but not PASS.

### 2. Test runtime boundary

- Command evidence and acceptance mapping remain the PASS boundary.
- Missing provenance or acceptance refs prevents accepted evidence.

### 3. Validation commands

```powershell
node --test --import tsx packages/core/src/verification/test-runtime.test.ts
npm run typecheck
npm test -- --test-name-pattern "evidence|acceptance|capability"
```

## Observed evidence

- `node --test --import tsx "packages/core/src/verification/test-runtime.test.ts"` passed 11/11.
- `node --test --import tsx "packages/core/src/phase8-contracts.test.ts"` passed 4/4.
- `npm run typecheck` passed.
- Test runtime JSON/index artifacts include `capabilityEvidence`; rendered text and validation artifacts include capability evidence classification summaries.
- Focused tests assert candidate professional capability evidence and quarantined external source evidence remain visible but never emit `accepted` evidence or override policy PASS decisions.

## Completion rule

Mark PASS only when non-authoritative capability/external output cannot create PASS and is visible in test output.

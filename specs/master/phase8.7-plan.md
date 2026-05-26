# Phase 8.7 Plan — Capability Evidence Boundaries and Test Runtime

## Implementation strategy

1. Add capability evidence classification to the evidence runtime contract.
2. Map capability route output and external source status to accepted/candidate/quarantined/diagnostic/blocked evidence classes.
3. Extend `sdd test task` JSON/text output to display classification without changing command execution semantics.
4. Preserve acceptance ref coverage as the PASS boundary.

## Likely files

- `packages/core/src/evidence-runtime/contracts.ts`
- `packages/core/src/verification/test-runtime.ts`
- `packages/core/src/verification/goal-verify.ts`
- `packages/core/src/artifacts/sdd-evidence.ts`
- `packages/core/src/status/project-status.ts`

## Evidence rule

Capability output is not PASS unless it is mapped to acceptance refs, provenance-backed, not quarantined, and accepted by SDD evidence policy.

## Validation plan

- test-runtime focused tests for accepted/candidate/quarantined evidence
- goal-verify tests for non-authoritative candidate outputs

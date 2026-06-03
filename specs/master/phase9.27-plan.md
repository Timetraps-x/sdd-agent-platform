# Phase 9.27 Plan — Evidence Graph and Selection Pointer Authority

## Approach

Make accepted evidence selection explicit and stale-aware before downstream gates consume do/test/ship inputs.

## Steps

1. Define evidence record schema and statuses.
2. Define candidate evidence registration from agent-authored `.md` refs/hash.
3. Define accepted evidence set and selection pointer freshness.
4. Define rejection/supersede/quarantine/stale transitions.
5. Define downstream consumption rules for do/test/ship gates.

## Constraints

- Do not scan directories for latest evidence.
- Do not delete historical evidence during correction.
- Do not let rejected/superseded/stale evidence satisfy gates.

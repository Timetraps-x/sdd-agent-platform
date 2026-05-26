# Phase 8.3 Plan — Professional Capability Domain Contract

## Implementation strategy

1. Extend the capability catalog type system so professional domains and workflow/meta domains are explicit categories.
2. Add the 11 required professional domains as stable catalog entries.
3. Preserve current Phase 7.6 workflow/meta capability entries and command mappings.
4. Strengthen validation so required professional domains cannot silently disappear.
5. Add focused tests for domain coverage and invalid references.

## Likely files

- `packages/core/src/registries/agent-capability-catalog.ts`
- `packages/core/src/registries.ts`
- `packages/core/src/registries/registries.test.ts` or nearby catalog tests

## Research findings

No external host research is required before implementing the core domain taxonomy because the domain list is a project decision. External host mapping is deferred to Phase 8.5 and Phase 8.10.

## Validation plan

- `npm run typecheck`
- focused catalog/registry tests
- `npm run sdd -- agent-capabilities validate`

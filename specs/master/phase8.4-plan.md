# Phase 8.4 Plan — SDD-native Baseline Capability Packs

## Implementation strategy

1. Add baseline pack metadata for each required professional domain.
2. Keep packs thin: summary, triggers, load policy, context budget, provenance, outputs, forbidden uses.
3. Reuse existing catalog validation and extend it for required professional pack coverage.
4. Ensure CLI output remains compact and does not inline full material.

## Likely files

- `packages/core/src/registries/agent-capability-catalog.ts`
- optional extraction to `packages/core/src/capabilities/baseline-packs.ts` if the catalog file becomes too large
- catalog and CLI regression tests

## Design constraint

Baseline packs are SDD-native. Claude Code skill projection is not the baseline representation and should only appear as an optional adapter/export path in later phases.

## Validation plan

- catalog validation tests
- `npm run sdd -- agent-capabilities list`
- `npm run sdd -- agent-capabilities validate`

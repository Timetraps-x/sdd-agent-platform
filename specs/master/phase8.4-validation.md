# Phase 8.4 Validation — SDD-native Baseline Capability Packs

## Status

PASS — SDD-native baseline capability packs are implemented for all 11 professional domains; focused registry tests, capability-pattern tests, typecheck, and CLI catalog validation/list smokes passed.

## Required validation layers

### 1. Baseline pack coverage

- Each required professional domain has at least one baseline pack.
- Each pack declares trigger stages, load policy, source/provenance, context budget, outputs, and forbidden use.

### 2. SDD-native boundary

- Baseline packs are not generated Claude Code skill projections.
- Pack output is advisory/review/evidence-planning only.

### 3. Validation commands

```powershell
npm run typecheck
npm test -- --test-name-pattern "capability|agent-capabilities"
npm run sdd -- agent-capabilities list
npm run sdd -- agent-capabilities validate
```

Observed evidence:
- `node --test --import tsx "packages/core/src/registries/registries.test.ts"` passed 17/17.
- `npm run typecheck` passed.
- `npm test -- --test-name-pattern "capability|agent-capabilities"` passed 272/272.
- `npm run sdd -- agent-capabilities validate` returned valid=true with capabilities=19, material_packs=16, command_mappings=7.
- `npm run sdd -- agent-capabilities list` showed all 11 `baseline-*` SDD-native professional packs while keeping compact text output.

## Completion rule

Mark PASS only when all domains have compact, provenance-backed SDD-native packs and validation passes.

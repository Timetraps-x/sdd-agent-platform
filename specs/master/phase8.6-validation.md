# Phase 8.6 Validation — Capability Routing and Progressive Disclosure Runtime

## Status

PASS — route decisions now include advisory capability selections, bounded material packs, rejected external sources with reasons, evidence requirements, and permission ceilings; progressive disclosure keeps simple tasks narrow and does not invoke external tools.

## Required validation layers

### 1. Routing coverage

- Simple tasks select narrow capability sets.
- UI/UX, frontend, backend, DB/data, security, performance, observability, release, and testing tasks trigger relevant domains.
- Rejected external sources include reasons.

### 2. Progressive disclosure

- Default routing output does not inline all baseline pack material.
- Context selection respects context budget.

### 3. Validation commands

```powershell
node --test --import tsx packages/core/src/router/route-sdd-task.test.ts
npm run typecheck
npm run sdd -- agent-capabilities validate
```

Observed evidence:
- `node --test --import tsx "packages/core/src/router/route-sdd-task.test.ts"` passed 7/7.
- `npm run typecheck` passed.
- `npm run sdd -- agent-capabilities validate` returned `valid=true` with capabilities=19, material_packs=16, command_mappings=7.
- `npm run sdd -- tasks route ONBOARDING-1 --branch master --json` returned the expected missing-task blocked route for the current master docs and still exposed `capabilityDecision` with rejected external source reasons.

## Completion rule

Mark PASS only when routing is explainable, bounded, and lifecycle-risk authority remains separate.

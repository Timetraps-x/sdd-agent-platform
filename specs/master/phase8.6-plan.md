# Phase 8.6 Plan — Capability Routing and Progressive Disclosure Runtime

## Implementation strategy

1. Extend route projection with capability decision fields.
2. Select professional domains from task metadata, risk tags, affected files, stage, and context budget.
3. Select baseline packs only when triggered.
4. Record considered/rejected external sources with reasons.
5. Keep lifecycle risk decision authoritative and capability routing advisory.

## Likely files

- `packages/core/src/router/routing.ts`
- `packages/core/src/router/route-projection.ts`
- `packages/core/src/router/route-sdd-task.ts`
- `packages/core/src/router/runtime-inspection.ts`
- `packages/core/src/context-offload/runtime.ts`
- `packages/core/src/status/project-status.ts`

## Routing shape

The route result should expose enough JSON for automation while default text remains compact: selected domains, selected packs, rejected sources, reasons, evidence requirements, and permission ceiling.

## Validation plan

- route-sdd-task tests for backend/frontend/ui/security/db/release examples
- context/offload focused tests if context selection changes

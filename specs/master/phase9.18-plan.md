# Phase 9.18 Plan — Stage Route Binding and Re-entry Rules

## Approach

Add a shared stage binding layer above stage execution. The binding layer resolves local targets and returns runtime-visible outcomes; it does not decide lifecycle or mutate the active graph.

## Steps

1. Define `StageRouteBinding` and binding statuses.
2. Implement shared target resolution over accepted tasks, stages, gates, evidence sets, and ship scope.
3. Connect `/sdd:do` natural-language task lookup to accepted tasks.
4. Connect `/sdd:tasks` and `/sdd:test` to bundle-internal target runtime stages.
5. Add re-entry packet support after lifecycle decision.
6. Update status/instruction outputs to expose binding failures and next actions.
7. Validate with real CLI flows for task id, task title, ambiguity, and boundary-expanding input.

## Constraints

- Target resolution must be generic over accepted workflow objects.
- The binding layer cannot create tasks, specs, or lifecycle decisions.
- Runtime remains responsible for stage legality, freshness, blockers, and gates.

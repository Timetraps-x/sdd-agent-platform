# Phase 9.18 Tasks — Stage Route Binding and Re-entry Rules

## PHASE9.18-1 — Add StageRouteBinding model

### Acceptance

- Binding records entry, bundle, target runtime stage, user text, status, matched refs, next action, and reasons.
- Binding status covers bound, ambiguous, not found, stale upstream, boundary expanding, and blocked.

## PHASE9.18-2 — Implement generic target resolution

### Acceptance

- Task id, task title, task acceptance text, stage target, gate target, evidence set, and ship scope can be searched through one resolver shape.
- Resolution returns unique, ambiguous, none, stale, or boundary-expanding.
- No hardcoded business phrase is required for login-style task binding.

## PHASE9.18-3 — Connect command bundles

### Acceptance

- `/sdd:tasks` can bind to `tasks` or `verifies` as target runtime stage.
- `/sdd:test` can bind to `test` or `goal-verify` as target runtime stage.
- `/sdd:do` binds only to accepted task boundary.

## PHASE9.18-4 — Validate re-entry

### Acceptance

- Boundary-expanding stage input routes to lifecycle decision.
- After lifecycle decision, re-entry can resume the original bundle/target runtime stage when still legal.

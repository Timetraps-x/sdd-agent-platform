# Phase 9.17 Tasks — Lifecycle/Risk Entry Authority

## PHASE9.17-1 — Define authority entries

### Acceptance

- `/sdd` and `/sdd:spec` are the only documented lifecycle/risk decision entries.
- `LifecycleRiskDecision.sourceEntry` cannot be a stage-local entry.
- Stage close/do/test paths consume the active decision instead of synthesizing one.

## PHASE9.17-2 — Define route-to-lifecycle-decision

### Acceptance

- Stage-local commands can produce `route_to_lifecycle_decision` when user text changes goal, scope, risk, or acceptance.
- The route records the original text, source entry, detected change class, recommended lifecycle entry, and re-entry target.
- Ambiguous text routes to clarification or lifecycle decision, not implementation.

## PHASE9.17-3 — Update instruction and generated entry surfaces

### Acceptance

- `/sdd:do`, `/sdd:tasks`, `/sdd:test`, and `/sdd:ship` describe local binding and runtime status checks only.
- Generated entries do not say they perform lifecycle risk decision.
- Entry text points to runtime status/nextIntent for legality.

## PHASE9.17-4 — Validate authority boundary

### Acceptance

- Focused tests cover lifecycle entry creation and stage-local rejection/route behavior.
- Real CLI validation shows `/sdd:do 做登录` resolves against accepted tasks or routes back instead of changing lifecycle.

# Phase 9.17 Plan — Lifecycle/Risk Entry Authority

## Approach

Document and then implement a narrow authority split: lifecycle/risk decisions are centralized in `/sdd` and `/sdd:spec`; all other command entries are stage-local binders.

## Steps

1. Add lifecycle/risk entry authority model to docs and instruction contracts.
2. Define `RouteToLifecycleDecision` for stage-local boundary expansion.
3. Update generated entry text so stage entries do not claim full risk/lifecycle authority.
4. Update runtime/CLI code paths that currently synthesize lifecycle decisions during stage close or task orchestration.
5. Persist lifecycle decisions and re-decision audit in SQLite runtime projections/events.
6. Add tests proving stage entries consume existing lifecycle decisions and route back on scope/risk/acceptance changes.
7. Validate with real CLI/generated entry flows.

## Constraints

- Do not make `/sdd:do` or `/sdd:test` run full lifecycle risk classification.
- Do not silently create a new active lifecycle graph from a stage-local command.
- Do not implement compatibility shims for old heavy stage-entry behavior.
- Do not move semantic contract bodies into SQLite.

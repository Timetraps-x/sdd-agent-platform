# Phase 9.21 Validation — Truth Reconciliation Routing and Minimal Rework Frontier

## Required validation

Automated checks completed:

```text
node --test --import tsx packages/core/src/truth-reconciliation.test.ts  # PASS 3/3
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts  # PASS 18/18
node --test --import tsx packages/core/src/status/project-status.test.ts  # PASS 14/14
node --test --import tsx packages/core/src/lifecycle/ship.test.ts  # PASS 1/1
node --test --import tsx packages/core/src/stage-collaboration.test.ts  # PASS 57/57
npm run build  # PASS
```

Real LLM-style validation scenarios:

1. Docs-only drift after goal-verify:
   - Goal verification finds accepted reality correct but `spec.md`/`tasks.md` stale.
   - Runtime routes to owner stage for doc catch-up.
   - Reconciliation preserves accepted do/test evidence when semantic impact is none or bounded.
   - Ship can proceed after truthAlignment returns aligned.

2. Code-gap partial rerun after goal-verify:
   - Goal verification finds implementation mismatch for one task.
   - Runtime routes to the affected do/test frontier only.
   - New do/test run is appended; unaffected accepted evidence remains selected.
   - Polluted evidence is superseded or quarantined and not consumed by ship.

3. Material acceptance/scope change:
   - Runtime routes to spec/tasks/verifies owner stage as appropriate.
   - Downstream frontier invalidates only affected stages.

## Result

COMPLETED — Phase 9.21 implementation and focused validation passed.

Implemented evidence:

- `packages/core/src/truth-reconciliation.ts` defines drift taxonomy, owner-stage routing, preserved/superseded accepted evidence refs, minimal frontier, and projection persistence.
- `packages/core/src/workflow-state/resolve.ts` records `TruthReconciliationDecision` from non-aligned truthAlignment and routes `nextIntent` to `reconcile_truth` before ordinary validation/goal-verify/ship readiness.
- `packages/core/src/status/project-status.ts`, `packages/cli/src/commands/status.ts`, and `packages/cli/src/renderers/workflow.ts` expose reconciliation state and prevent full-stage-chain ship routing from masking unresolved drift.
- `packages/core/src/lifecycle/ship.ts` blocks ship readiness on unresolved reconciliation and points to the owner-manager next command.
- Added focused tests for taxonomy/frontier, resolver projection/routing, command-bundle mapping, status precedence, ship dry-run blocking, and stage-collaboration regression.

Scenario status:

- Docs-only catch-up is covered at taxonomy/routing level: semantic impact `none` preserves accepted reality refs and routes to the owner document stage/bundle.
- Implementation mismatch is covered at taxonomy/routing/ship-blocking level: material drift supersedes accepted reality refs and routes to `do -> test -> goal-verify -> ship` without `sync-back`.
- Full real CLI/LLM target-effect matrix remains scheduled under Phase 9.22, including append-only repeated do/test pollution scenarios.

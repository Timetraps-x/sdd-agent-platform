# Phase 9.21 Plan — Truth Reconciliation Routing and Minimal Rework Frontier

## Approach

Build reconciliation as a runtime projection plus owner-stage routing policy. Use deterministic freshness and consumer edges for structural invalidation, and require agent/stage-manager evidence for semantic-impact classification.

## Steps

1. Define truth drift classes and owner-stage mapping.
2. Define `TruthReconciliationDecision` projection and nextIntent output.
3. Connect truthAlignment drift to reconciliation routing.
4. Compute minimal rework frontier from changed refs, consumer edges, accepted evidence sets, and semantic impact.
5. Ensure do/test reruns are append-only and can preserve selected prior evidence.
6. Surface route reasons in status/doctor.
7. Validate docs-only drift and code-gap partial rerun with real stage flows.

## Constraints

- Do not auto-edit Markdown from runtime.
- Do not equate hash change with material semantic change.
- Do not preserve evidence when semantic impact is material.
- Do not overwrite old do/test evidence.

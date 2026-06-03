# Phase 9.13 Plan — Truth Reconciliation and Evidence Selection

## Approach

Reuse existing runtime store evidence primitives before adding new storage. Add a stage-level accepted evidence read model that can map existing selections into active/superseded/rejected/quarantined/stale groups.

## Implementation steps

1. Audit existing `artifact_payloads`, `evidence_sets`, `evidence_set_items`, `selection_pointers`, and `resolveRuntimeSelectedEvidence()` usage.
2. Add stage-level accepted evidence set read model and helper functions.
3. Extend close/read models to consume accepted selections instead of scanning all stage Markdown as active truth.
4. Add truthReconciliation decision projection with semantic-impact and preserved/superseded refs.
5. Wire invalidation frontier logic into nextIntent/status summaries.
6. Add pollution regression fixtures for rejected/superseded/quarantined evidence.

## Constraints

- Do not delete or rewrite old Markdown evidence.
- Do not make runtime author reconciliation Markdown.
- Do not rerun the full chain solely because a raw hash changed.

## Verification

- Stage collaboration tests for accepted evidence selection.
- Workflow gate packet/hard-check regressions where relevant.
- Status/nextIntent regression for minimal rerun route.

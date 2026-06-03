# Phase 9.14 Spec — Ship Gate from Truth Alignment

## Goal

Make `ship` readiness consume accepted goal verification plus truthAlignment/truthReconciliation projections instead of the removed `sync-back -> ship` handoff.

## Requirements

- `ship close` requires a validated ship collaboration contract, fresh accepted upstream evidence, and aligned or reconciled truth.
- Missing, stale, drifted, or material-unresolved truthAlignment blocks ship readiness.
- A validated truthReconciliation decision may preserve accepted evidence when semantic impact is `none` or bounded and the invalidation frontier is resolved.
- Ship closure refs include truthAlignment/reconciliation refs and accepted evidence selection refs.
- Active happy-path output must not require `runs/<branch>/sync-back/*.md`, `.sdd/runs/<branch>/evidence/artifacts`, or generic `artifacts/*.md`.

## Out of scope

- External release side effects such as publish, push, tag, release, or deployment.
- Runtime-authored release/readiness Markdown.
- Human risk acceptance UX beyond recording runtime-readable gate state.

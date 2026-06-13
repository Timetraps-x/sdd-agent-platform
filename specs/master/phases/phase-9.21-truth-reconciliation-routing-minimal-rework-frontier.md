# Phase 9.21 — Truth Reconciliation Routing and Minimal Rework Frontier

## 定位

Phase 9.21 turns truth drift into explicit runtime routing and minimal rework decisions.

When declared SDD truth and accepted reality diverge, runtime should route to the owning stage and smallest affected frontier rather than blindly rerunning the whole workflow.

## 依赖

- Phase 9.12 truthAlignment projection.
- Phase 9.13 truth reconciliation and evidence selection.
- Phase 9.20 accepted evidence gate authority.

## 范围

- Define truth drift classes: documentation catch-up, clarification, acceptance change, scope change, implementation mismatch, validation mismatch, and gate-policy mismatch.
- Define `TruthReconciliationDecision` and its relation to truthAlignment.
- Define minimal rework frontier from changed refs, consumer edges, accepted evidence pointers, stale refs, semantic impact, and owner stage.
- Route nextIntent to the owner stage or affected bundle.
- Preserve append-only do/test runs while isolating superseded or polluted evidence.

## 非目标

- Do not auto-apply semantic Markdown edits from runtime.
- Do not treat every hash change as full-chain invalidation.
- Do not let docs-only reconciliation silently preserve evidence when semantic impact is material.
- Do not overwrite previous do/test evidence when implementation direction was wrong.

## 交付物

- `../phase9.21-spec.md`
- `../phase9.21-plan.md`
- `../phase9.21-tasks.md`
- `../phase9.21-validation.md`
- Truth reconciliation routing and minimal rework frontier contract.

## 验收标准

- Every truth drift state maps to an explicit nextIntent or blocker.
- Runtime explains why a particular owner stage/frontier is selected.
- Docs-only catch-up can preserve accepted evidence when semantic impact is none or bounded and hashes are refreshed through the owning stage.
- Material scope/acceptance/implementation drift invalidates the affected downstream frontier only.
- Repeated do/test attempts remain append-only and downstream gates consume selected active evidence only.

## 可被下游引用的产物

- `TruthReconciliationDecision` contract.
- Minimal rework frontier rule.
- Drift-to-nextIntent routing matrix.

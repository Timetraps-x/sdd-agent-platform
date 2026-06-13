# Phase 9.16 Tasks — Command Bundle Routing and Intra-Entry Stage Automation

## PHASE9.16-1 — Add command bundle routing model

### Acceptance

- Bundle map covers `spec`, `plan`, `tasks`, `do`, `test`, and `ship`.
- `tasks` maps to `tasks -> verifies`.
- `test` maps to `test -> goal-verify`.
- Routing exposes `targetRuntimeStage`, `resumeMode`, and `canonicalCommand`.

## PHASE9.16-2 — Update next intent and status projection

### Acceptance

- Status can recommend a bundle while pointing at an internal runtime stage.
- Test completion does not skip missing `goal-verify` or unresolved truthAlignment.
- Truth reconciliation can route to the owning bundle and runtime substage.

## PHASE9.16-3 — Update instructions and generated command entries

### Acceptance

- `/sdd:tasks` text documents `tasks close` and `verifies close` as the bundle path.
- `/sdd:test` text documents test evidence/close and `goal-verify close` as the bundle path.
- No generated entry introduces `/sdd:verifies` or `/sdd:goal-verify`.
- Do/test instruction text uses `runs/<branch>/<stage>/*.md`, not legacy `artifacts/*.md` happy-path evidence.

## PHASE9.16-4 — Update CLI help and workflow gate registry

### Acceptance

- Help describes command bundles without saying tasks owns `verify.md` directly.
- Workflow gate metadata no longer advertises old run-relative artifacts as required happy-path evidence.

## PHASE9.16-5 — Validate projections

### Acceptance

- Focused tests and build pass.
- Real package install/init generates the expected slash entries.
- Generated `/sdd:tasks` and `/sdd:test` entries plus CLI instruction output align with runtime close behavior.
- Validation scans confirm no `.sdd/runs/<branch>/evidence/artifacts`, generic `artifacts/*.md`, or sync-back happy-path semantics in new entries.

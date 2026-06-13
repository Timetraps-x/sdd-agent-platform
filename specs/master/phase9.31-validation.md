# Phase 9.31 Validation — Document Hash Boundary and Metadata Simplification

## Validation intent

This validation file records the checks required before Phase 9.31 can be marked complete. It must be updated with real command output and stage-flow evidence after implementation.

## Required checks

| Check | Required evidence | Status |
|---|---|---|
| Normalized hash golden tests | Unit test output covering `normalized-markdown-v1` edge cases | passed — `npm test` includes `normalizeMarkdownContentV1 applies conservative formatting normalization` |
| Spec/plan stale behavior | Focused test proving formatting/runtime metadata changes do not strict-stale downstream, meaningful changes do | passed — `npm test` includes `spec and plan contract hashes ignore runtime metadata and formatting noise only` and status stale metadata coverage |
| Metadata simplification | Scan or test proving new `specs/<branch>/*.md` close paths do not write `based_on_*` runtime metadata | passed — verify/stage-close/doctor focused coverage confirms legacy `based_on_*` is ignored and not regenerated |
| Accepted edge boundary | Test proving close/explicit accept writes accepted edges and doctor repair does not | passed — stage close tests cover accepted handoff/hash drift rejection; doctor tests cover no legacy based_on repair/materialization |
| Doctor repair current state | Test proving repair rebuilds observed state but does not mark stale truth accepted | passed — focused doctor tests plus real `sdd doctor --branch master --latest-only --compact-json` report current state and safe next actions without repair mutation |
| Evidence path boundary | Status/doctor/stage-flow evidence proving active stage evidence refs are `.sdd/runs/<branch>/<stage>/*.md`, not root `runs/` | passed — execution, context, status, CLI regression, and full test suite assert `.sdd/runs/<branch>/<stage>/*.md` refs and no active root `runs/` refs |
| Real stage flow | Real CLI/generated-entry/LLM-style stage flow after implementation | passed for CLI/generated-entry smoke: `sdd status --branch master --compact-json`, `sdd doctor --branch master --latest-only --compact-json`, and `sdd tasks inspect PHASE6.10-1 --branch master --compact-json`; no external LLM host was invoked in this local verification |

## Recorded evidence

- `node --test --import tsx "packages/core/src/artifacts/sdd-result.test.ts" "packages/core/src/context/context-build.test.ts" "packages/core/src/governance/policy.test.ts" "packages/core/src/lifecycle/decision-gate.test.ts"` — 23 tests passed, 0 failed.
- `npm test` — build succeeded, 423 tests passed, 0 failed.
- `npm run sdd -- status --branch master --compact-json` — real CLI status resolved `branch=master`, kept `--branch` routing, reported `evidenceSurface=[".sdd/runs/<branch>/test/*.md"]`, and did not depend on legacy `based_on_*` for stale decisions.
- `npm run sdd -- doctor --branch master --latest-only --compact-json` — real CLI doctor returned FAIL for existing repository state such as modified AI entries/capability/spec collaboration, while Phase 9.31-relevant checks reported `.sdd/runs/<branch>/<stage>` availability, `document_chain` PASS, and `mixed_version_recovery legacy_artifacts=none` with no automatic promotion of stale truth.
- `npm run sdd -- tasks inspect PHASE6.10-1 --branch master --compact-json` — real CLI task routing resolved the configured branch task and preserved branch-specific source location.


## Non-acceptable validation

- Direct internal imports only.
- Mock-only evidence.
- A scan that does not exercise stale behavior.
- Any validation that silently rewrites downstream accepted edges.
- Any validation that reintroduces active root `runs/` evidence.

## Final result

Phase 9.31 validation passed for deterministic hash/metadata boundary, legacy `based_on_*` ignore semantics, doctor current-state-only behavior, `.sdd/runs/<branch>/<stage>` evidence boundary, and real CLI status/doctor/task routing smoke. Existing doctor FAIL checks are pre-existing repository state diagnostics and were not auto-repaired.

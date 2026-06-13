# Phase 9.33 Validation — Artifact Governance and Evidence Hygiene

## Validation intent

This validation file records the checks required before Phase 9.33 can be marked complete. It must be updated with real command output and real stage-flow evidence after implementation.

## Required checks

| Check | Required evidence | Status |
|---|---|---|
| 9.32 dependency | Status/inspect/doctor/gate surfaces can consume Phase 9.32 route/work-order/evidence/diagnostic projections before writer removal | pending |
| Evidence role classification | Tests proving selected/reported refs are classified as accepted truth, primary, reasoning, projection, diagnostic, derived, or legacy | pending |
| Gate filtering | Tests proving derived, diagnostic, legacy, PASS-log, index, raw latest, and manager recommendation refs cannot satisfy primary evidence obligations | pending |
| PASS output policy | Tests proving PASS output keeps only compact metadata by default and full output is retained only for explicit evidence or failure/blocker cases | pending |
| Test-index removal | Tests proving `test-index-*` is not written into selected evidence, handoff refs, result indexes, or required artifacts | pending |
| Diagnostic retention | Tests proving FAIL/BLOCKED/TIMEOUT/error/truncation/unsafe-cache diagnostics remain inspectable | pending |
| Doctor reporting | Doctor tests proving unsafe artifact authority usage is reported without repair promotion | pending |
| Read-model lookup | Status/inspect tests proving users and AI can find selected primary evidence without scanning raw run directories | pending |
| Real stage flow | Real do/test/goal-verify/ship validation proving cleanup does not stall normal workflow | pending |

## Required real-flow matrix

| Scenario | Expected result | Status |
|---|---|---|
| Clean do/test path | selected primary evidence remains discoverable after PASS logs are suppressed | pending |
| Failed validation | failure stdout/stderr diagnostic payload remains available through inspect/doctor | pending |
| Test index lookup | equivalent test index data is available as read model only, not evidence artifact | pending |
| Legacy refs present | root `runs/...` and `artifacts/...` refs are diagnostic-only and cannot close/ship | pending |
| Derived summary present | acceptance coverage or command summary cannot satisfy primary required evidence | pending |
| Manager closure present | manager recommendation supports closure request but cannot complete stage alone | pending |
| Ship readiness | task-level readiness is not reported as full feature ship readiness | pending |

## Target effect validation map

| Target effect | Validation method | Required observable evidence | Failure condition |
|---|---|---|---|
| TE-1 cleanup starts only after 9.32 lookup surfaces are stable | Run dependency checks for status/inspect/doctor/gate consumers | selected evidence, diagnostic refs, and work-order/evidence projections are queryable without raw artifact scans | PASS/test-index writers are removed before consumers can locate evidence and diagnostics |
| TE-2 selected primary evidence remains discoverable | Run status/inspect/evidence-selected queries after do/test flow | selected primary refs and roles are visible through runtime-backed surfaces | user/AI must scan `.sdd/runs` manually to determine accepted evidence |
| TE-3 PASS logs are not default artifacts | Run successful validation command | only compact command metadata/digests are retained unless output text is declared primary evidence | full PASS stdout/stderr appears as stage evidence, selected evidence, handoff ref, or result-index artifact |
| TE-4 failure diagnostics remain inspectable | Run FAIL/BLOCKED/TIMEOUT/error/truncation/unsafe-cache scenarios | diagnostic payload refs are available through inspect/doctor and marked diagnostic-only | failure output is lost, or retained output can satisfy primary evidence obligations |
| TE-5 test-index is read-model-only | Run test/goal verification path and inspect refs | test index data appears only through runtime read models when consumed | `test-index-*` appears in selected evidence, handoff refs, required artifacts, gate outcomes, or result indexes |
| TE-6 non-primary refs cannot satisfy gates | Submit derived, diagnostic, legacy, raw latest, PASS-log, index, and manager recommendation refs | gate rejects each with role-specific reason | any non-primary/non-selected ref satisfies primary required evidence |
| TE-7 doctor reports unsafe authority without repair promotion | Run doctor/repair on legacy and derived misuse fixtures | doctor reports misuse; repair suggests or rebuilds diagnostics only | repair accepts evidence, closes stage, rewrites refs, or refreshes stale truth |
| TE-8 real flow remains unstalled after cleanup | Run real do/test/goal-verify/ship flow after writer removal | flow reaches expected readiness with selected evidence and diagnostics discoverable | normal flow stalls because PASS/test-index/derived artifacts were removed |


## Non-acceptable validation

- Deleting writers before read-model consumers exist.
- Scan-only validation that does not exercise gates.
- Mock-only evidence role tests without status/inspect/doctor/gate consumers.
- Validation that loses failure diagnostics.
- Validation that silently promotes legacy, derived, or diagnostic refs.
- Validation that claims real flow success while users/AI cannot locate selected primary evidence.

## Recorded evidence

Pending implementation.

## Final result

Pending implementation.

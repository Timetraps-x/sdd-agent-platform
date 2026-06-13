# Phase 9.33 Tasks — Artifact Governance and Evidence Hygiene

## T1 — Confirm runtime-backed evidence lookup surfaces

```sdd-task
id: PHASE9.33-T1
title: Confirm Phase 9.32 runtime-backed evidence lookup surfaces
status: pending
verification: PHASE9.33-V1
```

Confirm selected evidence, test run/read-model, acceptance map, and diagnostic ref surfaces are available before removing writers.

Acceptance:

- Status/inspect/doctor can locate selected primary evidence without raw directory scans.
- Diagnostic refs for failures/blockers remain queryable.
- Missing 9.32 projections block behavioral cleanup work.

## T2 — Add evidence role classification

```sdd-task
id: PHASE9.33-T2
title: Classify selected and reported evidence refs by authority role
status: pending
verification: PHASE9.33-V2
```

Classify refs as accepted truth, primary evidence, reasoning/handoff, runtime projection, diagnostic payload, derived evidence, or legacy diagnostic ref.

Acceptance:

- Status, inspect, gate, handoff, and doctor outputs include or can derive evidence role.
- Unknown or legacy refs default to diagnostic-only, not primary evidence.

## T3 — Strengthen gate filtering

```sdd-task
id: PHASE9.33-T3
title: Prevent non-primary refs from satisfying gate obligations
status: pending
verification: PHASE9.33-V3
```

Ensure derived, diagnostic, legacy, PASS-log, index, raw latest, and manager recommendation refs cannot satisfy primary required evidence.

Acceptance:

- Gate tests reject non-primary roles.
- Candidate fallback remains diagnostic only.
- Manager closure request still supports reasoning but cannot close alone.

## T4 — Remove PASS log and test-index artifact paths safely

```sdd-task
id: PHASE9.33-T4
title: Remove default PASS logs and test-index artifacts from active evidence paths
status: pending
verification: PHASE9.33-V4
```

Stop writing PASS logs and `test-index-*` artifacts into selected evidence, handoffs, result indexes, and required artifacts after read-model consumers exist.

Acceptance:

- PASS output persists only compact metadata unless explicitly declared primary evidence.
- `test-index-*` appears only as read model data when consumed.
- FAIL/BLOCKED/TIMEOUT/error diagnostics remain accessible.

## T5 — Update doctor and repair behavior

```sdd-task
id: PHASE9.33-T5
title: Report unsafe artifact authority without promoting refs
status: pending
verification: PHASE9.33-V5
```

Make doctor report legacy/derived/diagnostic misuse and diagnostic bloat while keeping repair non-authoritative.

Acceptance:

- Doctor reports root `runs/...`, legacy `artifacts/...`, derived-as-primary, and PASS/index-as-primary cases.
- Repair does not accept evidence, close stages, rewrite refs, or refresh stale truth.

## T6 — Validate real flow after cleanup

```sdd-task
id: PHASE9.33-T6
title: Validate evidence hygiene through real do/test/goal-verify/ship flow
status: pending
verification: PHASE9.33-V6
```

Run focused tests and a real stage-flow validation after cleanup.

Acceptance:

- Normal flow does not stall after low-value artifacts are removed.
- Users and AI can locate selected primary evidence and retained diagnostics through runtime-backed surfaces.
- Ship readiness distinguishes task-level readiness from feature-level readiness.

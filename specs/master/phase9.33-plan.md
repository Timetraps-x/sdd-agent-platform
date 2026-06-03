# Phase 9.33 Plan — Artifact Governance and Evidence Hygiene

## Implementation order

1. Confirm Phase 9.32 active runtime contract consumers are stable.
2. Add or confirm runtime read models for selected evidence, test runs/steps, acceptance maps, and diagnostic refs.
3. Add consumer surfaces that read those models instead of PASS logs, `test-index-*`, raw latest files, or derived summaries.
4. Classify selected/reported refs with Evidence Role Contract.
5. Strengthen gate filtering so only selected accepted primary evidence can satisfy primary obligations.
6. Stop adding PASS logs and `test-index-*` artifacts to selected evidence, handoff refs, gate outcomes, and result indexes.
7. Remove default PASS log and `test-index-*` artifact writes after real flow proves diagnostics remain discoverable.
8. Update doctor/status/inspect to report legacy/derived/diagnostic misuse without promoting refs.
9. Run focused evidence role/gate/diagnostic tests plus real do/test/goal-verify/ship validation.

## Design details

### Phase 9.32 dependency

This phase must not remove or downgrade active evidence writers until Phase 9.32 exposes stable runtime-backed lookup and blocker surfaces:

- `LifecycleRouteProjection` for graph legality and legal next action.
- `StageWorkOrderProjection` for required outputs and schemas.
- `EvidenceSelectionProjection` for selected accepted refs.
- `DiagnosticProjection` for blocker and retained diagnostic payload refs.

If any of those surfaces are missing for the path being changed, Phase 9.33 work is limited to documentation or diagnostic-only reporting.

### Evidence role classification

Every ref that appears in status, inspect, gate, handoff, doctor, or selected evidence output must be classified as one of:

- accepted truth;
- primary stage evidence;
- reasoning / handoff evidence;
- runtime projection;
- diagnostic payload;
- derived evidence;
- legacy diagnostic ref.

Gate code must reject refs whose role is not accepted truth or selected primary stage evidence for the current obligation.

### PASS output and diagnostic retention

Successful command output should not create full Markdown/log artifacts by default. Runtime may retain compact metadata such as command identity, exit code, duration, cache status, output digests, and byte counts.

Full stdout/stderr is retained only for FAIL, BLOCKED, TIMEOUT, command error, truncation, unsafe cache, or validation units that explicitly declare output text as primary evidence.

### Test-index boundary

`test-index-*` is a read model, not evidence. It must not appear in selected evidence, handoff refs, gate outcomes, result indexes, or required artifacts. Equivalent information is exposed through runtime-backed status/inspect surfaces only when a consumer needs it.

### Doctor and repair

Doctor may report root `runs/...`, legacy `artifacts/...`, derived-as-primary misuse, diagnostic bloat, and task-level readiness being described as feature-level ship readiness. Repair must not accept, close, rewrite refs, refresh stale truth, or promote diagnostic/legacy/derived refs.

## Risk controls

- Do not delete writers before consumers can locate selected evidence and diagnostics through runtime read models.
- Keep manager/review/context artifacts when they carry useful reasoning, but keep them non-authoritative.
- Avoid replacing evidence artifacts with runtime-only pseudo artifacts.
- Preserve failure diagnostics needed for active rework.
- Validate real flow after removal, not just scans.

## Verification plan

- Evidence role classification tests.
- Selected evidence read-model tests.
- Gate filtering tests for derived/diagnostic/legacy/PASS/index refs.
- Diagnostic retention tests for PASS vs FAIL/BLOCKED/TIMEOUT/error/truncation/unsafe-cache.
- Doctor/reporting tests for unsafe authority usage.
- Real do/test/goal-verify/ship validation proving normal flow remains inspectable and unstalled.

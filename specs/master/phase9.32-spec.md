# Phase 9.32 Spec — Artifact Governance and Evidence Hygiene

## Goal

Make stage evidence consumable without generating, retaining, or promoting low-value artifacts, derived summaries, legacy refs, or manager recommendations as gate truth.

Phase 9.32 keeps the normal SDD flow unblocked by preserving useful review/context/manager evidence, while removing default PASS logs, test-index artifacts, capability diagnostic sections, legacy ref bridge artifacts, and other non-load-bearing outputs from the active evidence path. Diagnostic/projection data should exist only when a current consumer needs it and only in the smallest sufficient form.

## Problem

Phase 9.31 fixed document hash and metadata authority, but real project evidence shows another authority ambiguity:

```text
root runs summary / legacy artifacts / runtime-only payloads / derived coverage / manager closure
  -> all look like formal evidence
  -> downstream gate or human reader may treat the wrong surface as accepted truth
  -> command PASS, duplicate latest artifacts, or partial task readiness can mask stale or incomplete validation
```

The issue is not that every artifact is useless. Review, context, and manager artifacts often contain important professional judgment. The issue is that the runtime must remove non-load-bearing outputs by default and encode which remaining artifacts are authoritative, diagnostic, derived, or advisory.

## Required model

Phase 9.32 separates seven evidence roles and adds three runtime contracts that make removal safe:

| Role | Meaning | Gate use |
|---|---|---|
| accepted truth | SQLite close record, accepted edge, gate state, selected evidence pointer | authoritative |
| primary stage evidence | selected `.sdd/runs/<branch>/<stage>/*.md` evidence with frontmatter contract | may satisfy gate |
| reasoning / handoff evidence | context, review, manager closure request, collaboration contract | supports closure only |
| runtime projection | test runs/steps, capability health, status read model when currently consumed | status/doctor/read model only; do not create standalone artifacts |
| diagnostic payload | failed command output, blocked gap details, repair diagnostics | diagnosis/rework only; retain only while useful |
| derived evidence | acceptance coverage summary, command summary, cache/profile/context package | remove by default unless a consumer needs the summary; cannot replace primary evidence |
| legacy diagnostic ref | root `runs/...`, `artifacts/...`, old evidence/artifacts refs | report only; no bridge artifact |

Runtime contracts:

| Contract | Purpose | Required consumer |
|---|---|---|
| Evidence Role Contract | Classifies every selected or reported ref as primary, reasoning, projection, diagnostic, derived, or legacy | gate, doctor, status |
| Selected Evidence Read Contract | Exposes the current runtime-selected primary evidence set without scanning `.sdd/runs` | status, inspect, ship gate, AI instructions |
| Diagnostic Retention Contract | Defines when diagnostic payloads are written, queried, and pruned/ignored | test inspect, doctor, repair/rework |

## Functional requirements

1. Keep `.sdd/runs/<branch>/<stage>/*.md` as the only active stage evidence Markdown surface.
2. Treat root `runs/...`, `artifacts/...`, and `.sdd/runs/<branch>/evidence/artifacts/...` as legacy diagnostic refs unless an explicit migration action re-authors canonical evidence.
3. Gate checks must consume runtime-selected accepted evidence sets / selection pointers, not directory scans, latest-written files, legacy fallback, or any PASS artifact.
4. Derived evidence must not satisfy primary required evidence obligations.
5. PASS command output must not be materialized by default, including as stage evidence, runtime-only pseudo artifact, or selected evidence ref.
6. FAIL, BLOCKED, TIMEOUT, command error, truncation, unsafe cache, and explicit output-as-evidence validations may keep full diagnostic payloads, but only while they are needed for diagnosis/rework.
7. `test-index-*` artifacts must be removed from the evidence path; expose test indexes only as runtime read models when a CLI/API consumer requires them.
8. Capability classification must be surfaced through status, doctor, or runtime projection only when needed, not embedded into validation Markdown as acceptance proof.
9. Manager closure artifacts remain valid reasoning and closure-request artifacts, but they cannot close a stage without runtime-computable accepted evidence and gate state.
10. Goal/ship outputs must distinguish task-level readiness from feature-level ship readiness.
11. Doctor may report unsafe artifact authority usage, but repair must not promote legacy/derived/diagnostic refs to accepted truth.
12. Status/inspect surfaces must expose the runtime-selected primary evidence set so users and AI do not need to infer truth from raw `.sdd/runs` files.
13. Diagnostic payloads must have explicit lifecycle rules: write on FAIL/BLOCKED/TIMEOUT/error/truncation/unsafe-cache/output-as-evidence, query through inspect/doctor, and never become primary evidence by retention alone.

## PASS command output policy

For successful commands, do not persist full command output by default. If auditability requires a record, persist only compact metadata in runtime tables/read models:

- command identity and argv/shell。
- status, exit code, signal。
- duration, timeout/truncation flags。
- cache status/key/unsafe reasons。
- stdout/stderr digest and byte counts。

Do not create a PASS log artifact or runtime-only pseudo artifact unless the validation contract explicitly declares output text as primary evidence. Persist full stdout/stderr only when it changes the decision: failure, blocker, timeout, error, truncation, unsafe cache, or explicit output-as-evidence.

## Remove-safe implementation order

Do not delete existing writers first. Phase 9.32 must land in this order:

1. Add or confirm runtime read models for test runs, test steps, acceptance maps, selected evidence pointers, and diagnostic refs.
2. Add consumer surfaces that read those models instead of `test-index-*` or PASS log artifacts.
3. Filter gate selection so derived, diagnostic, legacy, PASS-log, and index refs cannot satisfy primary evidence obligations.
4. Stop adding PASS logs and `test-index-*` artifacts to selected evidence, handoff refs, gate outcomes, and result indexes.
5. Remove default PASS log and `test-index-*` artifact writes after real do/test/goal-verify/ship validation proves the flow still has inspectable evidence and diagnostics.

## Consumer lookup surfaces

After removal-first cleanup, consumers should use runtime-backed commands/projections instead of raw artifact scans:

- status: current stage, gate state, selected primary evidence summary, blocker/gap summary.
- test inspect: test runs, steps, acceptance mapping, diagnostic payload refs, retained failure output.
- evidence selected / equivalent inspect projection: selected primary evidence by branch/stage/task/validation unit.
- doctor: legacy refs, derived-as-primary misuse, diagnostic bloat, and unsafe repair suggestions.

Raw `.sdd/runs/<branch>/<stage>/*.md` remains navigable evidence storage, but it is not the source of truth for what is currently accepted.

## Non-goals

- No deletion of useful manager/review/context reasoning contracts; redundant closure Markdown may be removed or merged when runtime close records preserve the decision semantics.
- No runtime-authored Markdown evidence.
- No automatic old-project migration.
- No doctor repair that accepts stale truth or rewrites evidence refs.
- No root `runs/` active evidence path.
- No compatibility shim that lets legacy refs satisfy new primary evidence obligations.

## Acceptance

- PASS logs are not generated by default and do not appear as selected primary evidence.
- Failure/blocker command output remains available only as scoped diagnostic payload through runtime inspect/doctor surfaces.
- `test-index-*` artifacts are removed from gate-required evidence lists, handoff refs, result indexes, and default artifact writes; equivalent data is exposed only as runtime read models when needed.
- Derived evidence cannot satisfy primary required artifacts without selected primary backing evidence.
- Root `runs/...` and legacy `artifacts/...` refs are reported as diagnostics, not accepted through fallback or bridge artifacts.
- Manager closure requests continue to support stage close, but runtime close remains the only workflow truth.
- Real do/test/goal-verify/ship validation proves the SDD flow does not stall after suppressing low-value PASS artifacts and removing default index/log writes.
- Users and AI can still locate selected primary evidence and retained diagnostics through documented runtime-backed surfaces.

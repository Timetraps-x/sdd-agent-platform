# Phase 9.31 Tasks — Document Hash Boundary and Metadata Simplification

## T1 — Add normalized Markdown hash helpers

```sdd-task
id: PHASE9.31-T1
title: Add normalized-markdown-v1 helpers
status: pending
verification: PHASE9.31-V1
```

Implement pure helpers for normalized Markdown content and hash generation. Preserve raw document hash for audit.

Acceptance:

- CRLF/LF, trailing spaces, repeated blank lines, standalone HTML comments, runtime metadata, and fenced code comments have golden coverage.
- Meaningful prose/list/code/table changes still change the normalized hash.

## T2 — Switch spec/plan contract hash to normalized content hash

```sdd-task
id: PHASE9.31-T2
title: Use normalized content hash for spec and plan contracts
status: pending
verification: PHASE9.31-V2
```

Wire `specContractHash` and `planContractHash` to `specNormalizedContentHash` / `planNormalizedContentHash` while retaining raw doc hashes for audit.

Acceptance:

- Metadata-only and formatting-only changes do not cause strict stale.
- Meaningful spec/plan content changes still stale downstream consumers.

## T3 — Simplify Markdown runtime metadata writes

```sdd-task
id: PHASE9.31-T3
title: Stop new runtime metadata writes into deliverable Markdown
status: pending
verification: PHASE9.31-V3
```

Remove new-write dependency on `based_on_*` runtime metadata in `specs/<branch>/*.md`; keep legacy reads diagnostic-only where needed.

Acceptance:

- New docs/close paths do not require LLM-maintained `based_on_*` hash metadata.
- `tasks.md` task contract blocks remain intact.
- `.sdd/runs/<branch>/<stage>/*.md` evidence frontmatter remains validated.

## T4 — Add close-only accepted dependency edge projection

```sdd-task
id: PHASE9.31-T4
title: Persist accepted dependency edges in SQLite
status: pending
verification: PHASE9.31-V4
```

Persist accepted upstream/downstream hash bindings in SQLite on close or explicit accept only.

Acceptance:

- Doctor repair cannot update accepted edges.
- Status/doctor can show current observed mismatch versus accepted truth.

## T5 — Update doctor repair current-state behavior

```sdd-task
id: PHASE9.31-T5
title: Keep doctor repair current-state-only
status: pending
verification: PHASE9.31-V5
```

Repair current observed hashes/index/projections and produce safe next actions without closing or accepting stages.

Acceptance:

- Repair reports stale accepted edges.
- Repair does not mark stale chains fresh.
- Repair does not create root `runs` refs.

## T6 — Validate through real stage flow

```sdd-task
id: PHASE9.31-T6
title: Validate hash and repair behavior in a real stage flow
status: pending
verification: PHASE9.31-V6
```

Run focused tests plus a real CLI/generated-entry stage-flow validation after implementation.

Acceptance:

- New flow uses `.sdd/runs/<branch>/<stage>/*.md` evidence.
- Final status contains no active root `runs/` refs.
- Stale behavior matches normalized hash and accepted edge rules.

# Phase 9.31 Plan — Document Hash Boundary and Metadata Simplification

## Implementation order

1. Add pure normalized Markdown hash helpers.
2. Add golden tests for `normalized-markdown-v1`.
3. Switch `specContractHash` and `planContractHash` to normalized content hash.
4. Align tasks contract hash with the existing task parser canonical model.
5. Stop new `based_on_*` runtime metadata writes into `specs/<branch>/*.md`.
6. Persist accepted dependency edges in SQLite close/accept paths.
7. Update doctor repair to rebuild current observed state without accepting edges.
8. Update status/doctor/instruction docs to explain raw vs contract vs accepted edge.
9. Run focused document-hash, stale-chain, doctor repair, and Phase 9 stage-flow tests.

## Design details

### Hash helpers

- `hashDocumentContent(raw)` remains raw audit hash over line-ending-normalized file text.
- Add `normalizeMarkdownContentV1(raw)` as a pure function with the exact algorithm from `phase9.31-spec.md`.
- Add explicit scheme metadata such as `normalized-markdown-v1` in runtime projections.
- `hashNormalizedMarkdownContent(raw)` returns `sha256(normalizeMarkdownContentV1(raw))`.
- `specContractHash` and `planContractHash` use the normalized content hash in this phase.

### Normalized Markdown v1 exact algorithm

Implementation must preserve Markdown semantics by using a conservative line canonicalizer: remove BOM, normalize CRLF/CR to LF, detect backtick and tilde fenced code blocks, preserve fenced content except line endings, trim trailing whitespace only outside fences, remove standalone single-line HTML comments outside fences, filter runtime-owned metadata outside fences, collapse repeated blank lines outside fences, trim leading/trailing blank lines, and emit exactly one trailing LF for non-empty normalized output.

The implementation must not trim leading indentation, sort lists, reflow paragraphs, normalize table spacing, rewrite code blocks, parse natural language, or call an LLM.

### Runtime metadata filtering scope

The normalized hash filter only applies to `specs/<branch>/spec.md` and `specs/<branch>/plan.md`. It may remove runtime-owned frontmatter fields and standalone runtime metadata lines:

- `based_on_*_hash`
- `based_on_*_contract_hash`
- `created_at` / `updated_at` / generated timestamps
- `run_id`
- close/accepted/status fields
- runtime decision ids
- `targetHash` / `reviewHash`

Filtering must not delete task contract block fields, future validation-unit contract block fields, fenced code content, or `.sdd/runs/<branch>/<stage>/*.md` evidence frontmatter. Stage evidence artifact hashes remain raw artifact hashes over their full content after line-ending normalization.

### Accepted document dependency edges

Accepted dependency edges are relationship truth, not content. They should be stored as SQLite rows/projections containing:

- branch;
- upstream stage;
- upstream ref;
- upstream raw hash where useful for audit;
- upstream contract hash for stale checks;
- upstream hash scheme/projector version;
- downstream stage;
- downstream ref;
- accepted timestamp;
- accepting action such as close or explicit accept;
- decision id;
- edge status.

Use `(branch, upstreamStage, downstreamStage)` as the default uniqueness boundary unless implementation research proves one downstream stage can accept multiple upstream artifacts from the same upstream stage.

### Legacy `based_on_*` precedence

Legacy `based_on_*` Markdown metadata is ignored by new Phase 9.31 stale decisions. It must not be used as accepted truth, must not be a fallback when SQLite accepted edges are missing, and must not be materialized by doctor repair. New generators and close paths must stop writing it into `specs/<branch>/*.md`.

### Doctor repair

Repair recomputes and stores current observed state. It can suggest re-close or explicit accept but cannot perform either automatically, cannot update accepted document edges, and cannot turn ignored legacy `based_on_*` fields into accepted truth.

## Risk controls

- Keep canonicalizer simple and deterministic.
- Avoid AST-level semantic rewriting in this phase.
- Use golden tests rather than broad snapshots.
- Ignore legacy `based_on_*` metadata for new freshness decisions instead of treating it as migration fallback.
- Preserve `.sdd/runs/<branch>/<stage>/*.md` validation for stage evidence refs.

## Verification plan

- Unit tests for normalization edge cases.
- Document-chain stale tests for metadata-only, formatting-only, and meaningful changes.
- Doctor repair tests proving stale edge remains stale after repair.
- CLI/status smoke showing `.sdd/runs` refs and no root `runs` active refs.
- Real stage-flow validation before marking implementation complete.

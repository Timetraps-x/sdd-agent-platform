# Phase 9.31 Spec — Document Hash Boundary and Metadata Simplification

## Goal

Implement a deterministic document hash and metadata boundary that keeps SDD documents readable while preventing formatting noise or runtime-maintained Markdown metadata from causing false strict stale cascades.

## Problem

Current hash behavior can treat runtime metadata edits as semantic document changes. In real projects this creates a loop:

```text
upstream doc changes
  -> downstream based_on hash metadata is stale
  -> LLM/runtime refreshes metadata
  -> downstream document hash changes again
  -> more stale noise
```

This is a platform-wide issue because the hash and stale checks are centralized in core runtime document parsing.

## Required model

Phase 9.31 separates five concepts:

| Concept | Meaning | Main use |
|---|---|---|
| raw hash | file text identity after CRLF/LF normalization | audit and raw drift |
| normalized content hash | formatting-noise-resistant Markdown content identity | `spec.md` / `plan.md` stale checks |
| contract hash | deterministic consumable contract identity | downstream contract binding |
| dependency edge | accepted relation between upstream and downstream artifacts | SQLite close/accept truth |
| current observed state | recomputed current files/projections | doctor/status repair visibility |

## Functional requirements

1. Add `specNormalizedContentHash` and `planNormalizedContentHash` using `normalized-markdown-v1`.
2. Keep `hashDocumentContent` or equivalent raw hash for audit.
3. Use normalized content hash as the short-term `specContractHash` / `planContractHash`.
4. Keep `tasksContractHash` based on the task parser canonical task model, not a separate parser.
5. Stop new writes of runtime-maintained `based_on_*` hash metadata into `specs/<branch>/*.md`.
6. Store accepted dependency edges in SQLite and only update them on close or explicit accept.
7. Let `doctor repair` rebuild current observed hashes/indexes without accepting stale edges.
8. Keep `.sdd/runs/<branch>/<stage>/*.md` as stage evidence and `specs/<branch>/*.md` as deliverables.

## Normalized Markdown v1 exact algorithm

`normalized-markdown-v1` is a deterministic line canonicalizer, not a Markdown semantic equivalence engine. It must use this exact order:

1. Remove a UTF-8 BOM if present.
2. Normalize CRLF and CR line endings to LF.
3. Track fenced code blocks opened by a line that starts with optional whitespace followed by three or more backticks or three or more tildes, and closed by a matching fence marker of the same character with length greater than or equal to the opener.
4. Outside fenced code blocks only: trim trailing spaces and tabs.
5. Outside fenced code blocks only: remove standalone single-line HTML comments matching `^\\s*<!--[\\s\\S]*?-->\\s*$`. Inline comments and multi-line comments are preserved.
6. Outside fenced code blocks only: remove runtime-owned frontmatter fields and standalone runtime-owned metadata lines.
7. Outside fenced code blocks only: collapse two or more blank lines to one blank line.
8. Preserve heading order, section order, list order, table text, blockquotes, prose, code block content, and leading indentation.
9. Trim leading and trailing blank lines from the normalized document.
10. End non-empty normalized output with exactly one LF; empty normalized output is an empty string.

The canonicalizer must not sort, merge, reflow, parse natural language, or call an LLM.

## Runtime metadata filter scope

Runtime metadata filtering applies only to `specs/<branch>/spec.md` and `specs/<branch>/plan.md` normalized content hashes. It removes runtime-owned frontmatter fields and standalone runtime metadata lines such as `based_on_*_hash`, `based_on_*_contract_hash`, generated timestamps, `run_id`, close status, accepted status, runtime decision ids, `targetHash`, and `reviewHash`.

Filtering must not inspect or rewrite fenced code blocks. It must not delete `sdd-task` contract block fields in `tasks.md`, future validation-unit contract block fields in `verify.md`, or `.sdd/runs/<branch>/<stage>/*.md` evidence frontmatter. Stage evidence artifacts keep raw artifact hashing over their full content after line-ending normalization.

## Accepted document edge projection

Accepted dependency edges are machine-owned relationship truth in SQLite. The Phase 9.31 projection must include at minimum `branch`, `upstreamStage`, `upstreamRef`, `upstreamRawHash`, `upstreamContractHash`, `upstreamHashScheme`, `downstreamStage`, `downstreamRef`, `acceptedAt`, `acceptedByAction`, `decisionId`, and `edgeStatus`. The default uniqueness boundary is `(branch, upstreamStage, downstreamStage)` unless implementation research proves that a downstream stage can accept multiple upstream artifacts of the same stage.

Close and explicit accept are the only actions that may create or update accepted document edges. Status, stale checks, and doctor may read accepted edges and compare them with current observed hashes, but they must not mutate accepted truth.

## Legacy `based_on_*` precedence

Legacy `based_on_*` Markdown metadata is not accepted truth in Phase 9.31. New stale checks must not fall back to it, doctor repair must not materialize it into SQLite accepted edges, and generated documents must not require it. Existing legacy fields may remain in old files as inert text until ordinary document edits remove them; they must not decide freshness.

## Non-goals

- No LLM semantic equivalence check.
- No full Markdown AST semantic contract for spec/plan in this phase.
- No automatic accepted-edge update in doctor repair.
- No root `runs/` active evidence path.
- No legacy `based_on_*` fallback for new stale decisions.

## Acceptance

- Golden tests cover line endings, trailing spaces, blank lines, standalone comments, fenced code comments, runtime metadata, and meaningful content changes.
- Existing stage-flow stale checks use normalized spec/plan contract hashes.
- Legacy `based_on_*` metadata is ignored by new stale decisions and is not regenerated by new close paths.
- Repair output distinguishes current observed state from accepted dependency truth and never converts observed state into accepted truth.

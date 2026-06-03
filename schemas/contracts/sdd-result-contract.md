# SDD Result Contract

## Header

- contract: `sdd-result-v1`
- version: `1.3.0`
- phase: `1.3`
- storage: stage evidence Markdown fenced block
- owner: `core/evidence-result`
- writer: agents/stage-manager outputs
- readers: evidence selector, doctor, workflow gate, future graph

## Purpose

`sdd-result` is the structured result block embedded in agent-authored stage evidence. It provides machine-readable evidence metadata while keeping the evidence human-readable.

## Required Block

````markdown
```sdd-result
contract: sdd-result-v1
version: 1.3.0
agent: reviewer
task: T1
status: PASS
artifacts:
  - .sdd/runs/<branch>/do/code-review-v1.md
```
````

## Status Values

```text
PASS
PASS_WITH_GAPS
FAIL
BLOCKED
TIMED_OUT
CANCELLED
```

## Recommended Stage Evidence Sections

```markdown
## Status

PASS | PASS_WITH_GAPS | FAIL | BLOCKED | TIMED_OUT | CANCELLED

## Summary

Short conclusion.

## Evidence

Stage evidence refs, diff summary, command output summary, or observations.

## Acceptance Mapping

- [PASS|GAP|FAIL] acceptance item -> evidence

## Gaps

Open or deferred gaps, or `None`.
```

## Evidence Reference Canonicalization

Use repo-relative stage evidence refs plus hashes for workflow-affecting evidence:

| Field/context | Canonical form | Example |
|---|---|---|
| `sdd-result.artifacts` and event/state evidence references | repo-relative stage evidence ref | `.sdd/runs/<branch>/do/code-review-v1.md` |
| SQLite selected evidence pointers | ref/hash/status tuple | `{ "ref": ".sdd/runs/<branch>/test/validation-v1.md", "hash": "sha256", "status": "accepted" }` |
| Human-readable evidence sections | repo-relative ref or source path | `.sdd/runs/<branch>/ship/readiness-v1.md` |

Do not use legacy generic artifact-directory paths for new workflow-affecting evidence.

## Rules

- `agent`, `task`, `status`, `version`, and `artifacts` are required.
- Paths in `artifacts` must use repo-relative stage evidence refs under `.sdd/runs/<branch>/<stage>/*.md`.
- `PASS` requires evidence; absence of evidence should become `PASS_WITH_GAPS`, `FAIL`, or `BLOCKED`.
- Phase 9.23 defines active evidence refs; validation implementation belongs to the runtime evidence selector and workflow gate.

## Extension Points

Add `acceptance`, `commands`, `gaps`, `durationSeconds`, or `agentVersion` fields as additive metadata.

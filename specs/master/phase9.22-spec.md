# Phase 9.22 Spec — Phase 9 Target Effects and Real Validation Matrix

## Goal

Define Phase 9 completion by target effects observed through real SDD usage.

## Target effects

| Effect | Target outcome | Evidence |
|---|---|---|
| Simple UX | User sees six projected bundles, not internal stage clutter | generated entries, `sdd instructions`, status nextIntent |
| Efficient workflow | Stage-local commands resolve existing tasks and avoid full rerun by default | do/test/reconciliation CLI flow |
| Professional quality | Manager/team evidence, review, validation, and ship readiness are explicit | `runs/<branch>/<stage>/*.md` refs and accepted evidence sets |
| Low rework | Drift routes to minimal affected frontier | truthReconciliation nextIntent and preserved refs |
| Auditability | Every gate cites refs/hashes/selection reasons | SQLite projections plus status/doctor output |
| Performance | Mutable state changes update SQLite projections, not Markdown rewrites | replay hash-diff checks and timing/projection observations |
| Release readiness | Ship rejects unresolved truth/evidence gaps | ship close/status outputs |

## Real validation matrix

| Scenario | Surface | Required observation |
|---|---|---|
| Clean 8-stage happy path | installed CLI + generated entries | final `ship_ready`, no sync-back stage |
| `/sdd:do` semantic task binding | generated `/sdd:do` or CLI equivalent | task title and task id bind to same accepted task |
| Ambiguous stage input | CLI/generated entry | clarification or route, no implementation |
| Lifecycle re-decision | `/sdd` or `/sdd:spec` | new lifecycle decision and re-entry packet |
| Docs-only reconciliation | goal-verify -> owner stage -> ship | preserved accepted evidence and aligned truth |
| Code-gap partial rerun | goal-verify -> do/test frontier | new appended run, unaffected evidence preserved |
| Stale evidence gate | status/ship | blocked with stale refs and selection reasons |
| Replay immutability | repeated close/status | Markdown file hash diff count `0` |

## Acceptance criteria

- AC-1: Every target effect has a concrete runtime surface and evidence artifact.
- AC-2: Validation uses installed CLI or generated entries, not direct internal imports.
- AC-3: Real LLM-style stage-manager/agent-authored Markdown is used for stage evidence.
- AC-4: Mock-only/static scan validation cannot mark Phase 9 complete.
- AC-5: Final Phase 9 report records pass/fail, observed CLI outputs, selected refs/hashes, and remaining gaps.

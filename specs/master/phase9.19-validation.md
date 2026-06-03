# Phase 9.19 Validation — Runtime SQLite Contract Projection P0

## Required validation

Automated checks:

```text
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
node --test --import tsx packages/core/src/status/project-status.test.ts
node --test --import tsx packages/core/src/stage-collaboration.test.ts
npm run build
```

Runtime projection validation:

- Close a stage with valid agent-authored Markdown refs and record SQLite projection output.
- Re-run close/status without changing Markdown; confirm projection output is stable.
- Change an upstream Markdown hash intentionally; confirm stale/blocked status instead of silent acceptance.
- Replay close and compare `specs/**/*.md` and `runs/**/*.md` hashes; expected diff count is `0`.

## Result

PASS — Phase 9.19 Runtime SQLite Contract Projection P0 is implemented and validated on focused projection, status, router, stage-collaboration, CLI, and build surfaces.

Observed automated checks:

```text
node --test --import tsx packages/core/src/runtime-projection-p0.test.ts
PASS 2/2

node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
PASS 16/16

node --test --import tsx packages/core/src/status/project-status.test.ts
PASS 12/12

node --test --import tsx packages/core/src/stage-collaboration.test.ts
PASS 57/57

node --test --import tsx packages/core/src/router/route-sdd-task.test.ts
PASS 13/13

node --test --test-name-pattern "CLI do task" --import tsx packages/cli/src/commands/cli-regression.test.ts
PASS 2/2

npm run build
PASS
```

Runtime projection validation:

```text
node packages/cli/dist/main.js status --branch master --compact-json
PASS — compact JSON includes runtimeProjectionP0 with contract phase9.19-runtime-sqlite-contract-projection-p0-v1, inventory length 14, projection counts, and refHashRegistry freshness/missing reasons.
```

Observed behavior:

- P0 inventory classifies lifecycle decisions, risk signals, stage runs, handoffs, gates, gaps/blockers, evidence items, evidence sets, selection pointers, truthAlignment, truthReconciliation, stageRouteBindings, nextIntent, and audit events with runtime writer ownership.
- Evidence items and evidence sets remain SQLite ref/hash-only surfaces; Markdown bodies are not runtime authority.
- Ref/hash registry projection is idempotent for unchanged refs and hashes: repeated record calls return the existing envelope rather than rewriting runtime state.
- Fresh registered file-backed refs produce `runtimeProjectionP0.status=pass` and `refHashRegistry.envelopeStaleness=fresh`.
- Intentional upstream Markdown hash change produces `runtimeProjectionP0.status=blocked`, `refHashRegistry.status=blocked`, `envelopeStaleness=stale`, and a stale-ref reason instead of silent repair.
- Runtime freshness inspection preserves Markdown file hashes before and after inspection; expected Markdown diff count is `0`.
- Current repository status reports `runtimeProjectionP0.status=warn` only because the ref/hash registry has not yet been recorded for the real branch; the status surface explains this as a missing registry rather than treating Markdown as mutable runtime truth.

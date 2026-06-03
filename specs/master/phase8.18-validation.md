# Phase 8.18 Validation — Workflow UX Consolidation, Migration, and Phase 10 Readiness

## Status

COMPLETED — Phase 8.18 UX consolidation, compatibility diagnostics, and Phase 9 advisory-only readiness are implemented and validated.

## Required validation layers

### 1. Normal workflow UX

Expected coverage:

- normal help/status/generated entries recommend `/sdd:spec` → `/sdd:plan` → `/sdd:tasks` → `/sdd:do` → `/sdd:test` → decision card if needed → `/sdd:ship`.
- `/sdd:syncback` is absent from happy path and low-level sync-back remains diagnostic/recovery/replay.
- `/sdd:test` does not silently generate `verify.md`.

### 2. Compatibility and migration

Expected coverage:

- old `verify.md`, old `tasks.md`, old `runs.state_json.syncBack`, old proposal payloads, legacy sidecars, old managed `/sdd:sync-back` projection, and schema mismatch diagnostics are visible.
- imported legacy state does not become authoritative PASS without current gate validation.

### 3. Real-case matrix

Expected coverage:

- direct-safe workflow.
- full SDD workflow.
- validation wave workflow.
- blocked run selector.
- formatting-only document drift.
- semantic task change.
- advisor high concern.
- hard fail override prevention.
- old sync-back replay.
- durable gap lifecycle.

### 4. Phase 10 readiness

Expected coverage:

- Phase 8.3-8.12 baseline tests and real cases remain green.
- Phase 10 readiness records graph signals as optional advisory inputs only.

## Alignment closure

- Phase 8.13 UX remains unchanged: `/sdd:syncback` is diagnostic/recovery/replay only and is not reintroduced into the happy path.
- Phase 8.14-8.17 alignment fixes landed: verify strict contract hash, workflow gate schema health, fan-in/advisor authority boundary, whole-wave validation gate, concrete review gate, durable gap lifecycle, and Phase 8.3-8.12 regression compatibility.

## Commands

```powershell
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
node --test --import tsx packages/core/src/verification/test-runtime.test.ts
node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
node --test --import tsx packages/core/src/doctor/doctor.test.ts
node --test --import tsx packages/core/src/sync-back/sync-back.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run typecheck
npm test
```

## Executed validation — 2026-05-21

```powershell
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts packages/core/src/verification/test-runtime.test.ts packages/core/src/workflow-gate/policy.test.ts packages/core/src/sync-back/sync-back.test.ts packages/core/src/doctor/doctor.test.ts
node --test --import tsx packages/core/src/config/init-project.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
node --test --import tsx packages/core/src/instructions.test.ts
node --test --import tsx packages/core/src/verification/verify-contract.test.ts
npm run typecheck
npm test
```

Results:

- Phase 8.18 targeted core tests: 60/60 PASS.
- init projection regression: 10/10 PASS.
- CLI regression: 40/40 PASS.
- instructions API regression: 1/1 PASS.
- verify contract regression: 3/3 PASS.
- `npm run typecheck`: PASS.
- `npm test`: 304/304 PASS.

Coverage notes:

- Normal help/docs/generated entries route through spec → plan → tasks → do → test → decision card/ship; low-level sync-back remains diagnostic/recovery/replay only.
- `/sdd:test` and `sdd test task` consume current `verify.md` and block missing/stale contracts instead of generating or refreshing it.
- Doctor now reports Phase 8.18 legacy sidecars, `runs.state_json.syncBack` compatibility/divergence, old `/sdd:syncback` projection, and Phase 10 advisory-only readiness.
- Phase 10 readiness is recorded as `code_graph_signals=optional_advisory_only authority=phase8_runtime_policy`.

## Real-case regression closure — 2026-05-21

Project: `D:\project\temp-sdd`
Branch/spec partition: `phase818-clean-20260521`

Executed with current platform dist CLI:

```powershell
node D:\project\sdd-agent-platform\packages\cli\dist\main.js doctor deep --branch phase818-clean-20260521
node D:\project\sdd-agent-platform\packages\cli\dist\main.js ship --branch phase818-clean-20260521 --dry-run
```

Results:

- `doctor deep`: PASS with warnings only for rebuildable local run-index drift.
- `ship --dry-run`: PASS.
- Completed/proposed sync-back compatibility payloads no longer count as active affected-file conflicts; active conflicts are limited to created/running runs.
- Rejected validator ingestion is not accepted into the run artifact index even when the artifact self-claims `status: PASS`.

Final regression after real-case fixes:

```powershell
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
node --test --import tsx packages/core/src/sync-back/sync-back.test.ts
node --test --import tsx packages/core/src/doctor/doctor.test.ts
node --test --import tsx packages/core/src/workflow-gate/hard-checks.test.ts packages/core/src/workflow-gate/policy.test.ts
npm run typecheck
npm test
```

Results:

- workflow-state resolver: 8/8 PASS.
- sync-back: 17/17 PASS.
- doctor: 20/20 PASS.
- workflow gate: 6/6 PASS.
- `npm run typecheck`: PASS.
- `npm test`: 305/305 PASS.

## Refreshed alignment validation — 2026-05-22

```powershell
node --test --import tsx packages/core/src/config/init-project.test.ts packages/core/src/planning/task-graph.test.ts packages/core/src/planning/wave-plan.test.ts packages/core/src/router/route-sdd-task.test.ts packages/core/src/execution/background-executor.test.ts packages/core/src/execution/resident-worker.test.ts packages/core/src/execution/wave-executor.test.ts packages/core/src/governance/policy.test.ts
node --test --import tsx packages/core/src/sync-back/sync-back.test.ts packages/core/src/verification/single-task-loop.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run typecheck
npm test
```

Results:

- execution/planning/router/governance focused regression: 42/42 PASS.
- sync-back and single-task-loop focused regression: 22/22 PASS.
- CLI regression: 40/40 PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

Coverage notes:

- Normal workflow remains consolidated without mechanical `/sdd:syncback`.
- Compatibility paths remain explicit: legacy/unbound verify can be upgraded, stale bound verify is not silently overwritten, and low-level sync-back remains diagnostic/recovery/replay.
- Phase 8.3-8.12 regression-sensitive execution, routing, sync-back, CLI, and typecheck paths remain green after the Phase 8.13-8.17 alignment fixes.

## Completion rule

Phase 8.18 passes because the ordinary workflow is consolidated without mechanical `/sdd:syncback`, compatibility paths remain explicit, Phase 8.3-8.12 behavior remains green, and Phase 10 graph work is gated as advisory-only.

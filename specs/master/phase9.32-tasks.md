# Phase 9.32 Tasks — Risk Lifecycle Graph and Active Runtime Contract P0

## T1 — Define lifecycle graph templates and instance projection

```sdd-task
id: PHASE9.32-T1
title: Define lifecycle graph templates and instance projection
status: pending
verification: PHASE9.32-V1
```

Create the graph template and instance contract for `direct`, `compact`, `full`, `research`, and `blocked`.

Acceptance:

- Templates declare nodes, edges, required/skipped/blocked states, handoffs, required artifacts, and stale policies.
- Graph instance schema is branch/partition scoped and references the lifecycle risk decision.
- Skipped stages are not reported as missing document gaps.

## T2 — Persist graph authority from lifecycle entries

```sdd-task
id: PHASE9.32-T2
title: Persist graph instance from /sdd and /sdd:spec
status: pending
verification: PHASE9.32-V2
```

Wire `/sdd` and `/sdd:spec` lifecycle decisions to persist the graph instance and freshness metadata.

Acceptance:

- `/sdd:spec` on a new branch creates both lifecycle decision and graph instance.
- Branchless text-only lifecycle output is advisory unless explicitly persisted with branch/context.
- Missing/stale graph is distinguishable from blocked lifecycle decision.

## T3 — Make status, instructions, slash, router, and doctor graph-aware

```sdd-task
id: PHASE9.32-T3
title: Route read models through LifecycleRouteProjection
status: pending
verification: PHASE9.32-V3
```

Make AI-facing and CLI read models consume `LifecycleRouteProjection` instead of recomputing next action from document gaps or task state.

Acceptance:

- Missing lifecycle graph recommends lifecycle repair only.
- Full graph with missing `plan.md` recommends `/sdd:plan`, not `/sdd:tasks gaps`.
- Compact graph that skips plan does not block only because `plan.md` is absent.
- Status and instructions agree on legal next action.

## T4 — Add StageWorkOrderProjection and schema visibility

```sdd-task
id: PHASE9.32-T4
title: Expose stage work orders with schemas and refs
status: pending
verification: PHASE9.32-V4
```

Expose work order JSON for allowed stage-local actions.

Acceptance:

- Work order includes workOrderId, target stage/task, required input refs, required output kinds, artifact schemas, targetRef/targetHash, selected agents/materials, closure command, and blockers.
- Generated instructions render the same schema source runtime validators use.
- LLM/stage manager no longer needs source-code lookup to know evidence kind/fields.

## T5 — Enforce stage-local preflight-first behavior

```sdd-task
id: PHASE9.32-T5
title: Block stage-local writes before route and work order preflight
status: pending
verification: PHASE9.32-V5
```

Reorder `/sdd:plan`, `/sdd:tasks`, `/sdd:do`, `/sdd:test`, and `/sdd:ship` flows so blocked preflight stops before normal artifacts, normal run binding, or canonical Markdown writes.

Acceptance:

- Missing graph blocks before evidence creation.
- Missing verifies->do handoff blocks `/sdd:do` before implementation/review/manager artifacts.
- Blocked preflight writes only diagnostic projection data, not normal stage evidence.

## T6 — Add P0 evidence and diagnostic projections

```sdd-task
id: PHASE9.32-T6
title: Expose evidence selection and blocker diagnostics for P0 graph authority
status: pending
verification: PHASE9.32-V6
```

Add enough evidence/diagnostic read-model data to support graph-aware gates and repairs.

Acceptance:

- Gates consume selected accepted primary evidence only.
- Candidate, raw latest, derived, stale, rejected, superseded, quarantined, and legacy refs are diagnostic/supporting only.
- Doctor reports blocker type, owner stage, expected/actual, and repair command.
- Bare unscoped `sdd run create` is not suggested as lifecycle repair.

## T7 — Update generated AI entries and instructions

```sdd-task
id: PHASE9.32-T7
title: Make generated SDD entries preflight/work-order first
status: pending
verification: PHASE9.32-V7
```

Update generated commands, skill guidance, and instruction API to use lifecycle route and work order projections before authoring.

Acceptance:

- `.claude/commands/sdd/spec.md` persists lifecycle graph authority through the supported entry path.
- Stage-local command docs request preflight/work order before writing artifacts.
- Blocked instructions return repair guidance, not authoring steps.

## T8 — Validate with focused tests and real stage flow

```sdd-task
id: PHASE9.32-T8
title: Validate graph authority through tests and real stage flow
status: pending
verification: PHASE9.32-V8
```

Run focused unit/CLI tests and a real generated-entry or LLM-style SDD flow.

Acceptance:

- All PHASE9.32 validation scenarios pass.
- Real flow no longer requires manual source-code schema lookup.
- Status, instructions, router, doctor, and close agree on legal next action.

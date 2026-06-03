# Phase 9.32 Plan — Risk Lifecycle Graph and Active Runtime Contract P0

## Implementation order

1. Define lifecycle graph templates and graph instance projection schema.
2. Persist graph instances from `/sdd` and `/sdd:spec` lifecycle decisions.
3. Add `LifecycleRouteProjection` and make status/instructions/slash/router/doctor consume it.
4. Add `StageWorkOrderProjection` with visible artifact schemas, refs, hashes, workOrderId, and closure command.
5. Enforce stage-local preflight-first behavior before artifact writing or normal run binding.
6. Add `EvidenceSelectionProjection` and `DiagnosticProjection` read-model fields needed by P0 blockers.
7. Remove unsafe recovery/fallback paths that contradict graph authority.
8. Update generated commands/instructions and docs to consume preflight/work-order surfaces.
9. Add focused tests and real LLM/generated-entry stage-flow validation.

## Design details

### Lifecycle graph templates

Register graph templates for `direct`, `compact`, `full`, `research`, and `blocked`. Each template declares:

- stage nodes and their default state;
- allowed entry commands;
- required handoff edges;
- required canonical artifact kinds by node;
- stage evidence obligations;
- stale propagation edges;
- human checkpoint triggers;
- repair action categories.

Do not implement lifecycle legality as scattered command-level if/else. Command code should ask the graph/projection layer whether a target stage is legal.

### Graph instance persistence

When lifecycle risk is decided for a branch/partition, persist:

- `LifecycleRiskDecision` payload and input hash;
- selected `LifecycleGraphTemplate` id/version;
- instantiated graph nodes/edges/states;
- current node and legal next action;
- skipped and blocked nodes;
- required handoffs and repair action;
- projection freshness metadata.

Branchless text-only risk decisions remain advisory unless they explicitly bind to a branch/context and persist graph authority.

### Route projection consumption

`status`, `instructions`, generated slash entries, router, close paths, and doctor must read `LifecycleRouteProjection` before recommending or executing workflow movement.

If the projection is missing/stale/incompatible:

- compact status shows lifecycle repair as the primary next action;
- instructions return blocker/repair guidance rather than authoring instructions;
- stage-local commands refuse to proceed;
- doctor reports owner=`lifecycle` and a branch-scoped repair command.

### Stage work order

`StageWorkOrderProjection` is the contract handed to the host/stage manager. It includes:

- `workOrderId`;
- target stage and optional task/validation unit;
- required input refs and hashes;
- required output kinds;
- artifact schema ids/versions and required fields;
- canonical targetRef/targetHash requirements;
- selected agents/material packs and capability constraints;
- closure command and expected close predicates;
- earliest missing handoff or blocker.

Generated instructions must render this projection directly instead of duplicating schema strings.

### Preflight-first command behavior

Stage-local commands must not create normal evidence, bind normal runs, write canonical Markdown, or reconcile candidate evidence before graph/work-order preflight passes.

Blocked preflight may record compact diagnostic data only through `DiagnosticProjection`; it must not create normal-looking stage evidence that could later be mistaken for accepted truth.

### Evidence and diagnostic projections

P0 does not need full evidence cleanup, but it must expose enough evidence authority to prevent false gate satisfaction:

- selected accepted primary evidence;
- reasoning/supporting evidence;
- stale/rejected/superseded/quarantined refs;
- diagnostic-only legacy/candidate refs;
- blocker owner and repair command.

Candidate fallback may remain diagnostic for investigation, but never gate truth.

### Generated AI entries

Update `.claude/commands/sdd/spec.md`, `plan.md`, `tasks.md`, `do.md`, `test.md`, `ship.md`, and `packages/core/src/instructions.ts` so their first workflow step is runtime preflight/work-order lookup.

The host should never be told to write evidence before the work order exposes schema and allowed target.

## Risk controls

- Keep graph templates declarative and finite.
- Treat missing graph as blocker, not as fallback to full document chain.
- Preserve adaptive lifecycle: direct/compact must remain legal when graph says so.
- Do not make skipped stages stale consumers.
- Avoid broad evidence cleanup in this phase unless required to enforce gate authority.
- Keep runtime from authoring normal Markdown deliverables.
- Require real stage-flow validation before completion.

## Verification plan

- Unit tests for graph template selection and instance persistence.
- Status/instructions tests proving graph-aware legal next action.
- Router/close/do tests proving missing graph and missing handoff block before normal artifacts/runs.
- Work order schema tests proving all required fields are visible in JSON.
- Doctor tests proving blocker-specific repair and no bare unscoped run recovery.
- Evidence selection tests proving raw latest/candidate/derived refs cannot satisfy primary gates.
- Real generated-entry or LLM-style stage flow covering spec -> next legal stage -> work order -> evidence -> close.

# Phase 9.32 Spec — Risk Lifecycle Graph and Active Runtime Contract P0

## Goal

Implement the P0-0 risk-to-lifecycle graph authority repair so SDD workflow legality, status next action, stage handoff, work order schemas, evidence selection, and doctor recovery all come from one runtime-owned active contract.

The primary success criterion is that normal lifecycle execution produces the correct active authority, legal next stage, handoff, and work order before users reach stage-local entries. Blocking and redirect output are fallback recovery surfaces for missing, stale, mismatched, or unsafe states; they are not the main mechanism for driving the workflow.

This phase is not a UX cleanup and not a local `status` bug fix. It repairs the authority split where runtime enforces strict lifecycle/stage gates, while generated AI entries, status, doctor, and instructions still recommend or author work from Markdown/document heuristics.

## Problem

Real SDD/LLM validation exposed a deadlock pattern:

```text
/sdd:spec writes spec.md
  -> lifecycle decision is printed or text-only, but active graph projection is missing
  -> status recommends /sdd:tasks gaps or /sdd:do from document gaps / task state
  -> LLM authors tasks/do evidence before runtime route legality is known
  -> stage close/runtime route rejects missing lifecycle projection or handoff
  -> doctor suggests generic recovery such as bare run create
  -> workflow accumulates normal-looking evidence that cannot be accepted
```

The core failure is that the runtime and the AI-facing surfaces do not share the same authority surface. Runtime has strict gates, but the host receives advisory next steps and hidden schemas instead of a stage work order. A correct 9.32 implementation reduces how often users encounter blockers by making the preceding writer/progression/read-model flow correct; blocker-specific repair is only the fallback when that flow is missing, stale, mismatched, or unsafe.

## Required model

Phase 9.32 upgrades lifecycle decision from profile routing to graph authority:

```text
semantic risk signals
  -> CompositeRiskDecision
  -> registered LifecycleGraphTemplate
  -> persisted LifecycleGraphInstance
  -> Active Runtime Contract projections
  -> status / instructions / slash / doctor / router / stage-local preflight
```

`profile` is not enough. `direct`, `compact`, `full`, `research`, and `blocked` select registered graph templates. The active graph instance declares required, skipped, blocked, and optional nodes; legal next actions; required handoffs; required artifact kinds; stale propagation edges; and repair actions.

## Functional requirements

1. `/sdd` and `/sdd:spec` must create or refresh a branch-scoped lifecycle graph instance whenever they create or refresh `LifecycleRiskDecision`.
2. Text-only `sdd lifecycle decide --from-text` output must not be treated as active lifecycle authority unless it also persists a branch-scoped graph projection through an explicit branch/context path.
3. Lifecycle writers must materialize the route, required stage work orders, evidence selection, and diagnostics together so downstream stage-local entries do not discover ordinary projection gaps later.
4. Stage close, handoff, and accepted evidence updates must advance or recompute the active graph's current node before status/instructions/router recommend the next stage.
5. Stage-local entries must read active route/work-order authority before authoring normal artifacts. Missing, stale, incompatible, or illegal authority must prevent side-effect writes, but the first design goal is to avoid those states through the preceding lifecycle flow.
6. `status`, `instructions`, slash command output, doctor, router, and close paths must consume `LifecycleRouteProjection` for legal next actions.
7. Document gaps must be interpreted through the active graph: a missing `plan.md` blocks only if `plan` is required by the graph.
8. `StageWorkOrderProjection` must expose `workOrderId`, target stage/task, required input refs, required output kinds, artifact schemas, target refs/hashes, selected agents/materials, and closure command.
9. Generated instructions and `.claude/commands/sdd/*.md` must call preflight/work-order before asking the host to write canonical Markdown or evidence.
10. `EvidenceSelectionProjection` must expose selected/accepted evidence roles and prevent raw latest, candidate fallback, derived summaries, and diagnostic refs from satisfying primary gates.
11. `DiagnosticProjection` must expose blocker type, owner stage, expected/actual state, repair command, and legacy/candidate fallback information.
12. Doctor recovery must be blocker-specific and must not recommend bare `sdd run create` for lifecycle graph/projection repair.
13. Runtime must not author normal Markdown artifacts such as `verify.md`; any repair/scaffold path must be explicitly classified and not presented as normal stage output.
14. Hash and schema comparisons used by the projections must be canonical and visible enough to avoid false mismatch from casing or hidden filename conventions.

## Composite risk signal v1

The graph decision must support these risk dimensions as first-class structured inputs:

| Signal | Effect examples |
|---|---|
| `data_metric_correctness` | metric/aggregation correctness may require full spec/plan/verifies |
| `aggregation_query` | SQL/query complexity may require validation oracle and reviewer evidence |
| `business_rule_semantics` | unclear business rule blocks direct path and may require spec/plan |
| `ui_backend_contract` | UI/API coupling requires contract and validation handoff |
| `api_contract` | API shape/compatibility gates require full lifecycle unless explicitly scoped |
| `database_schema` | schema/migration/data-loss risk requires full lifecycle and human checkpoint |
| `state_transition` | state machine/concurrency/recovery risk requires full lifecycle |
| `security_or_permission` | auth/security/permission risk requires full lifecycle and human oversight |
| `external_system_dependency` | external unknowns route to research or blocked |
| `validation_oracle_unclear` | unclear validation blocks do/test until verifies are accepted |
| `irreversible_or_external_side_effect` | external/release/irreversible actions require human checkpoint |
| `multi_module_or_cross_layer` | broad blast radius upgrades to compact/full based on confidence |

Each signal records source, confidence, evidence refs, policy effect, and whether human approval is required.

## Active Runtime Contract projections

| Projection | Authority | Required consumers |
|---|---|---|
| `LifecycleRouteProjection` | active graph id/template/version, current node, legal next actions, blocked actions, earliest missing handoff, skipped nodes, repair action | status, instructions, slash commands, router, close, doctor |
| `StageWorkOrderProjection` | work order, schemas, refs, required outputs, closure command | stage-local commands, generated instructions, stage managers |
| `EvidenceSelectionProjection` | accepted/selected evidence refs and roles | gates, ship, status, inspect, doctor |
| `DiagnosticProjection` | blocker-specific repair context | doctor, status verbose, repair UX |

These projections are runtime read models over SQLite truth. They may expose compact JSON for AI/host consumption, but they do not make Markdown authoritative.

## Blocker taxonomy and precedence

Phase 9.32 distinguishes three blocker classes:

| Class | Meaning | Required behavior |
|---|---|---|
| Preventable flow blocker | The active authority, graph progression, route, work order, branch-scoped command, or evidence read model was not produced or advanced by the preceding lifecycle flow | Fix the writer/progression/read-model path so normal execution does not hit the blocker; repair output is a fallback only |
| Necessary safety blocker | Continuing would write invalid runtime truth, evidence, handoff, close result, release/readiness state, or would bypass a risk/human checkpoint | Fail closed before side effects and expose owner/expected/actual/repair context |
| Fallback recovery blocker | The user has already reached a missing, stale, mismatched, or incompatible state | Provide blocker-specific repair or redirect, but do not treat it as the normal workflow driver |

A command that only improves the blocked-state message is insufficient unless it also reduces the preventable blocker at its source. Conversely, a necessary safety blocker must not be removed merely to improve flow continuity.

## Lifecycle graph contract

`LifecycleGraphTemplate` is platform capability. `LifecycleGraphInstance` is runtime truth.

Minimum graph fields:

- `graphId`
- `templateId`
- `decisionRef`
- `branch` / partition
- `nodes[]` with `id`, `state`, `requiredArtifacts`, `closurePredicates`
- `edges[]` with `from`, `to`, `consumes`, `stalePolicy`
- `currentNode`
- `legalNextActions[]`
- `blockedActions[]`
- `requiredHandoffs[]`
- `skippedNodes[]`
- `repairAction`

A skipped node is not a document gap. A blocked node may produce diagnostics but not accepted downstream artifacts.

## Stage-local preflight protocol

All stage-local entries use this order:

1. Resolve branch/task/user target.
2. Read `LifecycleRouteProjection` and the stage work order for the active graph.
3. If the graph is missing/stale/incompatible, return fallback recovery without writing normal artifacts or normal run/evidence state.
4. If the target stage is not the current legal stage, return the active route and work order for the legal stage without writing side effects.
5. Author artifacts only after the requested stage is legal, the work order is available, and schemas are visible.
6. Register/reconcile evidence.
7. Close through runtime predicates.
8. Emit handoff and advance or recompute the next legal action before the next status/instruction recommendation.

## Non-goals

- No broad evidence cleanup beyond what P0 graph authority needs.
- No new compatibility shim that lets missing lifecycle graph fall back to document gaps.
- No hidden LLM source-code lookup for schemas or work order ids.
- No automatic promotion of legacy/candidate evidence.
- No runtime-authored normal Markdown deliverables.
- No release/publish/external-state action.

## Acceptance

- A new `/sdd` or `/sdd:spec` flow persists lifecycle decision and active graph before recommending the next stage.
- Normal stage flow advances the active graph/current node through accepted close and handoff state, reducing stage-local blockers without relying on redirect as the normal path.
- `status` cannot recommend a stage-local command that runtime would reject for missing lifecycle graph, missing work order, wrong current stage, or missing handoff.
- `compact` and `full` differ by graph semantics, not by scattered `plan.md` heuristics.
- Stage-local entries do not write normal evidence or normal runs when preflight is blocked.
- Work order JSON exposes all schema/ref/workOrderId fields needed by LLM/stage managers before authoring begins.
- Doctor explains lifecycle/work-order/evidence blockers with owner stage and repair command as fallback recovery, not as the primary workflow driver.
- Real LLM or generated-entry stage-flow validation proves the host can follow the normal route without source-code lookup and with fewer preventable blockers.

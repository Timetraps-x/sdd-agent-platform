# Phase 9 Spec — Agent-Team SDD Stage Collaboration Runtime

## Goal

Phase 9 turns the current SDD runtime, lifecycle risk, professional capability, agent-team evidence, skill import, gate, repair, and handoff substrates into a coherent stage collaboration runtime.

The target effect is not an autonomous agent swarm and not a heavier document-only SDD process. Phase 9 should make SDD behave as a risk-driven workflow control plane:

```text
user intent
  -> command intake and target resolution
  -> if entry is /sdd or /sdd:spec:
       LifecycleRiskDecision
       -> lifecycle-aware stage graph projection
       -> required/skipped/blocked stages and consumer edges
  -> if entry is /sdd:plan|tasks|do|test|ship:
       StageRouteBinding against the active lifecycle
       -> execute legal stage-local action | ask clarification | route_to_lifecycle_decision | block
  -> directional stage routing
  -> stage-local control loop
  -> stage-manager / agent-team authored artifacts
  -> runtime evidence registration and closure / next-action decision
  -> accepted canonical artifact refs, SQLite projections, handoffs, repairs, accepted evidence, and ship readiness
```

## Strategic references

Phase 9 is grounded in the following analysis documents:

- `agent-team-skill-runtime-research-summary.md` — research summary for agent-team, skill, runtime authority, distributed coordination analogies, and open-source agent-team lessons.
- `agent-team-skill-runtime-workflow-models.md` — PlantUML workflow models for inter-stage and per-stage runtime/agent/team/skill collaboration.
- `agent-team-sdd-platform-playbook.md` — platform playbook for risk-driven SDD control plane, lifecycle modes, stage control loop, skill roles, and spec-first vertical slice.

Phase 9 consumes the Phase 8 runtime correctness line:

- Phase 8.21 runtime truth and gate correctness.
- Phase 8.22 terminal replay and delegation liveness.
- Phase 8.23 accepted evidence set and selection pointer.
- Phase 8.24 runtime performance and validation observability.
- Phase 8.25 migration and recovery UX.
- Phase 8.26 validation evidence cache.
- Phase 8.27 failure repair contract.
- Phase 8.28 full lifecycle professional capability adoption.

Phase 10 now owns the former Phase 9 Code Graph Signals scope.

## Runtime / manager / agent-team model

Phase 9 standardizes four non-overlapping collaboration layers:

```text
Runtime kernel:
  Owns workflow truth, lifecycle legality, active stage graph, stage state, accepted evidence, stale propagation, closure decisions, handoff packets, repair state, canonical artifact acceptance/effects, and SQLite projections. Runtime is the only SQLite writer and never authors Markdown.

Host Orchestrator / conductor:
  Usually Claude Code main LLM. It interprets user intent, invokes `/sdd` or `/sdd:*`, reads runtime status/instructions, dispatches stage-manager roles or subagents, asks user checkpoints, and reports results. It does not own workflow truth or gates.

Lifecycle/risk authority entries:
  Only `/sdd` and `/sdd:spec` may create or re-decide `LifecycleRiskDecision` and active lifecycle graph projections.

Stage-local command entries:
  `/sdd:plan`, `/sdd:tasks`, `/sdd:do`, `/sdd:test`, and `/sdd:ship` perform local semantic binding against the active lifecycle. If input changes goal, scope, risk, or acceptance truth, they route back to lifecycle decision instead of deciding locally.

Stage manager agents:
  Stage-local managers such as `spec-manager`, `plan-manager`, or `do-manager`. They receive runtime `StageWorkOrder` envelopes, combine runtime constraints/policy/capability signals with LLM judgment, produce a stage-local `StageCollaborationContract`, coordinate agent-team execution, aggregate outputs, and submit structured closure requests. They own the stage-local execution plan but not workflow truth.

Agent-team members / subagents:
  Domain-specialized executors. They produce candidates, reviews, findings, diagnostics, implementation or validation evidence, and closure inputs by using skills/material packs selected in a validated stage collaboration contract.

Skills / material packs:
  Capability and context sources exposed by runtime capability surfaces, selected by stage managers inside the validated collaboration contract, and used by agent-team members. Imported skill metadata, external tool output, and material-pack content are not lifecycle authority until accepted by runtime/gate policy.

User / project owner:
  Resolves load-bearing ambiguity, explicit risk acceptance, and decisions marked `human_required`.
```

Key invariant:

```text
Managers may interpret, aggregate, recommend, and request transitions based on runtime state and agent-team outputs, but only runtime may validate legality under the active lifecycle graph and persist workflow truth or accepted canonical artifact state/effects. Runtime does not author semantic artifact content and does not generate or modify Markdown artifacts.
```

Runtime decisions must be policy-computable from structured inputs. If legality or closure cannot be computed from contracts, refs, freshness, blockers, lifecycle policy, review results, accepted evidence candidates, or manager recommendations, runtime must return a non-terminal next action such as `needs_more_evidence`, `needs_manager_rework`, `needs_scope_resolution`, or `human_required`; runtime must not infer missing semantic truth.

P0-0 invariant: risk-to-lifecycle graph is the first runtime control-plane dependency. Status, doctor, instructions, slash commands, and stage-local entries must not recommend or execute workflow movement until a fresh runtime-owned lifecycle decision has produced an active graph instance and the relevant stage preflight/work order projection.

## Stage boundary, automation boundary, and rule precedence

A `stage` is exactly one active lifecycle node such as `spec`, `plan`, `tasks`, `verifies`, `do`, `test`, `goal-verify`, or `ship`. Transitions such as `spec -> plan`, `do -> test`, or `goal-verify -> ship` are inter-stage progression, not intra-stage collaboration. `sync-back` is no longer an active Phase 9 stage; its responsibility is represented by truth-alignment and truth-reconciliation runtime projections consumed by `ship`.

Phase 9 allows strong automation inside a runtime stage and bounded command-bundle continuation through Orchestrator/runtime routing:

```text
allowAutoWithinRuntimeStage = true
allowAutoNextRuntimeStageByStageManager = false
allowAutoWithinCommandBundle = true when runtime handoff is ready and the next runtime stage stays inside the same user-visible bundle
```

A command bundle is a user/host projection, not a runtime stage. `/sdd:tasks` owns the user entry for `tasks -> verifies`; `/sdd:test` owns the user entry for `test -> goal-verify`. Stage managers may run stage-local agent-team/skill loops, including runtime-rejected rework that remains inside the current runtime stage boundary. They must not auto-enter the next runtime stage after a handoff is ready. Inter-stage movement returns to Orchestrator, which asks runtime for legal next actions and may continue only when the target runtime stage is inside the same command bundle, the runtime handoff is fresh, and no blocker, stale truth, material reconciliation, or human checkpoint is open.

When rules conflict, precedence is:

```text
1. safety, permission ceilings, and forbidden actions
2. lifecycle graph legality and active stage boundary
3. runtime truth freshness, blockers, repairs, and accepted refs
4. StageWorkOrder hard constraints and closure predicates
5. accepted artifact contract kinds and evidence obligations
6. runtime-validated StageCollaborationContract
7. agent-team outputs, reviews, and manager closure requests
8. advisory capability/material/team signals
```

Runtime never treats advisory signals, LLM rationale, or manager preference as a substitute for policy-computable closure truth.

## Lifecycle modes and P0-0 risk graph

Phase 9 must preserve adaptive lifecycle routing, but profile selection is not enough. The runtime must turn composite semantic risk signals into a registered `LifecycleGraphTemplate` and a persisted `LifecycleGraphInstance`; all downstream route, status, doctor, preflight, handoff, and closure decisions consume that graph instance instead of recomputing document-chain heuristics.

| Mode | Required stage pattern | Agent-team behavior |
|---|---|---|
| direct | resolved target -> `do -> test` | no-op/lightweight stage contract; no stage-manager or agent-team unless upgraded |
| compact | thin spec/task boundary -> `tasks -> verifies -> do -> test -> goal-verify -> ship` | team-lite where risk requires it; skipped `plan` is explicit in the graph, not inferred by missing files |
| full | `spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship` | stage-manager + required professional capability collaboration |
| research | `spec -> plan -> verifies` or research-only graph until resolved | scout-first, artifact-first research, no implementation without lifecycle transition |
| blocked | no forward stage | clarification, repair, missing evidence, human approval, or required next action |

`ship` remains a final readiness gate over runtime truth, truth alignment/reconciliation, doctor, accepted evidence, capability health, and open repairs.

Risk decision responsibilities:

| Owner | Responsibility | Not allowed |
|---|---|---|
| LLM/orchestrator | extract intent, ambiguity, candidate risk signals, and human-facing rationale from prose/context | own gates, silently downgrade, or invent lifecycle legality |
| Specialist agent/subagent | independently inspect domain evidence, code, docs, external references, and validation feasibility | make workflow-affecting decisions or satisfy gates by recommendation alone |
| Runtime | normalize signals, apply deterministic policy/hard gates/combinations, select graph template, instantiate active graph, persist projections, compute legal next action | infer missing semantic truth or write Markdown |
| Human/project owner | resolve high-impact, low-confidence, irreversible, external-state, release-sensitive, or policy-conflict checkpoints | bypass hard gates without an explicit recorded override path |

The P0 risk signal set must cover at least: data/metric correctness, aggregation/query semantics, business-rule semantics, UI/backend contract, API contract, database schema, state transition, security/permission, external dependency, validation oracle clarity, irreversible or external side effect, and multi-module/cross-layer impact.

## Lifecycle-aware stage registration

Phase 9 must not hard-code a single full-chain invalidation rule. Each lifecycle profile registers a graph template that declares nodes, edges, required/skipped/blocked stages, handoff obligations, required artifact kinds, schema versions, and downstream consumer edges.

```text
CompositeRiskDecision
  -> LifecycleGraphTemplate
  -> LifecycleGraphInstance
  -> LifecycleRouteProjection
  -> StageWorkOrderProjection
  -> EvidenceSelectionProjection
  -> DiagnosticProjection
```

The registered graph template is static platform capability; the active graph instance for a branch/task/run/change scope is runtime truth and must be persisted as a SQLite projection. Risk changes produce a new `LifecycleRiskDecision`, re-derive the active graph instance, and invalidate or block affected stage closures through registered consumer edges.

The baseline lifecycle graph semantics are:

| Mode | Canonical consumer graph | Spec dependency semantics |
|---|---|---|
| direct | resolved target -> do -> test | no accepted `spec.md` required unless the target binds to an existing workflow object that already consumes spec truth |
| compact | thin spec/task boundary -> tasks -> verifies -> do/test -> goal-verify -> ship | required and skipped nodes are explicit; `plan.md` missing is legal only when the active graph skips plan |
| full | spec -> plan -> tasks -> verifies -> do/test -> goal-verify -> ship | accepted spec is root truth; spec changes stale the declared consumer frontier, while semantic-impact classification decides whether downstream evidence is preserved or invalidated |
| research | research evidence/clarification -> accepted spec when resolved -> plan/verifies | unresolved research has no downstream-consumable spec; resolved research activates the spec consumer edges |
| blocked | blocked decision -> runtime evidence/recommended next action | no downstream-consumable canonical artifact is accepted |

Skipped stages do not participate in stale propagation. A stage only becomes stale because it declares a consumer edge to a changed upstream artifact, runtime decision, or evidence set.

## Active Runtime Contract projections

The active runtime contract is the only workflow truth surface consumed by AI entries and CLI read models:

| Projection | Required contents | Primary consumers |
|---|---|---|
| `LifecycleRouteProjection` | active graph id/template/version, current node, legal next actions, blocked actions, earliest missing handoff, skipped nodes, repair action | status, slash commands, router, doctor |
| `StageWorkOrderProjection` | workOrderId, target stage/task, required input refs, required output kinds, artifact schemas, targetRef/targetHash, selected agents/materials, closure command | stage-local commands, generated instructions, managers |
| `EvidenceSelectionProjection` | accepted/selected refs, roles, schema versions, stale/rejected/superseded/quarantined refs, primary-vs-supporting evidence classification | gates, ship, status, inspect, doctor |
| `DiagnosticProjection` | blocker type, owner stage, expected/actual state, repair command, legacy/candidate fallback info, doctor hints | doctor, status verbose, repair UX |

Stage-local entries must be preflight-first: `/sdd:plan`, `/sdd:tasks`, `/sdd:do`, `/sdd:test`, and `/sdd:ship` first request the route/work-order projection. If blocked, they must not author normal stage evidence, bind a normal run, write canonical Markdown, or guess missing schemas. Generated instructions must come from the same schema definitions used by runtime validators.

## Stage artifact closure

Every stage completes through runtime-owned artifact closure rather than by trusting raw agent output. Closure separates three surfaces:

| Surface | Purpose | Writer |
|---|---|---|
| canonical artifact | reviewed semantic workflow artifact under `specs/<branch>/...`, accepted by runtime/gate policy when the lifecycle graph requires one | stage authoring agent, e.g. `spec-drafter` |
| runtime projection | SQLite truth for decisions, stage status, handoff, graph, invalidation, and health | runtime only |
| run evidence artifact | thick audit/context/review/manager evidence under `.sdd/runs/<branch>/<stage>/*.md` | agent-team / stage-manager / tool adapter, not runtime |

Stage closure must record which canonical artifacts were accepted, which raw hashes, normalized content hashes, contract hashes, and accepted dependency edges downstream consumers bind to, which runtime projections own the decision, and which agent-authored run artifacts explain it. Candidate output, agent text, and run evidence can explain or support closure, but they cannot replace an accepted canonical artifact when a downstream stage consumes semantic content.

Global invariants:

```text
1. Runtime owns lifecycle decisions, active stage graphs, stage closures, handoffs, gates, repairs, and accepted evidence.
2. Runtime is the only SQLite writer and never writes Markdown artifacts.
3. Agents, subagents, stage managers, skills, and material packs produce candidate/review/finding/evidence/closure inputs only.
4. Agent-authored Markdown artifacts must carry frontmatter contracts; runtime stores validated refs/hashes/gate metadata projections, not bodies.
5. Downstream stages consume accepted canonical artifacts or runtime-declared decisions, never arbitrary candidate text.
6. Handoffs must reference canonical artifact refs, current hashes/contract hashes, runtime decision refs, and evidence refs.
7. Artifact or risk changes update SQLite projections before status/doctor/router treat the workflow as fresh.
8. skipped / blocked / rejected / needs_clarification can produce runtime/evidence records but must not fake accepted canonical artifacts.
```

## Document hash, metadata, and dependency-edge authority

Phase 9 separates content identity from relationship authority:

| Concept | Purpose | Authority |
|---|---|---|
| raw document hash | audit/tamper detection over file text after CRLF/LF normalization | runtime-computed projection |
| normalized content hash | stable `spec.md` / `plan.md` content identity for formatting-noise-resistant stale checks | pure deterministic canonicalizer |
| contract hash | structured downstream contract identity; initially `specNormalizedContentHash` and `planNormalizedContentHash`, later task/validation-unit contract hashes | parser/projector-owned deterministic model |
| dependency edge | accepted relationship such as plan based on spec or tasks based on plan | runtime SQLite projection written by close/explicit accept only |
| current observed state | runtime/doctor recomputation from files and projections | repairable SQLite/index projection, not accepted truth |

`spec.md` and `plan.md` use lightweight `specNormalizedContentHash` / `planNormalizedContentHash`: remove runtime metadata, normalize CRLF/LF, trim trailing spaces, collapse consecutive blank lines, remove standalone HTML comments outside code fences, preserve heading/section order, and preserve prose/list/code content. This is not an LLM semantic hash and must not rewrite natural language.

`specs/<branch>/*.md` frontmatter must stay minimal. Runtime metadata such as `based_on_*_hash`, accepted dependency edges, closure status, target/review hash projections, run ids, and timestamps belongs in SQLite or runtime-generated projections, not in durable human semantic documents. Existing legacy metadata may be read for migration diagnostics, but new Phase 9 paths must not require LLMs or users to maintain it.

`tasks.md` task contract blocks and future `verify.md` validation-unit blocks are semantic contracts, not runtime metadata. They remain Markdown-readable and feed structured contract projections such as `taskContractHash(T1)` or `verifyUnitContractHash(V1)` once item-level hashing is implemented.

`sdd doctor repair` may rebuild current observed state, recompute hashes, refresh derived indexes, and report legacy/root-run/stale metadata. It must not silently refresh accepted dependency edges, close a stage, update downstream `based_on_*` values, or convert stale truth into accepted truth. Only close or an explicit accept action may write accepted edges.

## Artifact governance and evidence authority

Phase 9 evidence must be classified by authority before it is consumed. `.sdd/runs/<branch>/<stage>/*.md` is the only active stage evidence Markdown surface, but not every ref under that surface has the same gate meaning. Runtime-selected accepted evidence sets and selection pointers decide what can satisfy downstream gates.

| Role | Examples | Gate authority |
|---|---|---|
| accepted truth | SQLite close record, accepted dependency edge, current gate state, selected evidence pointer | authoritative |
| primary stage evidence | selected implementation/review/validation evidence under `.sdd/runs/<branch>/<stage>/*.md` | may satisfy gate after selection |
| reasoning / handoff evidence | context, review, manager closure request, collaboration contract | supports closure but is not sufficient alone |
| runtime projection | test runs/steps, status read model, capability health, local index | read model only |
| diagnostic payload | failed command output, blocked gap detail, repair diagnostics | diagnosis/rework only |
| derived evidence | acceptance coverage summary, command summary, context package, cache/profile/index | cannot replace primary evidence |
| legacy diagnostic ref | root `runs/...`, `artifacts/...`, old `evidence/artifacts` refs | report only |

Successful command output should not create log artifacts by default. If a current consumer needs auditability, keep only compact metadata in runtime tables/read models; FAIL/BLOCKED/TIMEOUT/error/truncated/unsafe-cache output remains scoped diagnostic payload. `test-index-*` artifacts are removed from the evidence path and exposed only as runtime read models when needed. Capability diagnostics belong in status/doctor/runtime projections only when consumed, not in validation Markdown.

Phase 9.33 removal is safe only after Phase 9.32 active runtime contract and runtime-backed lookup surfaces exist. Status, inspect, selected-evidence projections, and doctor diagnostics must expose current selected primary evidence, test run/read-model data, acceptance maps, and retained diagnostic refs so users and AI do not infer truth from raw run directories.

Manager closure requests remain useful stage-local reasoning and recommendations, but stage completion is only true when runtime can compute legality, freshness, accepted evidence, blockers, gate state, and closure outcome. Doctor may report unsafe legacy or derived evidence usage, but repair must not promote it to accepted truth.

## Command intake and directional routing

Phase 9 should make `/sdd:*` commands command adapters, not workflow authority. The command adapter first determines whether the entry is a lifecycle/risk authority entry or a stage-local binding entry.

```text
/sdd or /sdd:spec
  -> IntakeEnvelope
  -> user intent and risk signal collection
  -> runtime-authorized LifecycleRiskDecision
  -> active lifecycle graph projection in SQLite

/sdd:plan|tasks|do|test|ship
  -> IntakeEnvelope
  -> StageRouteBinding against active lifecycle/task/stage truth
  -> execute legal local action | ask_clarification | route_to_lifecycle_decision | block
```

Target resolution must prefer existing workflow objects before treating natural language as a new requirement. It must use a generic resolver over task ids, task titles, task acceptance, spec requirements, plan sections, verify items, runs, evidence sets, durable gaps, clarification gates, and ship scopes. The resolver must return unique, ambiguous, none, stale, or boundary-expanding results; implementations must not special-case individual phrases or scenarios.

Routing is directional: later-stage commands may redirect backward to missing or stale upstream truth, but earlier-stage commands must not auto-forward into later lifecycle execution. `/sdd:spec` may produce a spec decision and `spec -> plan` handoff, but it must not automatically execute plan/tasks/do/test. `/sdd:do` may execute only after its resolved task boundary and upstream truth are fresh; otherwise it redirects to spec, plan, tasks, or verifies as needed.

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
goal-verify -> truthAlignment projection -> ship gate / owner-stage reconciliation

allowed:  do/test/goal-verify/ship redirect backward when upstream truth is missing, stale, or semantically drifted
allowed:  stages emit runtime-owned handoffs or truth projections consumed by the next legal stage
blocked:  spec/plan/tasks auto-forwarding into implementation or validation
blocked:  stage-local entries silently creating or re-deciding LifecycleRiskDecision
```

## Stage collaboration control loop

Every SDD stage should share a common control-loop contract, but direct/simple stages may run a no-op/lightweight profile:

```text
Host Orchestrator / conductor
  -> submits OrchestrationRequest to runtime
  -> receives RuntimeNextAction candidates and the active lifecycle graph
  -> enters a stage, prompts the user, reports status, routes backward, or pauses
  -> does not perform stage-internal rework and does not auto-enter the next stage

Runtime
  -> returns StageWorkOrder for exactly one current stage when the legal action is enter_stage
  -> carries hard constraints, truth/freshness state, evidence obligations, accepted contract kinds, closure predicates, capability surfaces, advisory signals, context refs, and execution-control policy
  -> does not prescribe exact Markdown artifact filenames, fixed agent-team membership, or LLM strategy

Stage manager + LLM
  -> derive a StageCollaborationContract from StageWorkOrder
  -> select stage-local agent roles, skills, material packs, evidence strategy, checkpoints, and rework handling within runtime constraints
  -> submit the collaboration contract artifact/ref for runtime registration and validation before it drives execution

Runtime
  -> registers the StageCollaborationContract ref/hash/projection in SQLite
  -> validates that selected agents, skills, permissions, writable surfaces, evidence contracts, and automation boundaries do not exceed the StageWorkOrder
  -> records contract status such as proposed, validated, rejected, superseded, or used_for_closure

Stage manager
  -> coordinates stage-local execution using only a validated collaboration contract
  -> aggregates AgentTeamResult packets and agent-authored Markdown evidence into StageClosureRequest
  -> handles stage_internal_rework while attempts remain within runtime execution-control policy

Agent team
  -> writes canonical docs and run evidence artifacts with frontmatter contracts
  -> does not write SQLite, mark gates, accept canonical artifacts, or decide handoffs

Runtime
  -> registers artifact refs/hashes/frontmatter projections
  -> validates contracts, authority, refs, freshness, blockers, lifecycle legality, evidence obligations, closure predicates, and manager recommendations
  -> records RuntimeClosureDecision, StageRuntimeDecision, RuntimeProposalRejection, ClarificationGate, RepairRecord, or StageHandoffPacket in SQLite
  -> returns stage_internal_rework, accepted, human_required, blocked, runtime_repair_required, or handoff_ready outcomes

Stage manager / Host Orchestrator
  -> stage_internal_rework stays inside the current stage while attempts remain
  -> exhausted rework requires ReworkExhaustedReport; runtime classifies ownership and persists StageOutcome
  -> Orchestrator receives only final StageOutcome, human-required blockers, redirect/repair actions, status, or handoff-ready next actions
```

`RuntimeNextAction` must be computed from active lifecycle graph, stage state, freshness graph, handoff state, blockers, and reason-code policy mappings. Runtime returns ordered legal action candidates; Orchestrator decides whether to enter a stage, dispatch a stage manager, ask the user, route backward, report, or pause.

`StageCollaborationContract` is stage-manager/LLM-authored and runtime-registered. SQLite stores its ref, hash, status, selected agents/skills/materials projections, evidence plan, checkpoint/rework policy, permission/risk projection, and validation result. SQLite does not store the full Markdown body or LLM rationale.

Rework exhaustion is a boundary crossing. When a stage-local loop reaches its configured attempt limit, stage-manager must stop automatic execution and submit `ReworkExhaustedReport`. Runtime classifies the owner as user/orchestrator/runtime/operator via reason codes such as `human_required`, `redirect_required`, `policy_change_required`, `capability_unavailable`, `stage_blocked`, or `runtime_repair_required`; Orchestrator then handles user decision, backward routing, authorization/capability resolution, blocked reporting, repair routing, or manual re-entry into the same stage.

## Phase 9.x rollout map

Phase 9 lands the common protocol one lifecycle edge or authority projection at a time. Each subphase keeps runtime-stage automation bounded, records closure truth in SQLite, and returns inter-stage progression to Host Orchestrator/runtime routing. Phase 9.16–9.31 freeze command routing, entry authority, SQLite projection, evidence selection, truth reconciliation, current-state authority, manager/team boundaries, real validation, and document hash/metadata authority. Phase 9.32 then repairs the P0 risk-to-lifecycle graph authority and active runtime contract so status, instructions, doctor, router, work orders, and stage-local entries share the same legal workflow truth. Phase 9.33 follows with artifact governance so low-value PASS logs, test-index artifacts, derived evidence, legacy refs, and manager recommendations are removed from or prevented from entering accepted gate truth.

| Phase | Stage closure | Accepted surface | Evidence surface | Runtime output |
|---|---|---|---|---|
| 9.1 | spec -> plan | `specs/<branch>/spec.md` when lifecycle graph activates spec consumption | `.sdd/runs/<branch>/spec/*.md` | `StageRuntimeDecision(spec)`, `StageOutcome`, `StageHandoffPacket(spec -> plan)` |
| 9.2 | plan -> tasks | `specs/<branch>/plan.md` | `.sdd/runs/<branch>/plan/*.md` | `StageRuntimeDecision(plan)`, `StageOutcome`, `StageHandoffPacket(plan -> tasks)` |
| 9.3 | tasks -> verifies | `specs/<branch>/tasks.md` | `.sdd/runs/<branch>/tasks/*.md` | `StageRuntimeDecision(tasks)`, `StageOutcome`, `StageHandoffPacket(tasks -> verifies)` |
| 9.4 | verifies -> do | `specs/<branch>/verify.md` | `.sdd/runs/<branch>/verifies/*.md` | `StageRuntimeDecision(verifies)`, `StageOutcome`, `StageHandoffPacket(verifies -> do)` |
| 9.5 | do -> test | observed workspace change set and file hashes within task boundary | `.sdd/runs/<branch>/do/*.md` | `StageRuntimeDecision(do)`, `StageOutcome`, `StageHandoffPacket(do -> test)` |
| 9.6 | test -> goal-verify | structured test runs, test steps, and accepted validation evidence projection | `.sdd/runs/<branch>/test/*.md` | `StageRuntimeDecision(test)`, `StageOutcome`, `StageHandoffPacket(test -> goal-verify)` |
| 9.7 | goal-verify -> ship truth input | accepted goal verification, coverage, durable gap projection, and truth-alignment input refs | `.sdd/runs/<branch>/goal-verify/*.md` | `StageRuntimeDecision(goal-verify)`, `StageOutcome`, truth-alignment source projection for ship gating |
| 9.8 | superseded sync-back stage | historical sync-back decision baseline only; not an active happy-path stage | historical `.sdd/runs/<branch>/sync-back/*.md` from Phase 9.10 validation | superseded by truthAlignment / truthReconciliation projections |
| 9.9 | ship readiness | accepted upstream chain, accepted goal verification, truthAlignment/reconciliation projections, plus optional `specs/<branch>/release.md` hash | `.sdd/runs/<branch>/ship/*.md` | `StageRuntimeDecision(ship)`, `StageOutcome`, final ship readiness projection |
| 9.10 | historical full chain closure | accepted refs/hashes across the completed 9-stage baseline `spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> sync-back -> ship` | historical `.sdd/runs/<branch>/<stage>/*.md` for every baseline stage | chain summary/read model, repeated-close immutability evidence, final `ship_ready` truth |
| 9.11 | remove sync-back stage | active topology becomes `spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship` | no new `.sdd/runs/<branch>/sync-back/*.md` happy path | updated stage graph, CLI/status/instruction projections, and no sync-back next-stage route |
| 9.12 | truthAlignment projection | declared truth refs, accepted reality refs, semantic-impact classification, stale refs, owner stage | agent-authored alignment evidence under owner/current stage surfaces | SQLite truth-alignment projection/read model for status and ship gate |
| 9.13 | truth reconciliation and evidence selection | accepted active evidence sets, superseded/rejected/quarantined/stale refs, reconciliation decisions | agent-authored reconciliation evidence under owner stage surfaces | evidence selection pointers and invalidation frontier projections |
| 9.14 | ship gate from truth alignment | goal-verify accepted evidence plus aligned/reconciled truth | `.sdd/runs/<branch>/ship/*.md` | ship close blocks on unresolved truth drift and no longer consumes sync-back handoff |
| 9.15 | 8-stage real LLM validation | full active chain refs/hashes without sync-back stage | `.sdd/runs/<branch>/<active-stage>/*.md` | real LLM 8-stage validation, Markdown immutability, final `ship_ready` |
| 9.16 | command bundle routing | `/sdd:tasks` projects `tasks -> verifies`; `/sdd:test` projects `test -> goal-verify`; route includes bundle, target runtime stage, resume mode, and canonical command | generated command entries plus `.sdd/runs/<branch>/<stage>/*.md` evidence for the targeted runtime stage | `CommandBundlePlan`, bundle-aware next intent/status/instructions, and real install/init/generated-entry validation |
| 9.17 | lifecycle/risk entry authority | `/sdd` and `/sdd:spec` are the only lifecycle/risk decision entries; all other entries are stage-local binders | route decisions and stage-local evidence remain under current command/stage surfaces | `LifecycleRiskDecision` authority boundary and `route_to_lifecycle_decision` projection |
| 9.18 | stage route binding and re-entry | user text binds to accepted task/stage/gate/evidence/ship targets inside the active lifecycle | existing `.sdd/runs/<branch>/<stage>/*.md` evidence for the target runtime stage | `StageRouteBinding`, ambiguity/boundary-expansion outcomes, and re-entry packets |
| 9.19 | runtime SQLite contract projection P0 | canonical Markdown refs/hashes plus runtime-owned mutable projections | Markdown bodies stay in `specs/<branch>` and `.sdd/runs/<branch>/<stage>`; SQLite stores refs/status/projections | P0 projection inventory for lifecycle, risk, gaps, gates, evidence sets, selection pointers, truth, routes, nextIntent, and audit events |
| 9.20 | accepted evidence and gate authority | gates consume runtime-selected accepted evidence sets, not raw directory contents | append-only evidence remains auditable but inactive unless selected | gate evidence bindings, selection pointer audit, rejected/superseded/quarantined/stale evidence isolation |
| 9.21 | truth reconciliation minimal frontier | truth drift routes to owner stage and smallest affected downstream frontier | owner-stage reconciliation evidence and appended do/test attempts where required | `TruthReconciliationDecision`, minimal rework frontier, and drift-to-nextIntent routing |
| 9.22 | target effects and real validation matrix | Phase 9 completion is judged by real CLI/generated-entry effects, not docs/tests alone | real LLM-style `specs/<branch>` and `.sdd/runs/<branch>/<stage>` evidence in clean projects | target-effect matrix, scenario pass thresholds, and final Phase 9 completion gate |
| 9.23 | runtime surface cleanup and authority reset | six-bundle entry contract with no active or legacy sync-back/artifact happy path | docs-first runtime surface inventory and authority reset evidence | implementation backlog for removing old surfaces and restoring runtime-only authority |
| 9.24 | six-bundle user model and internal stage graph | user-visible `spec -> plan -> tasks -> do -> test -> ship` bundles over internal `spec, plan, tasks, verifies, do, test, goal-verify, ship` stages | stage-graph and bundle-continuation docs | command bundle/stage mapping, continuation constraints, and targetRuntimeStage metadata rules |
| 9.25 | runtime current-state authority | `LifecycleRuntimeState`, `TaskRuntimeState`, and `ValidationUnitRuntimeState` contracts | state-transition authority and consumability evidence | SQLite current-state writers/read models for lifecycle, task, validation unit, gates, and selected evidence |
| 9.26 | contract projections and stale cascade | task and validation-unit projections with source refs, unit hashes, schema version, and projector version | projection/stale-cascade validation docs | deterministic projector read models and minimal stale cascade over document, unit, evidence, and projector changes |
| 9.27 | evidence graph and selection pointer authority | accepted stage evidence sets, evidence statuses, and freshness-aware selection pointers | append-only evidence and correction-run docs | selectors/gates consume accepted pointers and isolate rejected, superseded, quarantined, stale, and raw active-attempt evidence |
| 9.28 | manager/team/context/capability contracts | `StageManagerContract`, `AgentTeamPlan`, `RuntimeContextPack`, and `CapabilityRegistry` | manager/team candidate outputs and capability-resource evidence | runtime validation of manager/team/skill boundaries without letting them mark gates or selected evidence |
| 9.29 | advisory nextIntent and status projection | `NextIntentProjection` with primary, alternatives, allowed, blocked, and recommended distinctions | projection UX validation across status/instructions/slash/CLI | advisory nextIntent/readiness read model where execution checks gates and blockers, not primary equality |
| 9.30 | unified entries and real validation | generated slash commands, CLI commands, and instruction outputs over the six-bundle model | real CLI/generated-entry/stage-manager validation evidence | final pass matrix for clean six-bundle flow, multi-task do, validation-unit test, ship truth gate, immutability, and absence of old surfaces |
| 9.31 | document hash boundary and metadata simplification | raw hash, normalized content hash, contract hash, accepted dependency edge, and current observed state are separate authority surfaces | golden tests and migration/doctor repair docs; no new root `runs` or Markdown runtime metadata | normalized spec/plan hash canonicalizer, simplified metadata policy, close-only accepted edges, and doctor repair current-state rebuild boundary |
| 9.32 | risk lifecycle graph and active runtime contract P0 | `LifecycleGraphInstance`, `LifecycleRouteProjection`, `StageWorkOrderProjection`, `EvidenceSelectionProjection`, and `DiagnosticProjection` are branch-scoped runtime truth/read models | normal stage evidence is authored only after graph/work-order preflight allows it; blocked preflight may expose diagnostic projection only | graph-aware status/instructions/doctor/router, visible work orders, preflight-first stage entries, blocker-specific repair, and real LLM/generated-entry validation |
| 9.33 | artifact governance and evidence hygiene | Evidence Role Contract, Selected Evidence Read Contract, Diagnostic Retention Contract, removal-first PASS output policy, test-index artifact removal/read-model-only boundary, and legacy ref diagnostics | `.sdd/runs/<branch>/<stage>/*.md` remains navigable evidence storage, while accepted truth is exposed through runtime-selected evidence/read models and PASS logs/test-index artifacts/derived summaries are not generated by default | remove-safe order plus gate/doctor rules that prevent low-value artifacts, root `runs/...`, `artifacts/...`, manager recommendation, or derived coverage from satisfying primary evidence obligations |

## Phase 9 scope

In scope:

- Define stage collaboration contracts and runtime records.
- Define lifecycle-aware stage graph registration, active graph projections, consumer edges, and stale behavior.
- Define stage artifact closure across canonical artifacts, runtime projections, and agent-authored run evidence artifacts.
- Define `/sdd:*` command intake, target resolution, and directional stage-routing semantics.
- Connect lifecycle risk to active stage graphs and stage collaboration profiles.
- Implement a spec-first vertical slice in Phase 9.1 using `.sdd/runs/<branch>/spec/*.md` evidence and `specs/<branch>/spec.md` canonical docs.
- Extend the same stage-local artifact/runtime protocol in Phase 9.2–9.7 from plan/tasks/verifies/do/test to goal-verify, without introducing overall cross-stage scheduling.
- Preserve Phase 9.8 and Phase 9.10 as historical sync-back/full-chain baseline evidence, while removing sync-back from the active happy path in Phase 9.11.
- Update Phase 9.9 ship readiness so it consumes accepted goal verification plus truthAlignment/truthReconciliation projections instead of `sync-back -> ship`.
- Add Phase 9.12–9.15 for truth alignment, reconciliation/evidence selection, ship gating, and clean 8-stage real LLM validation.
- Add Phase 9.16 for command bundle routing: `/sdd:tasks` contains `tasks` and `verifies`, `/sdd:test` contains `test` and `goal-verify`, and Orchestrator/runtime can route to a target runtime substage without projecting new user-visible slash commands.
- Add Phase 9.17 for lifecycle/risk entry authority: only `/sdd` and `/sdd:spec` create or re-decide lifecycle/risk state; stage-local entries route back when intent expands the boundary.
- Add Phase 9.18 for stage route binding and re-entry: local `/sdd:*` entries resolve existing workflow objects, expose ambiguity, and preserve re-entry after lifecycle decision.
- Add Phase 9.19 for the Markdown/SQLite contract boundary and P0 runtime projections for mutable state such as gaps, risk changes, gates, evidence selection, truth state, and nextIntent.
- Add Phase 9.20 for accepted evidence set and gate authority unification so downstream gates consume selected refs instead of raw files.
- Add Phase 9.21 for truth reconciliation routing and minimal rework frontier across docs-only catch-up, implementation mismatch, and material scope/acceptance drift.
- Add Phase 9.22 for measurable target effects and real CLI/LLM-style validation scenarios before claiming the first Phase 9 completion checkpoint.
- Add Phase 9.23 for runtime surface cleanup and authority reset so sync-back and old artifact/evidence semantics cannot leak through new entries.
- Add Phase 9.24 for the six-bundle user model over the existing internal runtime stage graph.
- Add Phase 9.25 for SQLite-owned current lifecycle, task, and validation-unit state authority.
- Add Phase 9.26 for task/validation projections, source refs/hashes, version metadata, and stale cascade rules.
- Add Phase 9.27 for evidence graph and freshness-aware selection pointer authority.
- Add Phase 9.28 for manager/team/context/capability contracts and authority boundaries.
- Add Phase 9.29 for advisory nextIntent and shared status/projection UX.
- Add Phase 9.30 for unified slash/CLI/instruction entries plus real CLI/generated-entry/stage-manager validation before implementation proceeds.
- Add Phase 9.31 for document hash boundary and metadata simplification: `specNormalizedContentHash`, `planNormalizedContentHash`, raw-vs-contract hash separation, close-only accepted dependency edges, and doctor repair as current-state rebuild only.
- Add Phase 9.32 for risk lifecycle graph and active runtime contract P0: composite risk signals, registered lifecycle graph templates, persisted graph instances, `LifecycleRouteProjection`, `StageWorkOrderProjection`, `EvidenceSelectionProjection`, `DiagnosticProjection`, graph-aware status/instructions/doctor/router, and stage-local preflight-first behavior.
- Add Phase 9.33 for artifact governance and evidence hygiene after 9.32 is stable: Evidence Role Contract, Selected Evidence Read Contract, Diagnostic Retention Contract, remove-safe implementation order, removal-first PASS command output, test-index artifact removal/read-model-only boundary, capability diagnostics outside validation Markdown, and root `runs/...` / `artifacts/...` diagnostic-only policy.
- Preserve direct/simple no-op behavior without forcing unneeded semantic documents.
- Add runtime closure decisions for structured manager closure requests, not free-form agent declarations.
- Add clarification gate, manager-rework, scope-resolution, and decision records for load-bearing ambiguity or non-computable transitions.
- Generate runtime-owned next actions and stage handoff packets in SQLite that reference accepted upstream artifacts and hashes when semantic downstream consumption is active.
- Define `StageWorkOrder` as a ref-first envelope of constraints, evidence obligations, closure predicates, capability surfaces, advisory signals, context refs, and execution-control policy for exactly one stage.
- Define `StageCollaborationContract` as a stage-manager/LLM-authored artifact that selects agent-team roles, skills, materials, evidence strategy, checkpoints, and rework handling; runtime registers and validates it in SQLite but does not author it.
- Define rework exhaustion handling: stage-manager stops automatic retry at the configured limit, runtime classifies ownership, and Orchestrator handles only cross-boundary control such as user decisions, redirects, authorization, capability repair, blocked reporting, or manual re-entry.
- Keep agent/team/skill outputs non-authoritative unless accepted through runtime/gate policy.

Out of scope for Phase 9:

- Autonomous agent swarm.
- Daemon-first orchestration.
- Autonomous end-to-end execution across command bundles without Orchestrator + runtime routing; bundle-internal continuation is allowed only after a validated runtime handoff to an internal target stage.
- Code graph signal providers; that is Phase 10.
- External skill side-effect execution without explicit runtime permission.
- Letting Orchestrator, stage managers, coordinators, reviewers, agent-team members, or skills mark gate pass, accepted evidence, repair closed, canonical artifact accepted, workflow completed, or ship ready.

## Acceptance criteria

- AC-1: Phase 9 has a documented target effect as a risk-driven SDD stage collaboration runtime.
- AC-2: Existing former Phase 9 code graph scope is moved to Phase 10 and no new Phase 9 reference points to code graph as the current big phase.
- AC-3: Phase 9.1 is defined as the first executable MVP: spec artifact closure plus spec -> plan stage collaboration vertical slice.
- AC-3a: Phase 9.2–9.7 extend the same protocol sequentially through plan, tasks, verifies, do, test, and goal-verify as stage-local closures, not as an overall scheduler.
- AC-3b: The Phase 9.x rollout map binds each lifecycle edge or truth projection to its accepted surface, evidence surface, and runtime output without turning Phase 9 into an overall scheduler.
- AC-4: Phase 9 references the research/model/playbook documents instead of duplicating their full content.
- AC-5: The authority boundary remains explicit: runtime owns workflow truth; Orchestrator and stage managers coordinate based on runtime; agents/skills produce candidates, reviews, findings, closure inputs, and evidence only.
- AC-6: Direct/simple paths remain lightweight and are not forced into multi-agent execution or unneeded canonical artifacts.
- AC-7: `/sdd:*` commands share command intake and target resolution, including natural-language matching against existing workflow objects before treating input as a new requirement.
- AC-8: Stage routing is directional: later-stage commands may redirect backward to missing upstream truth, while earlier-stage commands may emit handoffs or truth projections but must not auto-forward into later execution.
- AC-9: Phase 10 Code Graph Signals remain advisory and do not own lifecycle authority.
- AC-10: Phase 9 defines lifecycle-aware stage graph registration and persists active graph/runtime closure truth in SQLite projections.
- AC-11: Phase 9 defines stage artifact closure so canonical artifacts, SQLite runtime projections, and agent-authored run evidence under `.sdd/runs/<branch>/<stage>/*.md` are linked and stale behavior follows declared consumer edges.
- AC-12: Runtime next actions are computed from structured state, blockers, freshness, handoffs, truth-alignment state, evidence selection pointers, and policy reason-code mappings; Orchestrator chooses UX/dispatch behavior from those legal candidates.
- AC-13: Runtime returns non-terminal actions instead of inferring semantic truth when required closure or transition inputs are missing, conflicting, or not computable.
- AC-14: Phase 9 defines `StageWorkOrder -> StageCollaborationContract -> StageClosureRequest -> RuntimeClosureDecision -> StageOutcome` as the common stage protocol, with `StageCollaborationContract` registered as a runtime-validated SQLite projection rather than runtime-authored truth.
- AC-15: Phase 9 states that stage-manager + LLM own stage-local agent-team/skill/material selection within runtime constraints, while runtime owns legality, registration, closure, handoff, repair, and SQLite truth.
- AC-16: Phase 9 defines automatic stage-internal rework limits and the exhaustion path: stage-manager submits a report, runtime classifies ownership, and Orchestrator handles only the resulting cross-boundary next action.
- AC-17: Phase 9.10 verifies the historical full stage chain from real LLM-authored Markdown to final `ship_ready`, adds chain-level read-model expectations, and preserves the invariant that runtime close does not create or mutate Markdown.
- AC-18: Phase 9.11 removes `sync-back` from the active stage topology and normal CLI/status/instruction happy paths while preserving its completed baseline as historical validation evidence.
- AC-19: Phase 9.12–9.15 define truthAlignment, truthReconciliation, accepted evidence selection, ship gating, and clean 8-stage real LLM validation without reintroducing runtime-authored Markdown or legacy artifact path semantics.
- AC-20: Phase 9.16 defines command bundles separately from runtime stages, keeps `verifies` inside `/sdd:tasks` and `goal-verify` inside `/sdd:test`, exposes bundle/targetRuntimeStage/resumeMode/canonicalCommand routing, and validates the projection through real install/init/generated `/sdd:*` entry usage.
- AC-21: Phase 9.17 states that only `/sdd` and `/sdd:spec` perform full lifecycle/risk decision; other `/sdd:*` entries perform stage-local semantic binding and route back on goal/scope/risk/acceptance changes.
- AC-22: Phase 9.18 defines `StageRouteBinding` so task ids and natural-language task titles resolve against accepted workflow objects, ambiguity is explicit, and re-entry is preserved after lifecycle decision.
- AC-23: Phase 9.19 defines Markdown as durable semantic contract/evidence storage and SQLite as runtime-owned mutable contract/projection storage.
- AC-24: Phase 9.20 defines accepted evidence set selection and gate authority so raw, rejected, superseded, quarantined, stale, or active-attempt evidence cannot satisfy downstream gates.
- AC-25: Phase 9.21 defines truth reconciliation routing and minimal rework frontier without treating every hash change as full-chain invalidation or reintroducing sync-back as a stage.
- AC-26: Phase 9.22 defines target-effect validation through real CLI/generated-entry/stage-flow scenarios, including happy path, stage binding, lifecycle re-decision, docs-only reconciliation, code-gap partial rerun, stale evidence, and replay immutability.
- AC-27: Phase 9.23 removes remaining active and legacy sync-back/artifact semantics from new runtime, status, instruction, CLI, slash, doctor, migration, and ship-entry surfaces while preserving historical docs only as completed baseline records.
- AC-28: Phase 9.24 defines the six user command bundles separately from the eight internal runtime stages and forbids exposing `verifies` or `goal-verify` as independent user-visible happy-path commands.
- AC-29: Phase 9.25 defines SQLite-owned current lifecycle, task, validation-unit, gate, and selected-evidence state, with stage-manager and agent-team outputs remaining candidate inputs only.
- AC-30: Phase 9.26 defines projection metadata, unit-level hashes, and stale cascade rules so unchanged task or validation-unit hashes can preserve unaffected evidence across document refreshes.
- AC-31: Phase 9.27 defines evidence statuses and selection pointer freshness so downstream gates cannot consume rejected, superseded, quarantined, stale, raw latest, or active-attempt evidence without accepted selection.
- AC-32: Phase 9.28 defines manager/team/context/capability contracts that prevent authority drift back to prompts, subagent declarations, or skill/material resources.
- AC-33: Phase 9.29 defines nextIntent as advisory and requires status, instructions, generated slash entries, and CLI outputs to share the same projection fields while execution checks readiness and blockers.
- AC-34: Phase 9.30 requires real CLI/generated-entry/stage-manager validation for clean six-bundle flow, multi-task do, validation-unit test, semantic binding, truth alignment, ship, repeated-close immutability, migration/backfill, and absence of old sync-back/artifact surfaces.
- AC-35: Phase 9.31 defines raw hash, normalized content hash, contract hash, dependency edge, and current observed state as separate authority surfaces; `specs/<branch>/*.md` stops carrying runtime-maintained hash/edge metadata, and doctor repair cannot silently accept stale downstream truth.
- AC-36: Phase 9.32 defines the P0 risk-to-lifecycle graph authority so `/sdd` and `/sdd:spec` persist a lifecycle graph instance, status/instructions/doctor/router consume `LifecycleRouteProjection`, stage-local entries are preflight-first, work orders expose schemas/refs/workOrderId, and real LLM/generated-entry validation proves no source-code schema lookup or illegal stage authoring is required.
- AC-37: Phase 9.33 defines artifact governance so PASS logs, test-index artifacts, derived evidence, legacy refs, root `runs/...`, and manager closure requests are removed from or prevented from satisfying primary gate obligations, while runtime-backed status/inspect/selected-evidence surfaces still expose valid primary evidence and retained diagnostics.

# Phase 9.17 Spec — Lifecycle/Risk Entry Authority

## Goal

Make lifecycle/risk authority explicit and centralized.

Only `/sdd` and `/sdd:spec` can create or re-decide lifecycle/risk state. Other `/sdd:*` entries bind local intent to the active lifecycle and route to lifecycle decision when the input would change the workflow contract.

## Problem

Without a hard entry boundary, `/sdd:do`, `/sdd:test`, or `/sdd:ship` can accidentally become heavy mini-orchestrators. That makes every entry run risk/lifecycle logic, duplicates authority, and can silently mutate the active lifecycle graph.

## Authority model

```text
/sdd or /sdd:spec
  -> user intent + risk signal collection
  -> runtime-authorized LifecycleRiskDecision
  -> active lifecycle graph projection in SQLite

/sdd:plan|tasks|do|test|ship
  -> stage-local semantic binding
  -> use existing LifecycleRiskDecision and active graph
  -> execute legal stage action or route_to_lifecycle_decision
```

Claude Code main LLM acts as the host Orchestrator/conductor. Runtime remains the authority for lifecycle decisions, stage legality, gates, evidence selection, and SQLite truth.

## Contract shape

```ts
type LifecycleEntry = 'sdd' | 'sdd:spec';
type StageLocalEntry = 'sdd:plan' | 'sdd:tasks' | 'sdd:do' | 'sdd:test' | 'sdd:ship';
type IntentChangeClass = 'none' | 'target_change' | 'scope_change' | 'risk_change' | 'acceptance_change' | 'ambiguous';

interface LifecycleRiskDecision {
  contract: 'sdd-lifecycle-risk-decision-v1';
  branch: string;
  sourceEntry: LifecycleEntry;
  profile: 'direct' | 'compact' | 'full' | 'research' | 'maintenance' | 'blocked';
  requiredStages: SddStage[];
  skippedStages: SddStage[];
  blockedStages: SddStage[];
  allowedBundles: SddCommandBundle[];
  reasons: string[];
  inputRefs: RuntimeRef[];
  inputHash: string;
}

interface RouteToLifecycleDecision {
  contract: 'sdd-route-to-lifecycle-decision-v1';
  branch: string;
  fromEntry: StageLocalEntry;
  originalText: string;
  detectedChange: Exclude<IntentChangeClass, 'none'>;
  currentBindingRef: string | null;
  recommendedEntry: LifecycleEntry;
  reentryTarget: StageLocalEntry | null;
  reasons: string[];
}
```

## Required behavior

- `/sdd` may decide the shortest safe lifecycle for natural-language work.
- `/sdd:spec` may decide or re-decide lifecycle when spec goal/scope/risk changes.
- Stage-local entries must consume the current active lifecycle graph.
- If a stage-local entry detects a lifecycle-changing request, it must stop and route back rather than decide locally.
- Runtime persists decision/projection state in SQLite; Markdown carries semantic docs/evidence only.

## Acceptance criteria

- AC-1: Lifecycle/risk decision creation is documented as exclusive to `/sdd` and `/sdd:spec`.
- AC-2: Stage-local entries document binding-only semantics.
- AC-3: `route_to_lifecycle_decision` preserves original stage intent for re-entry.
- AC-4: Runtime records lifecycle/risk state in SQLite projections/events, not rewritten Markdown.
- AC-5: Status/instructions explain why a stage-local entry routed back when scope/risk/acceptance changed.

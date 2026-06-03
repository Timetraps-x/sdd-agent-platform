# Phase 9.18 Spec — Stage Route Binding and Re-entry Rules

## Goal

Define how stage-local `/sdd:*` entries bind user text to the active lifecycle and route work without owning lifecycle authority.

## Problem

A command such as `/sdd:do 做登录` is not a new spec by default. If the active task set already contains a login task, it should bind to that task like `/sdd:do T1`. If it expands scope or changes acceptance, it must route back to lifecycle/spec decision.

## Contract shape

```ts
type StageRouteBindingStatus = 'bound' | 'ambiguous' | 'not_found' | 'stale_upstream' | 'boundary_expanding' | 'blocked';

type StageRouteTargetKind = 'task' | 'stage' | 'gate' | 'evidence_set' | 'ship_scope';

interface StageRouteBinding {
  contract: 'sdd-stage-route-binding-v1';
  branch: string;
  entry: 'sdd:plan' | 'sdd:tasks' | 'sdd:do' | 'sdd:test' | 'sdd:ship';
  bundle: SddCommandBundle;
  targetRuntimeStage: SddStage;
  userText: string;
  status: StageRouteBindingStatus;
  targetKind: StageRouteTargetKind | null;
  targetId: string | null;
  matchedRefs: RuntimeRef[];
  activeLifecycleDecisionRef: string | null;
  nextAction: 'enter_stage' | 'run_internal_stage' | 'ask_clarification' | 'route_to_lifecycle_decision' | 'runtime_repair_required' | 'blocked';
  reasons: string[];
}
```

## Binding rules

- `/sdd:plan` binds to current accepted spec and plan stage state.
- `/sdd:tasks` binds to task-slicing or verifies substage inside the tasks bundle.
- `/sdd:do` binds to exactly one accepted task boundary.
- `/sdd:test` binds to task/batch/wave validation target or goal-verify substage inside the test bundle.
- `/sdd:ship` binds to current ship readiness scope and truthAlignment/accepted evidence state.

## Re-entry rules

A route to lifecycle decision must preserve:

- original entry and text,
- detected change class,
- current candidate target refs,
- recommended lifecycle entry,
- return bundle and target runtime stage after decision.

## Acceptance criteria

- AC-1: Every user-visible command bundle has a documented stage route binding rule.
- AC-2: Natural-language task names resolve through accepted task contracts, not phrase-specific hardcoding.
- AC-3: Ambiguity and boundary expansion never execute implementation directly.
- AC-4: Re-entry can restore the original local intent after lifecycle decision.
- AC-5: Status/nextIntent can display bundle and target runtime stage for bound or redirected inputs.

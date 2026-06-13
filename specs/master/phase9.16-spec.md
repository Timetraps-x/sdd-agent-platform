# Phase 9.16 Spec — Command Bundle Routing and Intra-Entry Stage Automation

## Goal

Make `/sdd:*` command projections accurately represent the active 8-stage runtime without adding user-visible commands for internal substages.

## Problem

The active runtime has eight stages, but the desired user surface is smaller:

- `/sdd:tasks` should cover `tasks` and `verifies`.
- `/sdd:test` should cover `test` and `goal-verify`.

Without an explicit bundle model, status, help, instructions, generated slash entries, and Orchestrator routing can drift: test completion may appear to route directly to ship, verifies/goal-verify may look like missing slash commands, or old artifact/sync-back semantics may reappear in entry text.

## Required behavior

- Runtime stages remain first-class and separately closed.
- User-visible command bundles map to one or more runtime stages.
- Orchestrator/runtime routing returns a target bundle and a target runtime stage.
- A bundle may continue to the next internal runtime stage only when runtime has emitted a fresh legal handoff and the next stage is inside the same bundle.
- Cross-bundle transitions still stop at Orchestrator routing.
- Generated entries must point to `runs/<branch>/<stage>/*.md` evidence and never to legacy `.sdd/runs/<branch>/evidence/artifacts` or generic `artifacts/*.md` happy-path evidence.

## Command bundle map

```text
spec  -> [spec]
plan  -> [plan]
tasks -> [tasks, verifies]
do    -> [do]
test  -> [test, goal-verify]
ship  -> [ship]
```

## Contract shape

```ts
type SddCommandBundle = 'spec' | 'plan' | 'tasks' | 'do' | 'test' | 'ship';
type BundleResumeMode = 'start' | 'resume' | 'repair' | 'reconcile';

interface CommandBundlePlan {
  contract: 'sdd-command-bundle-plan-v1';
  branch: string;
  bundle: SddCommandBundle;
  stages: SddStage[];
  targetRuntimeStage: SddStage;
  resumeMode: BundleResumeMode;
  canonicalCommand: string;
  displayCommand: string;
  canAutoAdvanceWithinBundle: boolean;
  autoAdvanceTo: SddStage | null;
  stopReasons: string[];
  evidenceSurface: string[];
}
```

## Acceptance criteria

- AC-1: `/sdd:tasks` generated entry explicitly drives `tasks close` then `verifies close` when runtime handoff allows it.
- AC-2: `/sdd:test` generated entry explicitly drives test evidence/close then `goal-verify close` when runtime handoff allows it.
- AC-3: Status/next intent does not route from accepted test evidence directly to ship when goal-verify/truthAlignment is missing.
- AC-4: Runtime routing can represent target substages such as `bundle=tasks,targetRuntimeStage=verifies` and `bundle=test,targetRuntimeStage=goal-verify`.
- AC-5: No generated entry or instruction happy path contains `.sdd/runs/<branch>/evidence/artifacts`, generic `artifacts/*.md`, `sync-back`, `sync_back`, or `ready_for_sync_back` semantics.
- AC-6: Real install/init/generated `/sdd:*` validation demonstrates the projection through CLI surfaces rather than mock-only assertions.

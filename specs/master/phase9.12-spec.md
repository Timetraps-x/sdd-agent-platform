# Phase 9.12 Spec — Truth Alignment Runtime Projection

## Goal

Introduce a runtime projection/read model that compares declared SDD truth with accepted implementation/test/goal reality after goal verification.

## Projection shape

```ts
TruthAlignmentProjection {
  contract: 'sdd-truth-alignment-v1'
  branch: string
  sourceStage: 'goal-verify'
  declaredTruthRefs: RuntimeRef[]
  acceptedRealityRefs: RuntimeRef[]
  status: 'aligned' | 'drift_detected' | 'update_required' | 'blocked'
  ownerStage: 'spec' | 'plan' | 'tasks' | 'verifies' | null
  semanticImpact: 'none' | 'bounded' | 'material'
  staleRefs: RuntimeRef[]
  invalidatesStages: SddStage[]
  reasons: string[]
}
```

## Requirements

- Runtime computes ref/hash freshness, missing refs, stale refs, and projection status from SQLite projections plus refs/hashes.
- Agent/stage-manager authored evidence provides semantic-impact claims; runtime registers and validates refs/hashes only.
- Truth alignment is not a stage and does not use `runs/<branch>/sync-back/*` as the normal surface.
- Status and compact JSON expose a concise truthAlignment summary.

## Out of scope

- Evidence selection/pollution isolation; covered by Phase 9.13.
- Ship gate enforcement; covered by Phase 9.14.

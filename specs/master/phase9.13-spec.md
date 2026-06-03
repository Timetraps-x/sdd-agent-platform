# Phase 9.13 Spec — Truth Reconciliation and Evidence Selection

## Goal

Prevent evidence pollution and avoid unnecessary full-chain reruns when SDD contract files change. Runtime must preserve append-only history while downstream stages consume only active accepted evidence selections.

## Concepts

```ts
AcceptedStageEvidenceSet {
  stage: SddStage
  taskId?: string
  acceptedRefs: RuntimeRef[]
  partialRefs: RuntimeRef[]
  supersededRefs: RuntimeRef[]
  rejectedRefs: RuntimeRef[]
  quarantinedRefs: RuntimeRef[]
  staleRefs: RuntimeRef[]
  activeAttemptRefs: RuntimeRef[]
  boundInputHashes: Record<string, string>
  selectionReasons: string[]
}
```

```ts
TruthReconciliationDecision {
  contract: 'sdd-truth-reconciliation-v1'
  ownerStage: 'spec' | 'plan' | 'tasks' | 'verifies'
  changedRef: RuntimeRef
  oldHash: string
  newHash: string
  changeKind: 'documentation_catchup' | 'clarification' | 'acceptance_change' | 'scope_change' | 'implementation_mismatch'
  semanticImpact: 'none' | 'bounded' | 'material'
  preservesEvidenceRefs: RuntimeRef[]
  supersedesEvidenceRefs: RuntimeRef[]
  invalidatesStages: SddStage[]
}
```

## Requirements

- Repeated do/test/goal-verify/reconciliation attempts are append-only.
- Downstream consumers use accepted evidence pointers, not all Markdown files in a stage directory.
- Raw hash changes are separated from semantic impact.
- Runtime computes invalidation frontier from ref/hash freshness, provenance, compatibility, and selection state.
- Agent/stage-manager evidence supplies semantic impact and reconciliation rationale.

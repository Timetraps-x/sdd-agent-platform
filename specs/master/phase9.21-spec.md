# Phase 9.21 Spec — Truth Reconciliation Routing and Minimal Rework Frontier

## Goal

Route truth drift to the smallest correct owner stage and downstream frontier.

## Problem

After goal verification, the accepted implementation reality can diverge from declared SDD truth. Sometimes only docs are stale; sometimes acceptance changed; sometimes implementation direction is wrong. A raw hash change must not force a full rerun by default, but material semantic drift must not be ignored.

## Drift classes

```text
documentation_catchup: accepted reality is correct; docs need catch-up
clarification: wording/detail changes without changing acceptance
acceptance_change: acceptance criteria changed
scope_change: task/spec scope changed
implementation_mismatch: code does not satisfy accepted truth
validation_mismatch: validation evidence does not prove accepted truth
gate_policy_mismatch: runtime gate policy/evidence selection is inconsistent
```

## Contract shape

```ts
type TruthDriftClass = 'documentation_catchup' | 'clarification' | 'acceptance_change' | 'scope_change' | 'implementation_mismatch' | 'validation_mismatch' | 'gate_policy_mismatch';
type SemanticImpact = 'none' | 'bounded' | 'material';

interface TruthReconciliationDecision {
  contract: 'sdd-truth-reconciliation-v1';
  branch: string;
  ownerStage: 'spec' | 'plan' | 'tasks' | 'verifies' | 'do' | 'test' | 'goal-verify' | 'ship';
  changedRef: RuntimeRef;
  oldHash: string;
  newHash: string;
  changeKind: TruthDriftClass;
  semanticImpact: SemanticImpact;
  preservesEvidenceRefs: RuntimeRef[];
  supersedesEvidenceRefs: RuntimeRef[];
  invalidatesStages: SddStage[];
  minimalFrontier: SddStage[];
  nextIntent: WorkflowNextIntent;
  reasons: string[];
}
```

## Frontier rules

- Runtime computes structural freshness from refs/hashes/consumer edges/accepted pointers.
- Stage-manager or agent evidence supplies semantic-impact judgment.
- `semanticImpact=none` can preserve downstream evidence after owner-stage doc catch-up and hash refresh.
- `semanticImpact=bounded` invalidates only consumers of the changed bounded contract.
- `semanticImpact=material` routes to the owner stage and invalidates the affected downstream frontier.
- do/test reruns append new attempts and may reference preserved prior evidence; they do not overwrite old evidence.

## Acceptance criteria

- AC-1: Every truth drift class has a deterministic owner-stage routing rule.
- AC-2: Runtime explains minimal frontier from refs, hashes, consumer edges, semantic impact, and accepted evidence selection.
- AC-3: Docs-only catch-up can avoid code rerun when accepted evidence is preserved.
- AC-4: Implementation mismatch creates new do/test attempts and quarantines or supersedes polluted evidence.
- AC-5: nextIntent points to the owning bundle/runtime stage and never resurrects sync-back as a stage.

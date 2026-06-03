# Phase 9.20 Spec — Accepted Evidence Selection and Gate Authority Unification

## Goal

Make accepted evidence selection the only evidence path consumed by gates and downstream stages.

## Problem

Append-only runs are necessary for auditability, but they create evidence pollution if downstream gates read every file under a stage directory or treat the latest write as automatically accepted. Runtime must select active accepted evidence and ignore superseded, rejected, quarantined, stale, and active-attempt refs for gate satisfaction.

## Contract shape

```ts
type EvidenceRefStatus = 'candidate' | 'accepted' | 'partial' | 'superseded' | 'rejected' | 'quarantined' | 'stale' | 'active_attempt';

interface AcceptedStageEvidenceSet {
  contract: 'sdd-accepted-stage-evidence-set-v1';
  branch: string;
  stage: SddStage;
  taskId?: string;
  acceptedRefs: RuntimeRef[];
  partialRefs: RuntimeRef[];
  supersededRefs: RuntimeRef[];
  rejectedRefs: RuntimeRef[];
  quarantinedRefs: RuntimeRef[];
  staleRefs: RuntimeRef[];
  activeAttemptRefs: RuntimeRef[];
  boundInputHashes: Record<string, string>;
  selectionReasons: string[];
}

interface GateEvidenceBinding {
  contract: 'sdd-gate-evidence-binding-v1';
  branch: string;
  gate: string;
  selectionPointerRef: string;
  acceptedEvidenceSetRef: string;
  selectedRefs: RuntimeRef[];
  blockedRefs: RuntimeRef[];
  decision: 'pass' | 'fail' | 'blocked';
  reasons: string[];
}
```

## Authority precedence

```text
1. Safety and permission policy
2. Active lifecycle graph and stage legality
3. Canonical Markdown refs/hashes accepted by runtime
4. Runtime accepted evidence set and selection pointer
5. Runtime truthAlignment/truthReconciliation/gate projections
6. Stage-manager recommendation and agent evidence
7. Advisory LLM rationale, skill output, or raw logs
```

## Required behavior

- Gate decisions must cite selected accepted evidence refs.
- Raw files, command success, or reviewer text cannot pass a gate alone.
- Switching accepted evidence creates an audit event.
- Historical evidence remains readable but not active unless selected.
- Downstream status explains why a ref is accepted, stale, superseded, rejected, quarantined, or ignored.

## Acceptance criteria

- AC-1: Every gate decision traces to accepted evidence selection.
- AC-2: Directory scans cannot satisfy gates without selection pointer state.
- AC-3: Repeated do/test attempts are append-only and do not pollute downstream truth.
- AC-4: Rejected/superseded/quarantined/stale refs are visible but not consumable.
- AC-5: Gate output is explainable from structured runtime projections.

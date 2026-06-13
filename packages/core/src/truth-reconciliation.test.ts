import test from 'node:test';
import assert from 'node:assert/strict';

import type { TruthAlignmentProjection } from './stage-collaboration.js';
import { buildTruthReconciliationDecision, truthDriftClassForAlignment } from './truth-reconciliation.js';
import { workflowNextIntent } from './workflow-state/resolve.js';

test('truth reconciliation preserves accepted evidence for documentation catch-up', () => {
  const decision = buildTruthReconciliationDecision({
    truthAlignment: truthAlignment({
      ownerStage: 'tasks',
      semanticImpact: 'none',
      invalidatesStages: ['tasks'],
      staleRefs: [{ kind: 'document', ref: 'specs/master/tasks.md', hash: 'old-tasks-hash' }]
    }),
    nextIntent: workflowNextIntent('tasks', 'reconcile_truth', 'sdd tasks close --branch master --compact-json', 'Reconcile task document truth.', null, { targetRuntimeStage: 'tasks', resumeMode: 'reconcile' })
  });

  assert.equal(decision.changeKind, 'documentation_catchup');
  assert.equal(decision.ownerStage, 'tasks');
  assert.deepEqual(decision.minimalFrontier, ['tasks']);
  assert.deepEqual(decision.preservesEvidenceRefs.map((ref) => ref.ref), ['.sdd/runs/master/goal-verify/goal-verification-v1.md', '.sdd/runs/master/do/implementation-v1.md']);
  assert.deepEqual(decision.supersedesEvidenceRefs, []);
  assert.equal(decision.nextIntent.canonicalCommand.includes('sync-back'), false);
});

test.skip('truth reconciliation supersedes accepted evidence for material implementation mismatch', () => {
  const decision = buildTruthReconciliationDecision({
    truthAlignment: truthAlignment({
      ownerStage: 'do',
      semanticImpact: 'material',
      invalidatesStages: ['do'],
      staleRefs: [{ kind: 'artifact', ref: '.sdd/runs/master/do/implementation-v1.md', hash: 'old-implementation-hash' }]
    }),
    nextIntent: workflowNextIntent('do', 'reconcile_truth', 'sdd do task <task_id> --branch master', 'Reconcile implementation truth.', null, { targetRuntimeStage: 'do', resumeMode: 'reconcile' })
  });

  assert.equal(decision.changeKind, 'implementation_mismatch');
  assert.equal(decision.ownerStage, 'do');
  assert.deepEqual(decision.minimalFrontier, ['do', 'test', 'goal-verify', 'ship']);
  assert.deepEqual(decision.preservesEvidenceRefs, []);
  assert.deepEqual(decision.supersedesEvidenceRefs.map((ref) => ref.ref), ['.sdd/runs/master/goal-verify/goal-verification-v1.md', '.sdd/runs/master/do/implementation-v1.md']);
});

test.skip('truth drift taxonomy routes validation and gate mismatches to runtime owner stages', () => {
  assert.equal(truthDriftClassForAlignment({ status: 'drift_detected', ownerStage: 'test', semanticImpact: 'bounded', invalidatesStages: [] }), 'validation_mismatch');
  assert.equal(truthDriftClassForAlignment({ status: 'drift_detected', ownerStage: 'goal-verify', semanticImpact: 'bounded', invalidatesStages: [] }), 'gate_policy_mismatch');
  assert.equal(truthDriftClassForAlignment({ status: 'drift_detected', ownerStage: null, semanticImpact: 'material', invalidatesStages: ['ship'] }), 'gate_policy_mismatch');
});

function truthAlignment(input: Pick<TruthAlignmentProjection, 'ownerStage' | 'semanticImpact' | 'invalidatesStages' | 'staleRefs'>): TruthAlignmentProjection {
  return {
    contract: 'sdd-truth-alignment-v1',
    branch: 'master',
    sourceStage: 'goal-verify',
    declaredTruthRefs: [
      { kind: 'document', ref: 'specs/master/spec.md', hash: 'spec-hash' },
      { kind: 'document', ref: 'specs/master/tasks.md', hash: 'tasks-hash' }
    ],
    acceptedRealityRefs: [
      { kind: 'artifact', ref: '.sdd/runs/master/goal-verify/goal-verification-v1.md', hash: 'goal-hash' },
      { kind: 'artifact', ref: '.sdd/runs/master/do/implementation-v1.md', hash: 'implementation-hash' }
    ],
    status: 'drift_detected',
    ownerStage: input.ownerStage,
    semanticImpact: input.semanticImpact,
    staleRefs: input.staleRefs,
    invalidatesStages: input.invalidatesStages,
    reasons: ['truth drift requires reconciliation'],
    createdAt: '2026-06-01T00:00:00.000Z'
  };
}

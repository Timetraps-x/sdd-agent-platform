import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { initProject } from '../config/init-project.js';
import { recordTruthAlignmentProjection, type TruthAlignmentProjection } from '../stage-collaboration.js';
import { validTaskMarkdown, writeBranchDocs } from '../test-support/fixtures.js';
import { runShip } from './ship.js';

test.skip('ship dry-run blocks unresolved truth reconciliation and points to owner-manager route', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-ship-truth-reconcile-'));
  try {
    await initProject(root);
    await writeBranchDocs(root, 'master', validTaskMarkdown('T1', []));
    await recordTruthAlignmentProjection(root, truthAlignmentProjection());

    const ship = await runShip(root, { branch: 'master', dryRun: true });
    const check = ship.checks.find((entry) => entry.name === 'truth_reconciliation');

    assert.equal(ship.status, 'BLOCKED');
    assert.equal(check?.status, 'BLOCKED');
    assert.match(check?.message ?? '', /change=implementation_mismatch impact=material owner=do-manager frontier=do>test>goal-verify>ship/);
    assert.equal(check?.nextAction, 'sdd do task <task_id> --branch master');
    assert.equal(ship.projectStatus.truthReconciliation?.nextIntent.canonicalCommand.includes('sync-back'), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

function truthAlignmentProjection(): TruthAlignmentProjection {
  return {
    contract: 'sdd-truth-alignment-v1',
    branch: 'master',
    sourceStage: 'goal-verify',
    declaredTruthRefs: [{ kind: 'document', ref: 'specs/master/tasks.md', hash: 'tasks-hash' }],
    acceptedRealityRefs: [{ kind: 'artifact', ref: '.sdd/runs/master/do/implementation-v1.md', hash: 'implementation-hash' }],
    status: 'drift_detected',
    ownerStage: 'do',
    semanticImpact: 'material',
    staleRefs: [{ kind: 'artifact', ref: '.sdd/runs/master/do/implementation-v1.md', hash: 'old-implementation-hash' }],
    invalidatesStages: ['do'],
    reasons: ['accepted implementation evidence no longer matches declared truth'],
    createdAt: '2026-06-01T00:00:00.000Z'
  };
}

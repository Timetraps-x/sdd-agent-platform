import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { initProject } from './config/init-project.js';
import { hashDocumentContent } from './sdd-docs/document-hashes.js';
import {
  RUNTIME_PROJECTION_P0_INVENTORY,
  inspectRuntimeProjectionP0,
  recordRuntimeRefHashRegistryProjection
} from './runtime-projection-p0.js';

const fixedTime = '2026-05-31T00:00:00.000Z';

test('Phase 9.19 P0 inventory keeps mutable runtime state in SQLite primitives', () => {
  const byKey = new Map(RUNTIME_PROJECTION_P0_INVENTORY.map((item) => [item.key, item]));

  assert.equal(RUNTIME_PROJECTION_P0_INVENTORY.length, 22);
  assert.equal(byKey.get('lifecycleDecisions')?.primitive, 'projections:phase8_lifecycle_risk_decision');
  assert.equal(byKey.get('stageRuns')?.primitive, 'projections:phase8_stage_run');
  assert.equal(byKey.get('stageHandoffs')?.primitive, 'projections:phase8_workflow_handoff');
  assert.equal(byKey.get('evidenceItems')?.storage, 'sqlite-ref-hash-only');
  assert.equal(byKey.get('evidenceSets')?.storage, 'sqlite-ref-hash-only');
  assert.equal(byKey.get('workflowCurrentState')?.primitive, 'projections:phase9_25_workflow_current_state');
  assert.equal(byKey.get('workflowCurrentState')?.storage, 'sqlite-projection');
  assert.equal(byKey.get('taskOrchestration')?.primitive, 'projections:phase9_26_task_orchestration');
  assert.equal(byKey.get('validationUnits')?.primitive, 'projections:phase9_26_validation_unit');
  assert.equal(byKey.get('truthAlignment')?.primitive, 'projections:phase9_12_truth_alignment');
  assert.equal(byKey.get('nextIntent')?.storage, 'sqlite-projection');
  assert.equal(byKey.get('nextIntent')?.primitive, 'projections:phase9_29_next_intent');
  assert.equal(byKey.get('lifecycleGraphInstances')?.primitive, 'projections:phase9_lifecycle_graph_instance');
  assert.equal(byKey.get('lifecycleRoutes')?.primitive, 'projections:phase9_lifecycle_route_projection');
  assert.equal(byKey.get('stageWorkOrders')?.primitive, 'projections:phase9_stage_work_order_projection');
  assert.equal(byKey.get('evidenceSelections')?.primitive, 'projections:phase9_evidence_selection_projection');
  assert.equal(byKey.get('diagnosticProjections')?.primitive, 'projections:phase9_diagnostic_projection');
  assert.equal(RUNTIME_PROJECTION_P0_INVENTORY.every((item) => item.writer === 'runtime'), true);
  assert.equal(RUNTIME_PROJECTION_P0_INVENTORY.every((item) => item.markdownBodyAuthority === false), true);
});

test('Phase 9.19 ref/hash registry is idempotent and reports stale refs without rewriting Markdown', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-runtime-projection-p0-'));
  try {
    await initProject(root);
    const artifactRef = '.sdd/runs/master/do/implementation-v1.md';
    const artifactPath = path.join(root, artifactRef);
    await mkdir(path.dirname(artifactPath), { recursive: true });
    const artifact = [
      '---',
      'contract: sdd-do-implementation-v1',
      'branch: master',
      'stage: do',
      'kind: implementation_evidence',
      'producer: implementer',
      '---',
      '',
      'Implementation evidence.'
    ].join('\n');
    await writeFile(artifactPath, artifact, 'utf8');
    const artifactHash = hashDocumentContent(artifact);

    const first = await recordRuntimeRefHashRegistryProjection(root, {
      branch: 'master',
      refs: [{ kind: 'artifact', ref: artifactRef, hash: artifactHash }],
      generatedAt: fixedTime
    });
    const second = await recordRuntimeRefHashRegistryProjection(root, {
      branch: 'master',
      refs: [{ kind: 'artifact', ref: artifactRef, hash: artifactHash }],
      generatedAt: '2026-05-31T00:01:00.000Z'
    });
    const beforeInspectHash = hashDocumentContent(await readFile(artifactPath, 'utf8'));
    const freshDiagnostic = await inspectRuntimeProjectionP0(root, 'master');
    const afterInspectHash = hashDocumentContent(await readFile(artifactPath, 'utf8'));

    assert.equal(first.status, 'created');
    assert.equal(first.envelope.payload.status, 'fresh');
    assert.equal(second.status, 'unchanged');
    assert.equal(second.envelope.id, first.envelope.id);
    assert.equal(freshDiagnostic.status, 'pass');
    assert.equal(freshDiagnostic.refHashRegistry.status, 'fresh');
    assert.equal(freshDiagnostic.refHashRegistry.envelopeStaleness, 'fresh');
    assert.equal(beforeInspectHash, afterInspectHash);

    const changedArtifact = `${artifact}\nChanged after registry.\n`;
    await writeFile(artifactPath, changedArtifact, 'utf8');
    const changedHashBeforeInspect = hashDocumentContent(await readFile(artifactPath, 'utf8'));
    const staleDiagnostic = await inspectRuntimeProjectionP0(root, 'master');
    const changedHashAfterInspect = hashDocumentContent(await readFile(artifactPath, 'utf8'));

    assert.equal(staleDiagnostic.status, 'blocked');
    assert.equal(staleDiagnostic.refHashRegistry.status, 'blocked');
    assert.equal(staleDiagnostic.refHashRegistry.envelopeStaleness, 'stale');
    assert.deepEqual(staleDiagnostic.refHashRegistry.staleRefs.map((ref) => ref.ref), [artifactRef]);
    assert.match(staleDiagnostic.refHashRegistry.reasons[0], /hash is stale/);
    assert.equal(changedHashBeforeInspect, changedHashAfterInspect);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

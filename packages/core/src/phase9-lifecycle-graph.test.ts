import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { initProject } from './config/init-project.js';
import { evaluateLifecycleRiskDecision, recordLifecycleRiskDecisionProjection } from './risk/kernel.js';
import type { CodingRiskSignal, LifecycleRiskDecision } from './risk/contracts.js';
import {
  DIAGNOSTIC_PROJECTION_TYPE,
  EVIDENCE_SELECTION_PROJECTION_TYPE,
  LIFECYCLE_GRAPH_INSTANCE_PROJECTION_TYPE,
  LIFECYCLE_ROUTE_PROJECTION_TYPE,
  STAGE_WORK_ORDER_PROJECTION_TYPE,
  buildLifecycleGraphInstance,
  buildLifecycleRouteProjection,
  lifecycleGraphScopeKey,
  readLifecycleGraphAuthority,
  recordLifecycleGraphBundle
} from './lifecycle-graph.js';

const generatedAt = '2026-06-03T00:00:00.000Z';

test('Phase 9.32 lifecycle graph derives direct profile route and work orders', () => {
  const decision = decisionFor([]);
  const graph = buildLifecycleGraphInstance(decision, generatedAt);
  const route = buildLifecycleRouteProjection(decision, graph, { kind: 'projection', ref: `${LIFECYCLE_GRAPH_INSTANCE_PROJECTION_TYPE}:${lifecycleGraphScopeKey(decision.scope)}` }, generatedAt);

  assert.equal(graph.templateId, 'direct');
  assert.deepEqual(graph.requiredStages, ['do', 'test']);
  assert.equal(graph.nextStage, 'do');
  assert.equal(graph.nodes.find((node) => node.stage === 'plan')?.state, 'skipped');
  assert.equal(route.status, 'ready');
  assert.equal(route.canonicalCommand, 'sdd do task <task_id-or-task-text> --branch master --preflight --json');
});

test('Phase 9.32 lifecycle graph writes full profile authority bundle', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-phase9-lifecycle-graph-'));
  try {
    await initProject(root);
    const decision = decisionFor([signal('source', 'high')]);
    await recordLifecycleRiskDecisionProjection(root, decision);
    const write = await recordLifecycleGraphBundle(root, decision, { generatedAt });
    const authority = await readLifecycleGraphAuthority(root, decision.scope);

    assert.equal(write.graph.projectionType, LIFECYCLE_GRAPH_INSTANCE_PROJECTION_TYPE);
    assert.equal(write.route.projectionType, LIFECYCLE_ROUTE_PROJECTION_TYPE);
    assert.equal(write.workOrders.length, 8);
    assert.equal(write.evidenceSelections.length, 8);
    assert.equal(write.diagnostics.length, 0);
    assert.equal(write.workOrders[0].projectionType, STAGE_WORK_ORDER_PROJECTION_TYPE);
    assert.equal(write.evidenceSelections[0].projectionType, EVIDENCE_SELECTION_PROJECTION_TYPE);
    assert.equal(authority.status, 'fresh');
    assert.equal(authority.route?.payload.nextStage, 'spec');
    assert.equal(authority.workOrders.find((workOrder) => workOrder.payload.stage === 'ship')?.payload.closureCommand, 'sdd ship close --branch master --compact-json');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Phase 9.32 lifecycle graph records blocking diagnostic for blocked decisions', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-phase9-lifecycle-graph-blocked-'));
  try {
    await initProject(root);
    const decision = decisionFor([signal('workflow', 'blocked')]);
    await recordLifecycleRiskDecisionProjection(root, decision);
    const write = await recordLifecycleGraphBundle(root, decision, { generatedAt });
    const authority = await readLifecycleGraphAuthority(root, decision.scope);

    assert.equal(write.graph.payload.terminalState, 'blocked');
    assert.equal(write.route.payload.status, 'blocked');
    assert.equal(write.workOrders.length, 0);
    assert.equal(write.diagnostics.length, 1);
    assert.equal(write.diagnostics[0].projectionType, DIAGNOSTIC_PROJECTION_TYPE);
    assert.equal(authority.status, 'fresh');
    assert.equal(authority.diagnostics[0].payload.kind, 'lifecycle_blocked');
    assert.deepEqual(authority.diagnostics[0].payload.recoveryCommands, ['sdd lifecycle decide --branch master --json', 'sdd status --branch master --json']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

function decisionFor(signals: CodingRiskSignal[]): LifecycleRiskDecision {
  return evaluateLifecycleRiskDecision({
    scope: { branch: 'master' },
    signals,
    factSet: { request: { intentKnown: true, acceptanceKnown: true, validationKnown: true }, documents: { specExists: true, planExists: true, tasksExists: true, verifiesExists: true } },
    generatedAt
  });
}

function signal(dimension: CodingRiskSignal['dimension'], level: CodingRiskSignal['level']): CodingRiskSignal {
  return {
    id: `signal:${dimension}:${level}`,
    dimension,
    level,
    scope: { branch: 'master' },
    confidence: 'high',
    inputRefs: [{ kind: 'document', ref: 'specs/master/spec.md' }],
    reasons: [`${dimension} ${level} risk`]
  };
}

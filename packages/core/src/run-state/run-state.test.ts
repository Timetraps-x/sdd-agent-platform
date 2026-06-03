import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { initProject } from '../config/init-project.js';
import { readRunEvents } from './events.js';
import { createRun, listRuns, readRunState, writeRunState } from './run-state.js';
import { validTaskMarkdown, writeBranchDocs } from '../test-support/fixtures.js';
import { getRunDir } from '../runtime-paths.js';
import { exists } from '../storage/json-io.js';
import { buildRunDurationBreakdown } from './timing.js';

test('createRun writes state and append-only events', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-runtime-'));
  try {
    await initProject(root);
    const state = await createRun(root);
    const restored = await readRunState(root, state.runId);
    assert.equal(restored.contract, 'phase-1.2-run-state-contract');
    assert.equal(restored.lifecycleDecision?.contract, 'sdd-lifecycle-decision-v1');
    assert.equal(restored.lifecycleDecision?.version, '1.3.0');
    const events = await readRunEvents(root, state.runId);
    assert.equal(events.some((event) => event.event === 'run_started'), true);
    assert.equal(events.some((event) => event.event === 'lifecycle_decision_recorded'), true);
    assert.equal(await exists(getRunDir(root, state.runId)), false);
    await assert.rejects(access(path.join(root, '.sdd', 'runs')));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('createRun binds scoped branch task metadata', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-runtime-scoped-'));
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));

    const state = await createRun(root, { branch: 'feature', taskId: 'T1' });
    const restored = await readRunState(root, state.runId);

    assert.equal(restored.partition, 'feature');
    assert.equal(restored.gitBranch, 'feature');
    assert.equal(restored.currentTask, 'T1');
    assert.equal(restored.taskId, 'T1');
    assert.deepEqual(restored.affectedFiles, ['packages/core/src/index.ts']);
    assert.equal(restored.artifactRoot.replace(/\\/g, '/'), '.sdd/runs/feature');
    assert.equal(await exists(path.join(root, '.sdd', 'runs')), false);
    assert.equal(restored.documentSnapshot.tasksHash !== null, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('listRuns sorts run summaries by updated time descending', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-run-list-'));
  try {
    await initProject(root);
    const older = await createRun(root, { runId: 'run-older' });
    const newer = await createRun(root, { runId: 'run-newer' });
    const olderState = { ...older, updatedAt: '2026-05-01T00:00:00.000Z' };
    const newerState = { ...newer, updatedAt: '2026-05-02T00:00:00.000Z' };
    await writeRunState(root, olderState);
    await writeRunState(root, newerState);

    const runs = await listRuns(root);

    assert.deepEqual(runs.map((run) => run.runId), ['run-newer', 'run-older']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('buildRunDurationBreakdown classifies runtime gaps and validation contributors', () => {
  const base = {
    contract: 'phase-1.2-run-state-contract',
    runId: 'run-1',
    createdAt: '2026-05-01T00:00:00.000Z',
    updatedAt: '2026-05-01T00:01:00.000Z',
    status: 'blocked',
    phase: 'test',
    currentTask: 'T1',
    taskId: 'T1',
    partition: 'master',
    gitBranch: null,
    artifactRoot: '',
    lifecycleDecision: null,
    documentSnapshot: { specHash: null, planHash: null, tasksHash: null, verifyHash: null },
    affectedFiles: [],
    tasks: {},
    delegations: {},
    artifacts: [],
    validation: { status: 'blocked', commands: [], evidence: [] },
  } as const;

  const breakdown = buildRunDurationBreakdown(base, {
    events: [
      { contract: 'sdd-event-log-v1', runId: 'run-1', time: '2026-05-01T00:00:00.000Z', event: 'lifecycle_decision_recorded' },
      { contract: 'sdd-event-log-v1', runId: 'run-1', time: '2026-05-01T00:00:05.000Z', event: 'run_context_bound' },
      { contract: 'sdd-event-log-v1', runId: 'run-1', time: '2026-05-01T00:00:06.000Z', event: 'agent_invocation_started' },
      { contract: 'sdd-event-log-v1', runId: 'run-1', time: '2026-05-01T00:00:16.000Z', event: 'runtime_output_received' },
      { contract: 'sdd-event-log-v1', runId: 'run-1', time: '2026-05-01T00:00:20.000Z', event: 'validation_started' },
      { contract: 'sdd-event-log-v1', runId: 'run-1', time: '2026-05-01T00:00:30.000Z', event: 'validation_completed' },
      { contract: 'sdd-event-log-v1', runId: 'run-1', time: '2026-05-01T00:00:40.000Z', event: 'workflow_gate_blocked', data: { status: 'blocked' } },
      { contract: 'sdd-event-log-v1', runId: 'run-1', time: '2026-05-01T00:00:50.000Z', event: 'run_finished' }
    ],
    testSteps: [{ stepId: 'step-1', testRunId: 'test-1', runId: 'run-1', taskId: 'T1', command: 'npm test', status: 'PASS', exitCode: 0, durationMs: 12_000, outputArtifact: 'artifacts/test.log', payload: { startedAt: '2026-05-01T00:00:30.000Z', endedAt: '2026-05-01T00:00:42.000Z' } }]
  });

  assert.equal(breakdown.elapsedDurationMs, 60_000);
  assert.equal(breakdown.queueOrBindDurationMs, 5_000);
  assert.equal(breakdown.hostWaitingDurationMs, 10_000);
  assert.equal(breakdown.validationDurationMs, 36_000);
  assert.equal(breakdown.blockedDurationMs, 10_000);
  assert.equal(breakdown.waitingDurationMs, 16_000);
  assert.equal(breakdown.slowReason, 'validation');
});

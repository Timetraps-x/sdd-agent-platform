import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { initProject } from '../config/init-project.js';
import { listRuntimeWorkflowGateDecisions } from '../storage/runtime-store.js';
import { writeBranchDocs } from '../test-support/fixtures.js';
import { writeVerifyContract } from './verify-contract.js';
import { runValidationWave } from './validation-wave.js';
import { renderReviewGateResult, runReviewGate } from './review-gate.js';
import { evaluateLifecycleRiskDecisionForModel, recordLifecycleRiskDecisionProjection } from '../risk.js';
import { recordLifecycleGraphBundle } from '../lifecycle-graph.js';
import { parseSddBranch } from '../sdd-docs/task-parser.js';

function taskMarkdown(taskId: string, command: string, wave: number): string {
  return `### ${taskId}: Review gate task

\`\`\`sdd-task
id: ${taskId}
status: pending
wave: ${wave}
depends_on: []
acceptance_refs:
  - AC-${taskId}
plan_refs:
  - "§4 Target Design Overview"
affected_files:
  - docs/${taskId.toLowerCase()}.md
validation:
  - ${command} => AC-${taskId}
risk: []
\`\`\`

#### Boundary

Stay in review gate fixtures.

#### Acceptance

- AC-${taskId}: Review gate evidence is mapped.
`;
}

test('review gate records a workflow gate decision with whole-wave scope', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-review-gate-'));
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', `# Tasks

${taskMarkdown('T1', 'node -e "process.stdout.write(\'one\')"', 1)}
${taskMarkdown('T2', 'node -e "process.stdout.write(\'two\')"', 1)}`);
    await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });

    await seedLifecycleRiskDecision(root, 'feature');
    const wave = await runValidationWave(root, { branch: 'feature', wave: 1, approved: true });
    const expectedEvidenceRefs = wave.taskResults.flatMap((taskResult) => [taskResult.validationArtifact].filter((ref): ref is string => Boolean(ref))).sort();
    const result = await runReviewGate(root, {
      branch: 'feature',
      taskId: 'T1',
      runId: wave.taskResults[0].runId,
      waveRunId: wave.waveRunId,
      taskIds: wave.plan.taskIds,
      runIds: wave.taskResults.map((taskResult) => taskResult.runId),
      evidenceRefs: expectedEvidenceRefs
    });
    const decisions = await listRuntimeWorkflowGateDecisions(root, { partition: 'feature', decisionKind: 'review_gate' });
    const workflowGateScope = (result.workflowGateDecision.payload as { workflowScope?: { waveRunId: string | null; taskIds: string[]; runIds: string[]; evidenceRefs: string[] } }).workflowScope;

    assert.equal(result.status, 'PASS');
    assert.equal(decisions.some((decision) => decision.decisionId === result.workflowGateDecision.decisionId), true);
    assert.equal(workflowGateScope?.waveRunId, wave.waveRunId);
    assert.deepEqual(workflowGateScope?.taskIds, ['T1', 'T2']);
    assert.deepEqual(workflowGateScope?.runIds, wave.taskResults.map((taskResult) => taskResult.runId).sort());
    assert.deepEqual(workflowGateScope?.evidenceRefs, expectedEvidenceRefs);
    assert.match(renderReviewGateResult(result), /workflow_gate=PASS:/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
async function seedLifecycleRiskDecision(root: string, branch: string): Promise<void> {
  const model = await parseSddBranch(root, branch);
  const decision = evaluateLifecycleRiskDecisionForModel(branch, model);
  await recordLifecycleRiskDecisionProjection(root, decision);
  await recordLifecycleGraphBundle(root, decision);
}

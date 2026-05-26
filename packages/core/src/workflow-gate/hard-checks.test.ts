import test from 'node:test';
import assert from 'node:assert/strict';

import { STAGE_TEAM_RUNTIME_CONTRACT_VERSION } from '../contracts.js';
import { evaluateWorkflowGateHardChecks } from './hard-checks.js';
import type { WorkflowGateEvidencePacket } from './types.js';

const generatedAt = '2026-01-01T00:00:00.000Z';

test('workflow gate hard checks block deterministic workflow violations', () => {
  const checks = evaluateWorkflowGateHardChecks(packetInput({
    durableGaps: [{
      gapId: 'gap-001',
      partition: 'feature',
      taskId: 'T1',
      runId: 'run-001',
      stage: 'test',
      gate: 'ship',
      source: 'runtime',
      category: 'validation',
      severity: 'blocking',
      status: 'open',
      message: 'Validation evidence is missing.',
      recommendation: null,
      evidenceRefs: ['artifacts/validation-T1.md'],
      proposalRefs: [],
      sourceRefs: [],
      createdAt: generatedAt,
      updatedAt: generatedAt,
      closedAt: null,
      payload: {}
    }],
    fanInEvidenceSets: [{
      contract: STAGE_TEAM_RUNTIME_CONTRACT_VERSION,
      fanInId: 'fanin-001',
      partition: 'feature',
      runId: 'run-001',
      taskId: 'T1',
      stage: 'test',
      roleResultIds: [],
      durableGapIds: [],
      proposalRefs: [],
      advisorAssessmentIds: [],
      evidenceRefs: ['artifacts/validation-T1.md'],
      canonicalEvidenceRefs: [],
      gateInputOnly: false,
      createdAt: generatedAt,
      payload: {}
    } as unknown as WorkflowGateEvidencePacket['fanInEvidenceSets'][number]],
    requiredArtifactRefs: ['artifacts/required-T1.md']
  }));

  assert.deepEqual(checks.filter((check) => check.severity === 'blocked').map((check) => check.code).sort(), [
    'authority_violation',
    'durable_gap_blocking',
    'missing_required_artifact'
  ]);
});

test('workflow gate hard checks warn when no latest eligible run exists', () => {
  const checks = evaluateWorkflowGateHardChecks(packetInput({ latestEligibleSelection: null }));

  assert.equal(checks.some((check) => check.code === 'latest_eligible_missing' && check.severity === 'warning'), true);
});

test('workflow gate hard checks block missing and drifted artifact payloads', () => {
  const checks = evaluateWorkflowGateHardChecks(packetInput({
    artifactPayloadHealth: [
      {
        payloadId: 'payload-missing',
        logicalRef: 'artifacts/validation-T1.md',
        physicalPayloadPath: 'artifacts/validation-T1-run-old.md',
        expectedDigest: 'expected',
        actualDigest: null,
        status: 'missing'
      },
      {
        payloadId: 'payload-drift',
        logicalRef: 'artifacts/review-T1.md',
        physicalPayloadPath: 'artifacts/review-T1-run-old.md',
        expectedDigest: 'expected',
        actualDigest: 'actual',
        status: 'digest_drift'
      }
    ]
  }));

  assert.deepEqual(checks.filter((check) => check.severity === 'blocked').map((check) => check.code).sort(), ['digest_drift', 'missing_payload']);
});

test('workflow gate hard checks block missing verify contract and runtime health failures', () => {
  const checks = evaluateWorkflowGateHardChecks(packetInput({
    runtimeHealth: { status: 'unavailable', issues: ['schema mismatch'] },
    documents: {
      ...packetInput().documents,
      verifyExists: false,
      verifyBasedOnTasksContractHash: null
    } as WorkflowGateEvidencePacket['documents']
  }));

  assert.equal(checks.some((check) => check.code === 'schema_health_unavailable' && check.severity === 'blocked'), true);
  assert.equal(checks.some((check) => check.code === 'missing_documents' && check.refs.includes('verify.md')), true);
});

function packetInput(overrides: Partial<Omit<WorkflowGateEvidencePacket, 'hardChecks'>> = {}): Omit<WorkflowGateEvidencePacket, 'hardChecks'> {
  return {
    packetId: 'packet-001',
    generatedAt,
    decisionKind: 'ship',
    partition: 'feature',
    taskId: 'T1',
    runId: 'run-001',
    documents: {
      specExists: true,
      planExists: true,
      tasksExists: true,
      verifyExists: true,
      planStale: false,
      tasksStale: false,
      verifyStale: false,
      specHash: 'spec-doc',
      planHash: 'plan-doc',
      tasksHash: 'tasks-doc',
      verifyHash: 'verify-doc',
      specContractHash: 'spec-contract',
      planContractHash: 'plan-contract',
      tasksContractHash: 'tasks-contract',
      verifyContractHash: 'verify-contract',
      planBasedOnSpecHash: 'spec-doc',
      tasksBasedOnPlanHash: 'plan-doc',
      verifyBasedOnTasksHash: 'tasks-doc',
      planBasedOnSpecContractHash: 'spec-contract',
      tasksBasedOnPlanContractHash: 'plan-contract',
      verifyBasedOnTasksContractHash: 'tasks-contract'
    } as WorkflowGateEvidencePacket['documents'],
    latestEligibleSelection: {
      partition: 'feature',
      taskId: 'T1',
      selected: {
        partition: 'feature',
        gitBranch: 'feature',
        taskId: 'T1',
        runId: 'run-001',
        runStatus: 'completed',
        validationStatus: 'pass',
        syncBackStatus: 'not_created',
        affectedFiles: [],
        updatedAt: generatedAt,
        compatibility: 'compatible',
        eligibleForDefaultApply: true,
        reasons: []
      },
      candidates: [],
      rejected: []
    },
    latestEligibleSelections: [],
    workflowScope: { waveRunId: null, taskIds: ['T1'], runIds: ['run-001'], evidenceRefs: [] },
    runtimeHealth: { status: 'ok', issues: [] },
    durableGaps: [],
    dependencyBlockers: [],
    affectedFileConflicts: [],
    syncBackDecision: null,
    syncBackDecisions: [],
    fanInEvidenceSets: [],
    advisorAssessments: [],
    canonicalEvidenceRefs: [],
    requiredArtifactRefs: [],
    artifactPayloadHealth: [],
    ...overrides
  };
}

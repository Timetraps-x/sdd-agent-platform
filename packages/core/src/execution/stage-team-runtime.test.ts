import test from 'node:test';
import assert from 'node:assert/strict';

import { STAGE_TEAM_RUNTIME_CONTRACT_VERSION } from '../contracts.js';
import { assertAdvisoryAssessment, assertValidFanInEvidenceSet, assertValidStageRoleResult, buildFanInEvidenceSet, describeStageTeamActivation, type FanInEvidenceSetRecord, type LlmAdvisorAssessmentRecord, type StageRoleResultRecord } from './stage-team-runtime.js';

test('stage role results reject lifecycle transition authority fields', () => {
  const result = roleResult({ payload: { final_pass: true } });

  assert.throws(() => assertValidStageRoleResult(result), /final_pass/);
  assert.throws(() => assertValidStageRoleResult({ ...roleResult(), truthAlignmentApproved: true }), /truthAlignmentApproved/);
  assert.doesNotThrow(() => assertValidStageRoleResult(roleResult()));
});

test('advisor assessments are advisory-only and cannot carry lifecycle transitions', () => {
  assert.throws(() => assertAdvisoryAssessment(advisor({ advisoryOnly: false } as unknown as Partial<LlmAdvisorAssessmentRecord>)), /advisoryOnly=true/);
  assert.throws(() => assertAdvisoryAssessment(advisor({ payload: { ship_ready: true } })), /ship_ready/);
  assert.doesNotThrow(() => assertAdvisoryAssessment(advisor()));
  assert.throws(() => assertAdvisoryAssessment(advisor({ validity: 'unknown' } as unknown as Partial<LlmAdvisorAssessmentRecord>)), /validity/);
  assert.throws(() => assertAdvisoryAssessment(advisor({ confidence: 'none' } as unknown as Partial<LlmAdvisorAssessmentRecord>)), /confidence/);
});

test('fan-in evidence set is gate input only and deduplicates referenced inputs', () => {
  const fanIn = buildFanInEvidenceSet({
    fanInId: 'fanin-001',
    partition: 'feature',
    runId: 'run-001',
    taskId: 'T1',
    stage: 'test',
    roleResultIds: ['role-result-2', 'role-result-1', 'role-result-1'],
    durableGapIds: ['gap-1'],
    proposalRefs: ['proposal.md'],
    advisorAssessmentIds: ['advisor-1'],
    evidenceRefs: ['artifacts/validation-T1.md'],
    canonicalEvidenceRefs: ['payload-1'],
    createdAt: '2026-01-01T00:00:00.000Z',
    payload: { note: 'input only' }
  });

  assert.equal(fanIn.gateInputOnly, true);
  assert.deepEqual(fanIn.roleResultIds, ['role-result-1', 'role-result-2']);
  assert.throws(() => buildFanInEvidenceSet({ ...fanIn, payload: { stagePassed: true } }), /stagePassed/);
  assert.throws(() => assertValidFanInEvidenceSet({ ...fanIn, gateInputOnly: false } as unknown as FanInEvidenceSetRecord), /gateInputOnly=true/);
});

test('lifecycle profiles explain team activation without requiring direct team mode', () => {
  const direct = describeStageTeamActivation('direct');
  const recover = describeStageTeamActivation('recover');

  assert.equal(direct.requiredTeam, false);
  assert.equal(direct.roles.length, 0);
  assert.equal(recover.requiredTeam, true);
  assert.equal(recover.roles.some((role) => role.roleId === 'role.sync-risk-reviewer' && role.required), true);
});

function roleResult(overrides: Partial<StageRoleResultRecord> & Record<string, unknown> = {}): StageRoleResultRecord & Record<string, unknown> {
  return {
    contract: STAGE_TEAM_RUNTIME_CONTRACT_VERSION,
    resultId: 'role-result-001',
    sessionId: 'session-001',
    assignmentId: 'assignment-001',
    partition: 'feature',
    runId: 'run-001',
    taskId: 'T1',
    roleId: 'role.evidence-runner',
    agentId: 'validator',
    outputKind: 'evidence',
    authorityCeiling: 'gate_input',
    status: 'accepted',
    summary: 'Collected validation evidence.',
    evidenceRefs: ['artifacts/validation-T1.md'],
    durableGapIds: [],
    proposalRefs: [],
    advisorAssessmentIds: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    payload: {},
    ...overrides
  };
}

function advisor(overrides: Partial<LlmAdvisorAssessmentRecord> & Record<string, unknown> = {}): LlmAdvisorAssessmentRecord & Record<string, unknown> {
  return {
    contract: STAGE_TEAM_RUNTIME_CONTRACT_VERSION,
    assessmentId: 'advisor-001',
    sessionId: 'session-001',
    partition: 'feature',
    runId: 'run-001',
    taskId: 'T1',
    kind: 'evidence_sufficiency',
    concern: 'medium',
    validity: 'valid',
    confidence: 'high',
    advisoryOnly: true,
    summary: 'Evidence is sufficient for gate input, pending deterministic checks.',
    evidenceRefs: ['artifacts/validation-T1.md'],
    durableGapIds: [],
    proposalRefs: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    payload: {},
    ...overrides
  };
}

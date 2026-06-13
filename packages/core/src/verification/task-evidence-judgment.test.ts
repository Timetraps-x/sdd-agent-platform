import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import { ingestArtifactResult } from '../artifacts/ingestion.js';
import { renderSddResultArtifactTemplate } from '../artifacts/templates.js';
import { initProject } from '../config/init-project.js';
import { getProjectStatus } from '../status/project-status.js';
import { createDelegationRecord } from '../delegation/validation.js';
import { doctor } from '../doctor/doctor.js';
import { readArtifact, writeArtifact } from '../run-state/artifacts.js';
import { appendEvent, readRunEvents } from '../run-state/events.js';
import { listInvocationLedgerEntries } from '../run-state/invocation-ledger.js';
import { inspectRun } from '../run-state/inspect-run.js';
import { createRun, readRunState, writeRunState } from '../run-state/run-state.js';
import { validResultArtifact, validTaskMarkdown, validTrustEvidence, writeBranchDocs } from '../test-support/fixtures.js';
import { bindTestRunState } from '../test-support/run-state.js';
import { getRuntimeStorePath } from '../runtime-paths.js';
import { runTaskEvidenceJudgment } from './task-evidence-judgment.js';
import { writeVerifyContract } from './verify-contract.js';

const execFileAsync = promisify(execFile);

function stringifyEvents(events: Awaited<ReturnType<typeof readRunEvents>>): string {
  return events.map((event) => `${event.event}\n${event.summary ?? ''}`).join('\n');
}

test('runTaskEvidenceJudgment blocks when acceptance evidence is missing', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-gap-'));
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    const state = await createRun(root, { runId: 'run-1' });
    await bindTestRunState(root, state.runId, 'feature', 'T1');
    await writeArtifact(root, state.runId, 'review-T1.md', validResultArtifact('reviewer', 'T1', 'PASS', 'artifacts/review-T1.md'));
    await writeArtifact(root, state.runId, 'validation-T1.md', validResultArtifact('validator', 'T1', 'PASS', 'artifacts/validation-T1.md'));

    const result = await runTaskEvidenceJudgment(root, {
      runId: state.runId,
      branch: 'feature',
      taskId: 'T1',
      reviewArtifact: 'artifacts/review-T1.md',
      validationArtifact: 'artifacts/validation-T1.md'
    });
    const restored = await readRunState(root, state.runId);
    const coverage = await readArtifact(root, state.runId, 'acceptance-coverage-T1.md');

    assert.equal(result.status, 'BLOCKED');
    assert.equal(restored.status, 'blocked');
    assert.equal(result.gaps.some((gap) => gap.field === 'acceptance_coverage'), true);
    assert.match(coverage, /No policy-backed acceptance evidence/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('runTaskEvidenceJudgment blocks when validator artifact only includes generated acceptance mapping', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-template-pass-'));
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    const state = await createRun(root, { runId: 'run-1' });
    await bindTestRunState(root, state.runId, 'feature', 'T1');
    const validationTemplate = await renderSddResultArtifactTemplate(root, {
      branch: 'feature',
      taskId: 'T1',
      agent: 'validator',
      artifactPath: 'artifacts/validation-T1.md'
    });
    await writeArtifact(root, state.runId, 'review-T1.md', validResultArtifact('reviewer', 'T1', 'PASS', 'artifacts/review-T1.md'));
    await writeArtifact(root, state.runId, 'validation-T1.md', validationTemplate);

    const result = await runTaskEvidenceJudgment(root, {
      runId: state.runId,
      branch: 'feature',
      taskId: 'T1',
      reviewArtifact: 'artifacts/review-T1.md',
      validationArtifact: 'artifacts/validation-T1.md'
    });

    assert.equal(result.status, 'BLOCKED');
    assert.deepEqual(result.acceptanceCoverage.map((item) => item.status), ['REFERENCED_ONLY']);
    assert.equal(result.gaps.some((gap) => gap.field === 'acceptance_coverage'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('runTaskEvidenceJudgment blocks source evidence without invocation ledger corroboration', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-ledger-gap-'));
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    const state = await createRun(root, { runId: 'run-1' });
    await bindTestRunState(root, state.runId, 'feature', 'T1');
    const weakEvidence = `\n\`\`\`sdd-evidence\ncontract: sdd-evidence-v1\nversion: 1.0.0\ntask: T1\nacceptance: AC-1\nstatus: PASS\nclaim: Validation proves AC-1.\nsource_artifact: artifacts/validation-T1.md\nevidence_refs:\n  - command:npm run missing\n  - material:external-corpus\nprovenance_refs:\n  - artifact:artifacts/validation-T1.md\n  - material:external-corpus\npolicy_refs:\n  - acceptance-policy-v1:require-source-evidence\n\`\`\`\n`;
    await writeArtifact(root, state.runId, 'review-T1.md', validResultArtifact('reviewer', 'T1', 'PASS', 'artifacts/review-T1.md'));
    await writeArtifact(root, state.runId, 'validation-T1.md', `${validResultArtifact('validator', 'T1', 'PASS', 'artifacts/validation-T1.md')}${weakEvidence}`);

    const result = await runTaskEvidenceJudgment(root, {
      runId: state.runId,
      branch: 'feature',
      taskId: 'T1',
      reviewArtifact: 'artifacts/review-T1.md',
      validationArtifact: 'artifacts/validation-T1.md'
    });

    assert.equal(result.status, 'BLOCKED');
    assert.deepEqual(result.acceptanceCoverage.map((item) => item.status), ['BLOCKED']);
    assert.equal(result.acceptanceCoverage[0].issueCodes?.includes('MISSING_COMMAND_OUTPUT'), true);
    assert.equal(result.acceptanceCoverage[0].issueCodes?.includes('MISSING_MATERIAL_REFERENCE'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('runTaskEvidenceJudgment selects strongest policy-backed PASS evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-strongest-evidence-'));
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    const state = await createRun(root, { runId: 'run-1' });
    await bindTestRunState(root, state.runId, 'feature', 'T1');
    const weakEvidence = `\n\`\`\`sdd-evidence\ncontract: sdd-evidence-v1\nversion: 1.0.0\ntask: T1\nacceptance: AC-1\nstatus: PASS\nclaim: Weak PASS references a command that was not executed or declared.\nsource_artifact: artifacts/validation-T1.md\nevidence_refs:\n  - command:npm run missing\nprovenance_refs:\n  - artifact:artifacts/validation-T1.md\npolicy_refs:\n  - acceptance-policy-v1:require-source-evidence\n\`\`\`\n`;
    await writeArtifact(root, state.runId, 'review-T1.md', validResultArtifact('reviewer', 'T1', 'PASS', 'artifacts/review-T1.md'));
    await writeArtifact(root, state.runId, 'validation-T1.md', `${validResultArtifact('validator', 'T1', 'PASS', 'artifacts/validation-T1.md')}${weakEvidence}${validTrustEvidence('T1', 'AC-1', 'artifacts/validation-T1.md')}`);

    const result = await runTaskEvidenceJudgment(root, {
      runId: state.runId,
      branch: 'feature',
      taskId: 'T1',
      reviewArtifact: 'artifacts/review-T1.md',
      validationArtifact: 'artifacts/validation-T1.md'
    });

    assert.equal(result.status, 'PASS');
    assert.deepEqual(result.acceptanceCoverage.map((item) => item.status), ['PASS']);
    assert.match(result.acceptanceCoverage[0].evidence, /Policy-proven/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('runTaskEvidenceJudgment fails closed for cross-partition admitted evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-partition-scope-'));
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    const state = await createRun(root, { runId: 'run-1' });
    await bindTestRunState(root, state.runId, 'feature', 'T1');
    const boundState = await readRunState(root, state.runId);
    const delegation = createDelegationRecord({
      delegationId: 'D-T1-validator-001',
      task: 'T1',
      agent: 'validator',
      expectedArtifact: 'artifacts/validation-T1.md'
    });
    await writeRunState(root, { ...boundState, delegations: { ...boundState.delegations, [delegation.delegationId]: delegation } });
    await appendEvent(root, state.runId, { event: 'delegation_started', runId: state.runId, data: { delegationId: delegation.delegationId } });
    await writeArtifact(root, state.runId, 'review-T1.md', validResultArtifact('reviewer', 'T1', 'PASS', 'artifacts/review-T1.md'));
    await writeArtifact(root, state.runId, 'validation-T1.md', `${validResultArtifact('validator', 'T1', 'PASS', 'artifacts/validation-T1.md')}${validTrustEvidence('T1', 'AC-1', 'artifacts/validation-T1.md')}`);
    await ingestArtifactResult(root, state.runId, { delegationId: delegation.delegationId, artifactPath: 'artifacts/validation-T1.md' });
    const db = new DatabaseSync(getRuntimeStorePath(root));
    try {
      db.prepare('UPDATE evidence_claims SET partition = ? WHERE run_id = ?').run('other', state.runId);
    } finally {
      db.close();
    }

    const result = await runTaskEvidenceJudgment(root, {
      runId: state.runId,
      branch: 'feature',
      taskId: 'T1',
      reviewArtifact: 'artifacts/review-T1.md',
      validationArtifact: 'artifacts/validation-T1.md'
    });
    const report = await doctor(root, { latestOnly: true, branch: 'feature' });

    assert.equal(result.status, 'BLOCKED');
    assert.equal(result.gaps.some((gap) => gap.field === 'runtime_scope'), true);
    assert.deepEqual(result.acceptanceCoverage.map((item) => item.status), ['BLOCKED']);
    assert.equal(report.checks.some((check) => check.check === 'runtime_partition_scope' && check.level === 'FAIL'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test.skip('runTaskEvidenceJudgment maps validation evidence to acceptance coverage without legacy sync-back artifacts', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-pass-'));
  try {
    await initProject(root);
    await execFileAsync('git', ['init'], { cwd: root });
    await execFileAsync('git', ['checkout', '-b', 'feature'], { cwd: root });
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });
    const state = await createRun(root, { runId: 'run-1' });
    await bindTestRunState(root, state.runId, 'feature', 'T1');
    await writeArtifact(root, state.runId, 'review-T1.md', validResultArtifact('reviewer', 'T1', 'PASS', 'artifacts/review-T1.md'));
    await writeArtifact(root, state.runId, 'validation-T1.md', `${validResultArtifact('validator', 'T1', 'PASS', 'artifacts/validation-T1.md')}${validTrustEvidence('T1', 'AC-1', 'artifacts/validation-T1.md')}`);
    const tasksBeforeTaskEvidenceJudgment = await readFile(path.join(root, 'specs', 'feature', 'tasks.md'), 'utf8');

    const result = await runTaskEvidenceJudgment(root, {
      runId: state.runId,
      branch: 'feature',
      taskId: 'T1',
      reviewArtifact: 'artifacts/review-T1.md',
      validationArtifact: 'artifacts/validation-T1.md'
    });
    const restored = await readRunState(root, state.runId);
    const coverage = await readArtifact(root, state.runId, 'acceptance-coverage-T1.md');
    const events = stringifyEvents(await readRunEvents(root, state.runId));
    const tasksAfterTaskEvidenceJudgment = await readFile(path.join(root, 'specs', 'feature', 'tasks.md'), 'utf8');
    const inspection = await inspectRun(root, state.runId);
    const status = await getProjectStatus(root, { branch: 'feature' });

    assert.equal(result.status, 'PASS');
    assert.equal(result.standardStatus, 'PASS');
    assert.equal(restored.phase, 'verify');
    assert.equal(restored.validation.status, 'pass');
    assert.deepEqual(result.acceptanceCoverage.map((item) => item.status), ['PASS']);
    assert.deepEqual(result.acceptanceCoverage.map((item) => item.acceptance), ['AC-1']);
    assert.match(coverage, /Acceptance Mapping/);
    assert.match(coverage, /AC-1/);
    assert.match(events, /Execute evidence judgment PASS/);
    assert.equal(tasksAfterTaskEvidenceJudgment, tasksBeforeTaskEvidenceJudgment);
    await assert.rejects(readArtifact(root, state.runId, 'sync-back-proposal.md'));

    assert.equal(inspection.summary.runId, state.runId);
    assert.equal(inspection.validation.status, 'pass');
    assert.equal(inspection.eventCount > 0, true);
    assert.equal(inspection.recentEvents.length > 0, true);
    assert.equal(inspection.taskRunEvidence.version, 'phase-5.3-task-run-evidence-v1');
    assert.equal(inspection.taskRunEvidence.runId, state.runId);
    assert.equal(inspection.taskRunEvidence.validation.status, 'pass');
    assert.equal(status.latestRun?.runId, state.runId);
    assert.equal(status.tasks.pending, 1);
    assert.equal(status.recommendedNextCommand, 'sdd execute close --branch feature --compact-json');

    const ledgerBeforeRerun = await listInvocationLedgerEntries(root, state.runId);
    await runTaskEvidenceJudgment(root, {
      runId: state.runId,
      branch: 'feature',
      taskId: 'T1',
      reviewArtifact: 'artifacts/review-T1.md',
      validationArtifact: 'artifacts/validation-T1.md'
    });
    const ledgerAfterRerun = await listInvocationLedgerEntries(root, state.runId);
    assert.equal(ledgerAfterRerun.filter((entry) => entry.kind === 'artifact_hash').length, ledgerBeforeRerun.filter((entry) => entry.kind === 'artifact_hash').length);
    assert.equal(ledgerAfterRerun.filter((entry) => entry.kind === 'command' && entry.status === 'declared').length, ledgerBeforeRerun.filter((entry) => entry.kind === 'command' && entry.status === 'declared').length);
    assert.equal(await readFile(path.join(root, 'specs', 'feature', 'tasks.md'), 'utf8'), tasksBeforeTaskEvidenceJudgment);
    await assert.rejects(readArtifact(root, state.runId, 'sync-back-proposal.md'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

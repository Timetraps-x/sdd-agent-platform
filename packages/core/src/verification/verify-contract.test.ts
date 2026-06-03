import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { validTaskMarkdown, writeBranchDocs } from '../test-support/fixtures.js';
import { inspectVerifyContract, writeVerifyContract } from './verify-contract.js';


test('inspectVerifyContract blocks when verify document is missing', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-contract-missing-'));
  try {
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));

    const inspection = await inspectVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });

    assert.equal(inspection.status, 'BLOCKED');
    assert.equal(inspection.exists, false);
    assert.equal(inspection.taskCount, 1);
    assert.equal(inspection.issues.some((issue) => issue.field === 'verify.md' && issue.level === 'FAIL'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('writeVerifyContract creates task-derived verify contract', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-contract-write-'));
  try {
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));

    const written = await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });
    const inspection = await inspectVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });
    assert.equal(written.status, 'created');
    assert.match(written.content, /contract: sdd-verify-doc-v1/);
    assert.doesNotMatch(written.content, /based_on_tasks_/);
    assert.doesNotMatch(written.content, /created_at:/);
    assert.match(written.content, /verification_batches:/);
    assert.match(written.content, /id: "task-T1"/);
    assert.match(written.content, /failure_policy:\n      repair_flow: deferred/);
    assert.match(written.content, /\| T1 \|/);
    assert.match(written.content, /author_role: verification-designer/);
    assert.match(written.content, /independent_from_roles:\n  - task-planner\n  - implementer/);
    assert.equal(inspection.status, 'PASS');
    assert.equal(inspection.exists, true);
    assert.equal(inspection.issues.length, 0);
    assert.equal(inspection.authorRole, 'verification-designer');
    assert.deepEqual(inspection.independentFromRoles, ['task-planner', 'implementer']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('writeVerifyContract groups tasks by validation_batch', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-contract-batch-'));
  try {
    await writeBranchDocs(root, 'feature', `# Tasks

### T1: UI copy

\`\`\`sdd-task
id: T1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-T1-copy
affected_files:
  - app/src/main/webapp/index.jsp
change_surface: frontend_only
implementation_wave: ui-wave-1
validation_batch: ui-render-wave-1
validation_timing: batch_end
requires_verify_before_next: false
validation:
  - browser/manual check copy => AC-T1-copy
required_artifacts:
  - artifacts/ui-render-wave-1.md
risk: []
\`\`\`

#### Boundary

Only UI copy.

#### Acceptance

- Copy renders.

### T2: UI image

\`\`\`sdd-task
id: T2
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-T2-image
affected_files:
  - app/src/main/webapp/assets/banner.svg
change_surface: frontend_only
implementation_wave: ui-wave-1
validation_batch: ui-render-wave-1
validation_timing: batch_end
requires_verify_before_next: false
validation:
  - browser/manual check image => AC-T2-image
required_artifacts:
  - artifacts/ui-render-wave-1.md
risk: []
\`\`\`

#### Boundary

Only UI image.

#### Acceptance

- Image renders.
`);

    const written = await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });

    assert.match(written.content, /id: \"ui-render-wave-1\"/);
    assert.match(written.content, /timing: batch_end/);
    assert.match(written.content, /change_surface: frontend_only/);
    assert.match(written.content, /forbidden_validation:\n      - \"maven_compile\"\n      - \"gradle_build\"/);
    assert.match(written.content, /T1:\n        - \"AC-T1-copy\"/);
    assert.match(written.content, /T2:\n        - \"AC-T2-image\"/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('inspectVerifyContract warns when verify matrix no longer mentions current tasks', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-contract-task-drift-'));
  try {
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });
    await writeFile(path.join(root, 'specs', 'feature', 'tasks.md'), validTaskMarkdown('T2', []), 'utf8');

    const inspection = await inspectVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });

    assert.equal(inspection.status, 'WARN');
    assert.equal(inspection.issues.some((issue) => issue.field === 'based_on_tasks_contract_hash'), false);
    assert.equal(inspection.issues.some((issue) => issue.field === 'tasks' && /T2/.test(issue.message)), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('inspectVerifyContract ignores legacy based_on metadata', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-contract-legacy-ignored-'));
  try {
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    const written = await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });
    const legacy = written.content.replace('author_role: verification-designer', 'based_on_tasks_contract_hash: legacy\nbased_on_tasks_hash: legacy\nauthor_role: verification-designer');
    await writeFile(path.join(root, 'specs', 'feature', 'verify.md'), legacy, 'utf8');

    const inspection = await inspectVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });

    assert.equal(inspection.status, 'PASS');
    assert.equal(inspection.issues.some((issue) => issue.field === 'based_on_tasks_contract_hash'), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('writeVerifyContract preserves current verify documents without based_on metadata', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verify-contract-preserve-current-'));
  try {
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    const written = await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });
    const verifyPath = path.join(root, 'specs', 'feature', 'verify.md');
    const initial = await readFile(verifyPath, 'utf8');

    const preserved = await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });
    const inspection = await inspectVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });

    assert.equal(written.status, 'created');
    assert.equal(preserved.status, 'unchanged');
    assert.equal(preserved.content, initial);
    assert.doesNotMatch(preserved.content, /based_on_tasks_/);
    assert.equal(inspection.status, 'PASS');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { getProjectStatus } from './project-status.js';
import { initProject } from './init-project.js';
import { parseSddBranch } from '../sdd-docs/task-parser.js';
import { readAgentRuntimeProjectConfig as readProjectConfig } from '../router/agent-runtime-config.js';


test('initProject creates readable project config', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-runtime-'));
  try {
    const init = await initProject(root);
    assert.equal(init.created, true);
    const config = await readProjectConfig(root);
    assert.equal(config.contract, 'phase-1.2-project-contract');
    assert.equal(config.sdd.docs_language, 'zh-CN');
    assert.equal(config.lifecycle.decision_required, true);
    assert.equal(config.runtime.runtime_store, '.sdd/runtime.sqlite');
    assert.equal(config.runtime.stage_evidence, '.sdd/runs/<branch>/<stage>/*.md');
    assert.equal(config.runtime.truth_alignment_mode, 'required');
    const renderedConfig = await readFile(init.configPath, 'utf8');
    assert.match(renderedConfig, /Project-level SDD document prose language/);
    assert.match(renderedConfig, /runtime_store: \.sdd\/runtime\.sqlite/);
    assert.match(renderedConfig, /stage_evidence: \.sdd\/runs\/<branch>\/<stage>\/\*\.md/);
    assert.match(renderedConfig, /truth_alignment_mode: required/);
    await assert.rejects(access(path.join(root, '.sdd', 'runs')));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test.skip('initProject creates starter semantic documents by default', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-init-docs-'));
  try {
    const init = await initProject(root);
    const spec = await readFile(path.join(root, 'specs', 'master', 'spec.md'), 'utf8');
    const plan = await readFile(path.join(root, 'specs', 'master', 'plan.md'), 'utf8');
    const tasks = await readFile(path.join(root, 'specs', 'master', 'tasks.md'), 'utf8');
    const verify = await readFile(path.join(root, 'specs', 'master', 'verify.md'), 'utf8');
    const branch = await parseSddBranch(root, 'master');
    const status = await getProjectStatus(root, { branch: 'master' });

    assert.equal(init.documents.branch, 'master');
    assert.equal(init.documents.documents.every((document) => document.status === 'created'), true);
    assert.match(spec, /sdd-init-onboarding-spec-v3/);
    assert.match(spec, /## 1\. Problem Reframing \/ Intent Discovery/);
    assert.match(spec, /## 2\. Change Delta/);
    assert.match(spec, /## 8\. Open Questions \/ Ambiguity Ledger/);
    assert.match(spec, /## 9\. Close Quality Evidence/);
    assert.doesNotMatch(spec, /Lifecycle Decision Reference/);
    assert.doesNotMatch(spec, /lifecycle_profile/);
    assert.match(spec, /安全可见的 SDD 入口/);
    assert.match(plan, /sdd-init-onboarding-plan-v3/);
    assert.match(plan, /contract: sdd-plan-doc-v3/);
    assert.match(plan, /## 2\. Planning Problem \/ Strategy Framing/);
    assert.match(plan, /## 5\. Change Topology \/ Responsibility Boundaries/);
    assert.match(plan, /## 13\. Task-stage Constraints/);
    assert.match(plan, /implementation strategy contract/);
    assert.match(tasks, /sdd-init-onboarding-tasks-v2/);
    assert.match(tasks, /contract: sdd-tasks-doc-v2/);
    assert.match(tasks, /## 1\. Split Basis/);
    assert.match(tasks, /## 3\. Implementation Tasks/);
    assert.match(tasks, /## 4\. Validation Tasks/);
    assert.match(tasks, /taskClass: implementation/);
    assert.match(tasks, /taskClass: validation/);
    assert.match(tasks, /validationHandoff:/);
    assert.match(tasks, /validatesImplementationTasks:/);
    assert.match(tasks, /Allowed scope 仅限/);
    assert.match(verify, /sdd-init-onboarding-verify-v1/);
    assert.match(verify, /contract: sdd-verify-doc-v1/);
    assert.match(verify, /ONBOARDING-1/);
    assert.match(verify, /不是 runtime evidence/);
    assert.equal(branch.tasks.some((task) => task.id === 'ONBOARDING-1'), true);
    assert.equal(status.documents.specExists, true);
    assert.equal(status.documents.planExists, true);
    assert.equal(status.documents.tasksExists, true);
    assert.equal(status.documents.verifyExists, true);
    assert.equal(status.gaps.some((gap) => gap.type === 'Document Gap'), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test.skip('initProject falls back to English starter document prose for non-Chinese docs_language', async () => {
  for (const docsLanguage of ['en-US', 'fr-FR']) {
    const root = await mkdtemp(path.join(tmpdir(), 'sdd-init-language-fallback-'));
    try {
      await initProject(root, { scaffoldDocuments: false });
      const configPath = path.join(root, '.sdd', 'project.yml');
      const config = await readFile(configPath, 'utf8');
      await writeFile(configPath, config.replace('docs_language: zh-CN', `docs_language: ${docsLanguage}`), 'utf8');

      await initProject(root);
      const spec = await readFile(path.join(root, 'specs', 'master', 'spec.md'), 'utf8');
      const plan = await readFile(path.join(root, 'specs', 'master', 'plan.md'), 'utf8');
      const tasks = await readFile(path.join(root, 'specs', 'master', 'tasks.md'), 'utf8');
      const verify = await readFile(path.join(root, 'specs', 'master', 'verify.md'), 'utf8');

      assert.match(spec, /# Spec: Project Onboarding/);
      assert.match(spec, /safe visible SDD entrypoint/);
      assert.match(plan, /AI-ready technical design/);
      assert.match(tasks, /Allowed scope is limited/);
      assert.match(verify, /task-derived verification guidance/);
      assert.doesNotMatch(`${spec}\n${plan}\n${tasks}\n${verify}`, /项目入门|安全可见的 SDD 入口|业务背景与技术背景|Allowed scope 仅限|不是 runtime evidence/);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }
});

test('initProject preserves existing semantic documents by default', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-init-preserve-'));
  try {
    await mkdir(path.join(root, 'specs', 'master'), { recursive: true });
    await writeFile(path.join(root, 'specs', 'master', 'spec.md'), 'user spec', 'utf8');
    await writeFile(path.join(root, 'specs', 'master', 'plan.md'), 'user plan', 'utf8');
    await writeFile(path.join(root, 'specs', 'master', 'tasks.md'), 'user tasks', 'utf8');
    await writeFile(path.join(root, 'specs', 'master', 'verify.md'), 'user verify', 'utf8');
    const init = await initProject(root);

    assert.equal(await readFile(path.join(root, 'specs', 'master', 'spec.md'), 'utf8'), 'user spec');
    assert.equal(await readFile(path.join(root, 'specs', 'master', 'plan.md'), 'utf8'), 'user plan');
    assert.equal(await readFile(path.join(root, 'specs', 'master', 'tasks.md'), 'utf8'), 'user tasks');
    assert.equal(await readFile(path.join(root, 'specs', 'master', 'verify.md'), 'utf8'), 'user verify');
    assert.equal(init.documents.documents.every((document) => document.status === 'unchanged'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test.skip('initProject force overwrites semantic documents', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-init-force-'));
  try {
    await mkdir(path.join(root, 'specs', 'master'), { recursive: true });
    await writeFile(path.join(root, 'specs', 'master', 'spec.md'), 'user spec', 'utf8');
    await writeFile(path.join(root, 'specs', 'master', 'plan.md'), 'user plan', 'utf8');
    await writeFile(path.join(root, 'specs', 'master', 'tasks.md'), 'user tasks', 'utf8');
    await writeFile(path.join(root, 'specs', 'master', 'verify.md'), 'user verify', 'utf8');
    const init = await initProject(root, { force: true });
    const spec = await readFile(path.join(root, 'specs', 'master', 'spec.md'), 'utf8');
    const plan = await readFile(path.join(root, 'specs', 'master', 'plan.md'), 'utf8');
    const tasks = await readFile(path.join(root, 'specs', 'master', 'tasks.md'), 'utf8');
    const verify = await readFile(path.join(root, 'specs', 'master', 'verify.md'), 'utf8');

    assert.match(spec, /sdd-init-onboarding-spec-v3/);
    assert.match(plan, /sdd-init-onboarding-plan-v3/);
    assert.match(tasks, /sdd-init-onboarding-tasks-v2/);
    assert.match(verify, /sdd-init-onboarding-verify-v1/);
    assert.equal(init.documents.documents.every((document) => document.status === 'overwritten'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test.skip('initProject scaffolds custom branch documents', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-init-branch-'));
  try {
    const init = await initProject(root, { branch: 'feature-x' });
    const status = await getProjectStatus(root, { branch: 'feature-x' });

    assert.equal(init.documents.branch, 'feature-x');
    assert.match(await readFile(path.join(root, 'specs', 'feature-x', 'tasks.md'), 'utf8'), /id: ONBOARDING-1/);
    assert.match(await readFile(path.join(root, 'specs', 'feature-x', 'verify.md'), 'utf8'), /sdd-init-onboarding-verify-v1/);
    assert.equal(status.documents.specExists, true);
    assert.equal(status.documents.planExists, true);
    assert.equal(status.documents.tasksExists, true);
    assert.equal(status.documents.verifyExists, true);
    assert.equal(status.gaps.some((gap) => gap.type === 'Document Gap'), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('initProject can skip semantic document scaffold', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-init-skip-docs-'));
  try {
    const init = await initProject(root, { scaffoldDocuments: false });

    await assert.rejects(readFile(path.join(root, 'specs', 'master', 'spec.md'), 'utf8'), /ENOENT/);
    await assert.rejects(readFile(path.join(root, 'specs', 'master', 'verify.md'), 'utf8'), /ENOENT/);
    assert.equal(init.documents.documents.every((document) => document.status === 'skipped'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test.skip('initProject projects managed Claude Code entries by default', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-ai-init-'));
  try {
    const init = await initProject(root);
    const skill = await readFile(path.join(root, '.claude', 'skills', 'sdd', 'SKILL.md'), 'utf8');
    const doctorCommand = await readFile(path.join(root, '.claude', 'commands', 'sdd', 'doctor.md'), 'utf8');
    const updateCommand = await readFile(path.join(root, '.claude', 'commands', 'sdd', 'update.md'), 'utf8');

    const specCommand = await readFile(path.join(root, '.claude', 'commands', 'sdd', 'spec.md'), 'utf8');
    const planCommand = await readFile(path.join(root, '.claude', 'commands', 'sdd', 'plan.md'), 'utf8');
    const tasksCommand = await readFile(path.join(root, '.claude', 'commands', 'sdd', 'tasks.md'), 'utf8');
    const executeCommand = await readFile(path.join(root, '.claude', 'commands', 'sdd', 'execute.md'), 'utf8');
    const shipCommand = await readFile(path.join(root, '.claude', 'commands', 'sdd', 'ship.md'), 'utf8');

    assert.equal(init.aiTools.length, 1);
    assert.equal(init.aiTools[0].entries.some((entry) => entry.status === 'created'), true);
    assert.match(skill, /sdd_contract: sdd-ai-entry-v1/);
    assert.match(skill, /sdd_hash: sha256:/);
    assert.match(skill, /manual `\/sdd` root intent router/);
    assert.match(skill, /do not paste or restate full status/);
    assert.match(skill, /natural-language intent/);
    assert.match(skill, /CLI\/core output/);
    assert.match(skill, /projected command bundle/);
    assert.match(skill, /ambiguous after status/);
    assert.match(skill, /sdd tasks inspect <task_id>/);
    assert.doesNotMatch(skill, /sync-back|sync_back/);
    assert.match(skill, /sdd ship close --branch <branch> --json/);
    assert.match(skill, /sdd ship close --branch <branch> --json/);
    assert.doesNotMatch(skill, /follow apply_policy/);
    assert.match(skill, /workflow_status=not_started/);
    assert.match(skill, /workflow branch entry/);
    assert.match(doctorCommand, /sdd instructions doctor --json/);
    assert.match(doctorCommand, /explicit diagnostic scope/);
    await assert.rejects(access(path.join(root, '.claude', 'commands', 'sdd.md')), /ENOENT/);
    await assert.rejects(access(path.join(root, '.claude', 'commands', 'sdd', 'init.md')), /ENOENT/);
    await assert.rejects(access(path.join(root, '.claude', 'commands', 'sdd', 'verify.md')), /ENOENT/);
    await assert.rejects(access(path.join(root, '.claude', 'commands', 'sdd', 'verifies.md')), /ENOENT/);
    await assert.rejects(access(path.join(root, '.claude', 'commands', 'sdd', 'instructions.md')), /ENOENT/);
    await assert.rejects(access(path.join(root, '.claude', 'commands', 'sdd', 'sync-back.md')), /ENOENT/);
    assert.equal(init.aiTools[0].entries.some((entry) => entry.id === 'sdd-root'), false);
    assert.equal(init.aiTools[0].entries.some((entry) => entry.id === 'sdd-init'), false);
    assert.equal(init.aiTools[0].entries.some((entry) => entry.id === 'sdd-verify'), false);
    assert.equal(init.aiTools[0].entries.some((entry) => entry.id === 'sdd-verifies'), false);
    assert.equal(init.aiTools[0].entries.some((entry) => entry.id === 'sdd-update'), true);
    assert.equal(init.aiTools[0].entries.some((entry) => entry.id === 'sdd-instructions'), false);
    assert.equal(init.aiTools[0].entries.some((entry) => entry.id === 'sdd-sync-back'), false);
    assert.match(specCommand, /sdd instructions spec --json/);
    assert.match(planCommand, /sdd instructions plan --json/);
    assert.match(tasksCommand, /sdd instructions tasks --json/);
    assert.match(tasksCommand, /sdd tasks format/);
    assert.match(tasksCommand, /tasksStageWorkOrderHandoff/);
    assert.match(tasksCommand, /implementation tasks/);
    assert.match(tasksCommand, /validation tasks/);
    assert.match(specCommand, /specStageWorkOrderHandoff/);
    assert.match(specCommand, /runtime primary spec artifact/);
    assert.match(planCommand, /planStageWorkOrderHandoff/);
    assert.match(planCommand, /AI-ready Technical Design/);
    assert.match(planCommand, /accepted spec and accepted plan refs\/hashes/);
    assert.match(planCommand, /plan-scout/);
    assert.match(planCommand, /plan-review-agent/);
    assert.match(planCommand, /Side logs are never runtime primary truth/);
    assert.match(planCommand, /blocking design decisions/);
    assert.match(planCommand, /must not become task decomposition/);
    assert.match(tasksCommand, /AI-ready Implementation Tickets/);
    assert.match(tasksCommand, /task-slicer/);
    assert.match(tasksCommand, /task-review-agent/);
    assert.match(tasksCommand, /TOO_THIN_FOR_EXECUTE/);
    assert.match(tasksCommand, /missing failure routes/);
    assert.match(tasksCommand, /sdd tasks close --branch <branch> --json/);
    assert.match(executeCommand, /public \/sdd:execute stage/);
    assert.match(executeCommand, /sdd instructions execute --json/);
    assert.match(executeCommand, /sdd execute close --branch <branch> --json/);
    assert.match(executeCommand, /execute lane state/);
    assert.match(executeCommand, /sdd execute close --branch <branch> --json/);
    await assert.rejects(access(path.join(root, '.claude', 'commands', 'sdd', 'do.md')), /ENOENT/);
    await assert.rejects(access(path.join(root, '.claude', 'commands', 'sdd', 'test.md')), /ENOENT/);
    assert.match(updateCommand, /sdd update/);
    assert.match(updateCommand, /does not execute imported skills/);
    assert.doesNotMatch(`${skill}\n${executeCommand}\n${shipCommand}\n${updateCommand}`, /sync-back|sync_back/);
    assert.match(shipCommand, /sdd instructions ship --json/);
    assert.match(shipCommand, /sdd ship close --branch <branch> --json/);
    assert.match(shipCommand, /truthAlignment/);
    assert.match(shipCommand, /ship-collaboration-contract-vN\.md/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('initProject detects Maven multi-module Java projects', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-runtime-maven-'));
  try {
    await writeFile(path.join(root, 'pom.xml'), '<project><packaging>pom</packaging><modules><module>emp-api</module></modules></project>');
    await initProject(root);
    const config = await readProjectConfig(root);
    assert.equal(config.project.language, 'java');
    assert.equal(config.project.framework, 'ssm-maven-multimodule');
    assert.deepEqual(config.validation.default, ['mvn compile']);
    assert.equal(config.detection?.primary, 'java-ssm-maven-multimodule');
    assert.equal(config.detection?.confidence, 'medium');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('initProject classifies mixed Java and Node repos by source evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-runtime-mixed-'));
  try {
    await writeFile(path.join(root, 'pom.xml'), '<project><packaging>pom</packaging><modules><module>emp-api</module></modules><dependencies><dependency><groupId>org.springframework</groupId></dependency><dependency><groupId>org.mybatis</groupId></dependency></dependencies></project>');
    await writeFile(path.join(root, 'package.json'), JSON.stringify({ name: 'tooling-only', devDependencies: { typescript: '^5.0.0' } }));
    await mkdir(path.join(root, 'emp-api', 'src', 'main', 'java', 'com', 'emp'), { recursive: true });
    await mkdir(path.join(root, 'emp-api', 'src', 'main', 'resources'), { recursive: true });
    await writeFile(path.join(root, 'emp-api', 'src', 'main', 'java', 'com', 'emp', 'ApiController.java'), 'class ApiController {}');
    await writeFile(path.join(root, 'emp-api', 'src', 'main', 'resources', 'applicationContext.xml'), '<beans></beans>');
    await initProject(root);
    const config = await readProjectConfig(root);
    assert.equal(config.project.language, 'java');
    assert.equal(config.project.framework, 'ssm-maven-multimodule');
    assert.deepEqual(config.validation.default, ['mvn compile']);
    assert.equal(config.detection?.mixed_stack, true);
    assert.equal(config.detection?.candidates.some((candidate) => candidate.id === 'typescript-node'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

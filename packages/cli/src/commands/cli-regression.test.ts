import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { mkdir, mkdtemp, readFile, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';


import {
  appendProjectRuntimeConfig,
  contextBuildTaskMarkdown,
  graphTaskMarkdown,
  hashTestDocument,
  phase63FrontendTaskMarkdown,
  phase63ProjectRuntimeConfig,
  taskMarkdownWithFiles,
  validResultArtifact,
  validTaskMarkdown,
  validTrustEvidence,
  withManagedHash,
  writeBranchDocs
} from '@sdd-agent-platform/core/test-support';
import { bindTestRunState } from '@sdd-agent-platform/core/test-support';


import { applyAiToolEntries, checkAiToolEntryDrift } from '@sdd-agent-platform/core/ai-tools';
import { getSddInstructions } from '@sdd-agent-platform/core/instructions';
import { buildRuntimeAnalysisReport } from '@sdd-agent-platform/core/runtime-analysis';
import { appendEvent, readRunEvents } from '@sdd-agent-platform/core/run-state';
import { writeArtifact } from '@sdd-agent-platform/core/run-state';
import { listInvocationLedgerEntries } from '@sdd-agent-platform/core/run-state';
import { archiveRun, createRun, listRuns, readRunState, writeRunState } from '@sdd-agent-platform/core/run-state';
import { queryLocalRunIndex, rebuildLocalRunIndex } from '@sdd-agent-platform/core/run-state';
import { getProjectStatus } from '@sdd-agent-platform/core/status';
import { initProject } from '@sdd-agent-platform/core/status';
import { parseSddBranch } from '@sdd-agent-platform/core/sdd-docs';
import { evaluateGovernancePolicy, inspectGovernancePolicy } from '@sdd-agent-platform/core/governance';
import { createDelegationRecord } from '@sdd-agent-platform/core/delegation';
import { writeVerifyContract } from '@sdd-agent-platform/core/verification';
import { evaluateLifecycleRiskDecisionForModel, recordLifecycleRiskDecisionProjection } from '@sdd-agent-platform/core/risk';
import { recordLifecycleGraphBundle } from '@sdd-agent-platform/core/lifecycle-graph';
import { getRuntimeStorePath } from '@sdd-agent-platform/core/runtime-paths';

const execFileAsync = promisify(execFile);

type CliRegressionRunState = Awaited<ReturnType<typeof readRunState>>;

function forceRuntimeRunState(projectRoot: string, state: CliRegressionRunState): void {
  const serialized = `${JSON.stringify(state, null, 2)}\n`;
  const db = new DatabaseSync(getRuntimeStorePath(projectRoot));
  try {
    db.prepare('UPDATE runs SET status = ?, phase = ?, current_task = ?, partition = ?, git_branch = ?, task_id = ?, updated_at = ?, state_json = ? WHERE run_id = ?')
      .run(state.status, state.phase, state.currentTask, state.partition, state.gitBranch, state.taskId, state.updatedAt, serialized, state.runId);
  } finally {
    db.close();
  }
}

async function seedLifecycleRiskDecision(projectRoot: string, branch: string): Promise<void> {
  const model = await parseSddBranch(projectRoot, branch);
  const decision = evaluateLifecycleRiskDecisionForModel(branch, model);
  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordLifecycleGraphBundle(projectRoot, decision);
}



test('CLI status renders context source and keeps next final', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-status-context-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const status = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'master'], { cwd: root });
    const statusSummary = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'master', '--compact-json'], { cwd: root });
    const lines = status.stdout.trim().split(/\r?\n/);
    const parsedSummary = JSON.parse(statusSummary.stdout) as { fullStageChain: { status: string; projectionCounts: { adjudications: number } } };

    assert.equal(lines[0], 'SDD status for master');
    assert.match(status.stdout, /decision/);
    assert.match(status.stdout, /evidence/);
    assert.match(status.stdout, /tasks .*gaps=/);
    assert.match(status.stdout, /context raw_branch=master partition=master source=cli_option spec_dir=specs\/master/);
    assert.match(lines[lines.length - 1], /^next /);
    assert.match(status.stdout, /run git init first/);
    assert.doesNotMatch(status.stdout, /项目入门|仓库在第一个真实变更前|业务背景与技术背景|Allowed scope 仅限/);
    assert.match(status.stdout, /full_stage_chain status=missing completed=0\/8 contracts=0\/8 adjudications=0 handoffs=0 final=none/);
    assert.equal(parsedSummary.fullStageChain.status, 'missing');
    assert.equal(parsedSummary.fullStageChain.projectionCounts.adjudications, 0);
    assert.doesNotMatch(status.stdout, /(?<!\.sdd[\\/])runs[\\/]|evidence[\\/]artifacts|artifacts[\\/]/);

    await execFileAsync('git', ['init'], { cwd: root });
    const gitStatus = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'master'], { cwd: root });

    assert.match(gitStatus.stdout, /git repository detected/);
    assert.doesNotMatch(gitStatus.stdout, /run git init first/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI status treats missing workflow docs as inspectable state with host-neutral next intent', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-status-inspection-gap-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await rm(path.join(root, 'specs', 'master', 'plan.md'), { force: true });
    await rm(path.join(root, 'specs', 'master', 'tasks.md'), { force: true });

    const status = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'master'], { cwd: root });
    const statusJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'master', '--json'], { cwd: root });
    const parsed = JSON.parse(statusJson.stdout) as { nextIntent: { canonicalCommand: string; commandSemantics: string; hostProjections: Array<{ host: string; status: string; entry: string | null }> } };

    assert.match(status.stdout, /next_intent .*semantics=inspection_navigation/);
    assert.match(status.stdout, /next sdd lifecycle decide --branch master --json/);
    assert.doesNotMatch(status.stdout, /next \/sdd:/);
    assert.equal(parsed.nextIntent.canonicalCommand, 'sdd lifecycle decide --branch master --json');
    assert.equal(parsed.nextIntent.commandSemantics, 'inspection_navigation');
    assert.deepEqual(parsed.nextIntent.hostProjections.map((projection) => `${projection.host}:${projection.status}`), ['claude_code:active', 'codex:future', 'opencode:active']);
    assert.equal(parsed.nextIntent.hostProjections.find((projection) => projection.host === 'claude_code')?.entry, '/sdd lifecycle decide --branch master --json');
    assert.equal(parsed.nextIntent.hostProjections.find((projection) => projection.host === 'codex')?.entry, null);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI stage close routes before legacy stage commands and avoids legacy artifact refs', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-stage-close-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await execFileAsync('git', ['init', '--initial-branch', 'main'], { cwd: root });
    const specEntry = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'spec', '--branch', 'dev', '--compact-json'], { cwd: root });
    const planEntry = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'plan', '--branch', 'dev', '--compact-json'], { cwd: root });
    const parsedSpecEntry = JSON.parse(specEntry.stdout) as { action: string; requiredCommands: string[]; context: { branch: string; partition: string; rawBranch: string; branchSource: string; specDir: string; workingTreeMatched: boolean | null } };
    const parsedPlanEntry = JSON.parse(planEntry.stdout) as { action: string; requiredCommands: string[]; context: { branch: string; partition: string; rawBranch: string; branchSource: string; specDir: string; workingTreeMatched: boolean | null } };

    assert.equal(parsedSpecEntry.action, 'spec');
    assert.equal(parsedSpecEntry.context.branch, 'dev');
    assert.equal(parsedSpecEntry.context.partition, 'dev');
    assert.equal(parsedSpecEntry.context.rawBranch, 'dev');
    assert.equal(parsedSpecEntry.context.branchSource, 'cli_option');
    assert.equal(parsedSpecEntry.context.specDir, 'specs/dev');
    assert.equal(parsedSpecEntry.context.workingTreeMatched, false);
    assert.equal(parsedPlanEntry.action, 'plan');
    assert.equal(parsedPlanEntry.context.branch, 'dev');
    assert.equal(parsedPlanEntry.requiredCommands.includes('sdd plan close --branch <branch> --json'), true);
    assert.doesNotMatch(`${specEntry.stdout}\n${planEntry.stdout}`, /(?<!\.sdd[\\/])runs[\\/]|evidence[\\/]artifacts|artifacts[\\/]/);


    await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'lifecycle', 'decide', '--from-text', 'Update state-machine database API contract with concurrency risk', '--branch', 'dev', '--json'], { cwd: root });
    const plan = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'plan', 'close', '--branch', 'dev', '--json'], { cwd: root })
      .then((result) => ({ code: 0, stdout: result.stdout }))
      .catch((error: { code: number; stdout: string }) => ({ code: error.code, stdout: error.stdout }));
    const parsed = JSON.parse(plan.stdout) as { contract: string; stage: string; branch: string; registeredArtifactRefs: string[]; registeredCollaborationContracts: unknown[]; closureRefs: { reasons: string[] } };

    assert.equal(plan.code, 1);
    assert.equal(parsed.contract, 'sdd-stage-close-cli-result-v1');
    assert.equal(parsed.branch, 'dev');
    assert.equal(parsed.stage, 'plan');
    assert.deepEqual(parsed.registeredArtifactRefs, []);
    assert.deepEqual(parsed.registeredCollaborationContracts, []);
    assert.match(parsed.closureRefs.reasons.join('\n'), /Stage plan close is not the current legal lifecycle action; expected spec\./);
    assert.doesNotMatch(plan.stdout, /(?<!\.sdd[\\/])runs[\\/]|evidence[\\/]artifacts|artifacts[\\/]/);

    const specClose = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'spec', 'close', '--branch', 'dev', '--json'], { cwd: root })
      .then((result) => ({ code: 0, stdout: result.stdout }))
      .catch((error: { code: number; stdout: string }) => ({ code: error.code, stdout: error.stdout }));
    const parsedSpecClose = JSON.parse(specClose.stdout) as { contract: string; stage: string; branch: string; closureRefs: { reasons: string[] } };
    assert.equal(parsedSpecClose.contract, 'sdd-stage-close-cli-result-v1');
    assert.equal(parsedSpecClose.stage, 'spec');
    assert.equal(parsedSpecClose.branch, 'dev');
    assert.doesNotMatch(parsedSpecClose.closureRefs.reasons.join('\n'), /Stage spec is skipped/);

    const testHelp = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', 'close', '--help'], { cwd: root });
    const removedSyncBack = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'sync-back', 'close', '--help'], { cwd: root })
      .then((result) => ({ code: 0, stdout: result.stdout, stderr: result.stderr }))
      .catch((error: { code: number; stdout: string; stderr: string }) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }));
    const shipHelp = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'ship', 'close', '--help'], { cwd: root });

    assert.match(testHelp.stdout, /Usage: sdd test close/);
    assert.equal(removedSyncBack.code, 2);
    assert.match(removedSyncBack.stderr, /Unknown command: sync-back close --help/);
    assert.doesNotMatch(`${removedSyncBack.stdout}\n${removedSyncBack.stderr}`, /Usage: sdd sync-back/);
    assert.match(shipHelp.stdout, /Usage: sdd ship close/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI spec close advances active lifecycle graph to plan handoff', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-spec-close-advances-graph-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'dev', validTaskMarkdown('T1', []));
    await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'lifecycle', 'decide', '--from-text', 'Update state-machine database API contract with concurrency risk', '--branch', 'dev', '--json'], { cwd: root });
    const specEntry = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'spec', '--branch', 'dev', '--compact-json'], { cwd: root });
    const parsedSpecEntry = JSON.parse(specEntry.stdout) as { runtimeAuthority: { workOrders: Array<{ stage: string; workOrderId: string }> } };
    const specWorkOrderId = parsedSpecEntry.runtimeAuthority.workOrders.find((workOrder) => workOrder.stage === 'spec')?.workOrderId;
    assert.equal(typeof specWorkOrderId, 'string');
    const specContent = await readFile(path.join(root, 'specs', 'dev', 'spec.md'), 'utf8');
    await writeAcceptedSpecStageArtifacts(root, 'dev', hashTestDocument(specContent), specWorkOrderId);

    const specClose = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'spec', 'close', '--branch', 'dev', '--json'], { cwd: root });
    const parsedSpecClose = JSON.parse(specClose.stdout) as { stageDecision: { status: string }; handoff: { fromStage: string; toStage: string; status: string } | null };
    assert.equal(parsedSpecClose.stageDecision.status, 'completed');
    assert.equal(parsedSpecClose.handoff?.fromStage, 'spec');
    assert.equal(parsedSpecClose.handoff?.toStage, 'plan');

    const planEntry = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'plan', '--branch', 'dev', '--compact-json'], { cwd: root });
    const parsedPlanEntry = JSON.parse(planEntry.stdout) as { runtimeAuthority: { status: string; nextStage: string | null; canonicalCommand: string | null } };
    assert.equal(parsedPlanEntry.runtimeAuthority.status, 'fresh');
    assert.equal(parsedPlanEntry.runtimeAuthority.nextStage, 'plan');
    assert.equal(parsedPlanEntry.runtimeAuthority.canonicalCommand, 'sdd plan --branch dev --json');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI tasks list uses configured default SDD branch when branch is omitted', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-tasks-context-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root, { branch: 'feature-x' });

    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'list'], { cwd: root });

    assert.match(result.stdout, /SDD tasks for feature-x/);
    assert.match(result.stdout, /ONBOARDING-1/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI exposes verifies inspect write and JSON output', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-verifies-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));

    const missing = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'verifies', 'inspect', '--branch', 'feature'], { cwd: root });
    const write = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'verifies', 'write', '--branch', 'feature'], { cwd: root });
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'verifies', 'inspect', '--branch', 'feature'], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'verifies', 'inspect', '--branch', 'feature', '--json'], { cwd: root });
    const parsed = JSON.parse(inspectJson.stdout) as { status: string; exists: boolean; taskCount: number };

    assert.match(missing.stdout, /status=BLOCKED/);
    assert.match(missing.stdout, /sdd verifies write --branch feature/);
    assert.match(write.stdout, /SDD verify contract created/);
    assert.match(write.stdout, /specs\/feature\/verify.md/);
    assert.match(inspect.stdout, /status=PASS/);
    assert.match(inspect.stdout, /sdd test task\|batch\|wave --branch <branch>/);
    assert.equal(parsed.status, 'PASS');
    assert.equal(parsed.exists, true);
    assert.equal(parsed.taskCount, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI exposes test task runtime and JSON output', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-test-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []).replace('packages/core/src/index.ts', 'docs/t1.md').replace('  - npm test', '  - node -e "process.stdout.write(\'ok\')" => AC-1\n  - node -e "process.stdout.write(\'json\')" => AC-1'));

    await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'verifies', 'write', '--branch', 'feature'], { cwd: root });
    await seedLifecycleRiskDecision(root, 'feature');
    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', 'task', 'T1', '--branch', 'feature', '--command', 'node -e "process.stdout.write(\'ok\')"'], { cwd: root });
    const json = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', 'task', 'T1', '--branch', 'feature', '--command', 'node -e "process.stdout.write(\'json\')"', '--json'], { cwd: root });
    const argvJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', 'task', 'T1', '--branch', 'feature', '--json', '--', process.execPath, '-e', 'process.stdout.write(process.argv[1])', 'literal;not-shell'], { cwd: root }).catch((error: { code: number; stdout: string }) => error) as { code: number; stdout: string };
    const durableGapCount = () => { const db = new DatabaseSync(getRuntimeStorePath(root)); try { return (db.prepare("SELECT COUNT(*) AS count FROM durable_gaps WHERE task_id = 'T1' AND status = 'open'").get() as { count: number }).count; } finally { db.close(); } };
    const blockedGapRecorded = durableGapCount() > 0;
    const waveJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', 'wave', '--branch', 'feature', '--wave', '1', '--approved', '--json'], { cwd: root });
    const parsed = JSON.parse(json.stdout) as { status: string; workflowGateStatus: string; steps: unknown[]; validationArtifact: string | null; validationWaveRunId: string; validationEnvironmentSessionId: string };
    const parsedArgv = JSON.parse(argvJson.stdout) as { status: string; commandStatus: string; steps: Array<{ argv: string[] | null; shell: boolean }> };
    const parsedWave = JSON.parse(waveJson.stdout) as { status: string; plan: { taskIds: string[] }; taskResults: unknown[]; acceptanceEvidence: unknown[] };

    assert.match(result.stdout, /SDD test T1/);
    assert.match(result.stdout, /Validation and workflow gate passed/);
    assert.match(result.stdout, /Next:/);
    assert.equal(parsed.status, 'PASS');
    assert.equal(parsed.workflowGateStatus, 'PASS');
    assert.equal(parsed.steps.length, 1);
    assert.equal(parsed.validationArtifact, '.sdd/runs/feature/test/test-validation-T1.md');
    assert.match(parsed.validationWaveRunId, /^gate-|^run-|^[a-f0-9]/);
    assert.equal(typeof parsed.validationEnvironmentSessionId, 'string');
    assert.equal(argvJson.code, 1);
    assert.equal(parsedArgv.status, 'BLOCKED');
    assert.equal(parsedArgv.commandStatus, 'PASS');
    assert.equal(parsedArgv.steps[0].shell, false);
    assert.deepEqual(parsedArgv.steps[0].argv, [process.execPath, '-e', 'process.stdout.write(process.argv[1])', 'literal;not-shell']);
    assert.equal(blockedGapRecorded, true);
    assert.equal(parsedWave.status, 'PASS');
    assert.deepEqual(parsedWave.plan.taskIds, ['T1']);
    assert.equal(parsedWave.taskResults.length, 1);
    assert.equal(parsedWave.acceptanceEvidence.length, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI test semantically binds validation text to verify.md validation unit', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-test-validation-unit-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const loginTask = validTaskMarkdown('T1', [])
      .replace('Valid task', '登录验证')
      .replace('packages/core/src/index.ts', 'src/login.ts')
      .replace('  - npm test', '  - node -e "process.stdout.write(\'ok\')" => AC-1');
    await writeBranchDocs(root, 'feature', loginTask);
    await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'verifies', 'write', '--branch', 'feature'], { cwd: root });

    const byTitle = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', '登录验证', '--branch', 'feature', '--preflight', '--json'], { cwd: root });
    const byUnit = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', 'task-T1', '--branch', 'feature', '--preflight', '--json'], { cwd: root });
    const parsedTitle = JSON.parse(byTitle.stdout) as { command: string; requestedTarget: string; validationUnitId: string; binding: { source: string; taskIds: string[] } | null; status: string };
    const parsedUnit = JSON.parse(byUnit.stdout) as { validationUnitId: string; binding: { source: string; taskIds: string[] } | null; status: string };

    assert.equal(parsedTitle.status, 'PASS');
    assert.equal(parsedTitle.command, 'test validation-unit');
    assert.equal(parsedTitle.requestedTarget, '登录验证');
    assert.equal(parsedTitle.validationUnitId, 'task-T1');
    assert.equal(parsedTitle.binding?.source, 'task_title');
    assert.deepEqual(parsedTitle.binding?.taskIds, ['T1']);
    assert.equal(parsedUnit.status, 'PASS');
    assert.equal(parsedUnit.validationUnitId, 'task-T1');
    assert.equal(parsedUnit.binding?.source, 'unit_id');
    assert.doesNotMatch(`${byTitle.stdout}\n${byUnit.stdout}`, /(?<!\.sdd[\\/])runs[\\/]|evidence[\\/]artifacts|artifacts[\\/]/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI test semantically binds multiple validation units and avoids legacy evidence paths', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-test-validation-unit-batch-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const taskOne = validTaskMarkdown('T1', [])
      .replace('Valid task', '登录验证一')
      .replace('packages/core/src/index.ts', 'src/login-one.ts')
      .replace('  - npm test', '  - node -e "process.stdout.write(\'one\')" => AC-1');
    const taskTwo = validTaskMarkdown('T2', [])
      .replace('Valid task', '登录验证二')
      .replace('packages/core/src/index.ts', 'src/login-two.ts')
      .replace('  - npm test', '  - node -e "process.stdout.write(\'two\')" => AC-1');
    await writeBranchDocs(root, 'feature', `${taskOne}\n${taskTwo}`);
    await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'verifies', 'write', '--branch', 'feature'], { cwd: root });

    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', 'task-T1,task-T2', '--branch', 'feature', '--preflight', '--json'], { cwd: root });
    const parsed = JSON.parse(result.stdout) as { command: string; requestedTargets: string[]; validationUnitIds: string[]; bindings: Array<{ source: string; validationUnitId: string; taskIds: string[] }>; status: string };

    assert.equal(parsed.status, 'PASS');
    assert.equal(parsed.command, 'test validation-unit');
    assert.deepEqual(parsed.requestedTargets, ['task-T1', 'task-T2']);
    assert.deepEqual(parsed.validationUnitIds, ['task-T1', 'task-T2']);
    assert.deepEqual(parsed.bindings.map((binding) => binding.source), ['unit_id', 'unit_id']);
    assert.deepEqual(parsed.bindings.map((binding) => binding.taskIds), [['T1'], ['T2']]);
    assert.doesNotMatch(result.stdout, /(?<!\.sdd[\\/])runs[\\/]|evidence[\\/]artifacts|artifacts[\\/]/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI test task routes batchable tasks through validation batch', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-test-task-batch-route-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', `# Tasks

### T1: Batch task one

\`\`\`sdd-task
id: T1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-T1
plan_refs:
  - "§4 Target Design Overview"
affected_files:
  - docs/t1.md
change_surface: docs_only
implementation_wave: docs-wave-1
validation_batch: docs-batch
validation_timing: batch_end
requires_verify_before_next: false
validation:
  - node -e "process.stdout.write('one')" => AC-T1
risk: []
\`\`\`

#### Boundary

Stay in batch route fixture scope.

#### Acceptance

- AC-T1: Batch validation evidence is mapped.

### T2: Batch task two

\`\`\`sdd-task
id: T2
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-T2
plan_refs:
  - "§4 Target Design Overview"
affected_files:
  - docs/t2.md
change_surface: docs_only
implementation_wave: docs-wave-1
validation_batch: docs-batch
validation_timing: batch_end
requires_verify_before_next: false
validation:
  - node -e "process.stdout.write('two')" => AC-T2
risk: []
\`\`\`

#### Boundary

Stay in batch route fixture scope.

#### Acceptance

- AC-T2: Batch validation evidence is mapped.
`);
    await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });

    await seedLifecycleRiskDecision(root, 'feature');
    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', 'task', 'T1', '--branch', 'feature', '--approved', '--json'], { cwd: root });
    const parsed = JSON.parse(result.stdout) as { status: string; plan: { batchId: string | null; taskIds: string[] }; taskResults: unknown[] };

    assert.equal(parsed.status, 'PASS');
    assert.equal(parsed.plan.batchId, 'docs-batch');
    assert.deepEqual(parsed.plan.taskIds, ['T1', 'T2']);
    assert.equal(parsed.taskResults.length, 2);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI test task routes wave_end tasks through validation wave', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-test-task-wave-route-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', `# Tasks

### T1: Wave task one

\`\`\`sdd-task
id: T1
status: pending
wave: 2
depends_on: []
acceptance_refs:
  - AC-T1
plan_refs:
  - "§4 Target Design Overview"
affected_files:
  - docs/t1.md
change_surface: docs_only
implementation_wave: docs-wave-2
validation_batch: docs-wave
validation_timing: wave_end
requires_verify_before_next: false
validation:
  - node -e "process.stdout.write('one')" => AC-T1
risk: []
\`\`\`

#### Boundary

Stay in wave route fixture scope.

#### Acceptance

- AC-T1: Wave validation evidence is mapped.

### T2: Wave task two

\`\`\`sdd-task
id: T2
status: pending
wave: 2
depends_on: []
acceptance_refs:
  - AC-T2
plan_refs:
  - "§4 Target Design Overview"
affected_files:
  - docs/t2.md
change_surface: docs_only
implementation_wave: docs-wave-2
validation_batch: docs-wave
validation_timing: wave_end
requires_verify_before_next: false
validation:
  - node -e "process.stdout.write('two')" => AC-T2
risk: []
\`\`\`

#### Boundary

Stay in wave route fixture scope.

#### Acceptance

- AC-T2: Wave validation evidence is mapped.
`);
    await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });

    await seedLifecycleRiskDecision(root, 'feature');
    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', 'task', 'T1', '--branch', 'feature', '--approved', '--json'], { cwd: root });
    const parsed = JSON.parse(result.stdout) as { status: string; plan: { wave: number | null; batchId: string | null; taskIds: string[] }; taskResults: unknown[] };

    assert.equal(parsed.status, 'PASS');
    assert.equal(parsed.plan.wave, 2);
    assert.equal(parsed.plan.batchId, 'docs-wave');
    assert.deepEqual(parsed.plan.taskIds, ['T1', 'T2']);
    assert.equal(parsed.taskResults.length, 2);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI status warns when latest run predates current tasks contract', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-status-stale-run-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    const run = await createRun(root, { runId: 'run-stale' });
    await bindTestRunState(root, run.runId, 'feature', 'T1');
    const boundRun = await readRunState(root, run.runId);
    const staleState = { ...boundRun, status: 'completed' as const, currentTask: 'T1', updatedAt: '2000-01-01T00:00:00.000Z' };
    forceRuntimeRunState(root, staleState);

    const staleStatus = await getProjectStatus(root, { branch: 'feature' });
    const staleCli = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'feature'], { cwd: root });

    assert.equal(staleStatus.latestRunEvidence?.tasksChangedAfterRun, true);
    assert.equal(staleStatus.latestRunEvidence?.runUpdatedAt, '2000-01-01T00:00:00.000Z');
    assert.match(staleCli.stdout, /latest_run_evidence may be stale/);

    const freshState = { ...staleState, updatedAt: '2999-01-01T00:00:00.000Z' };
    forceRuntimeRunState(root, freshState);
    const freshStatus = await getProjectStatus(root, { branch: 'feature' });
    const freshCli = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'feature'], { cwd: root });

    assert.equal(freshStatus.latestRunEvidence?.tasksChangedAfterRun, false);
    assert.doesNotMatch(freshCli.stdout, /latest_run_evidence may be stale/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI init defaults to concise text and keeps json opt-in', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-init-ux-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    const initText = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'init', '--ai', 'none'], { cwd: root });
    const initJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'init', '--ai', 'none', '--json'], { cwd: root });
    const parsed = JSON.parse(initJson.stdout);

    assert.match(initText.stdout, /^SDD init/);
    assert.doesNotMatch(initText.stdout, /^\s*\{/);
    assert.match(initText.stdout, /project-level setup/);
    assert.match(initText.stdout, /next\n- sdd status/);
    assert.match(initText.stdout, /doctor checks git repository health/);
    assert.equal(parsed.command, 'init');
    assert.equal(parsed.documents.documents.every((document: { status: string }) => document.status === 'skipped'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI tasks inspect defaults to text and keeps json opt-in', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-task-inspect-ux-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    const inspectText = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'inspect', 'T1', '--branch', 'feature'], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'inspect', 'T1', '--branch', 'feature', '--json'], { cwd: root });
    const parsed = JSON.parse(inspectJson.stdout);

    assert.match(inspectText.stdout, /^SDD task T1/);
    assert.match(inspectText.stdout, /boundary: Stay in parser files only/);
    assert.match(inspectText.stdout, /acceptance: Parser behavior is covered/);
    assert.match(inspectText.stdout, /agent_fit:/);
    assert.match(inspectText.stdout, /acceptance_refs: AC-1/);
    assert.match(inspectText.stdout, /plan_refs: §4 Target Design Overview/);
    assert.match(inspectText.stdout, /next\n- sdd do task T1/);
    assert.equal(parsed.task.id, 'T1');
    assert.deepEqual(parsed.task.acceptanceRefs, ['AC-1']);
    assert.deepEqual(parsed.task.planRefs, ['§4 Target Design Overview']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});



test('CLI exposes Phase 5.2 workflow and agent registry commands', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-phase52-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);

    const workflow = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'workflow', 'inspect', 'do'], { cwd: root });
    const workflowJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'workflow', 'validate', '--json'], { cwd: root });
    const agent = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'agents', 'inspect', 'validator'], { cwd: root });
    const agentJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'agents', 'validate', '--json'], { cwd: root });
    const parsedWorkflow = JSON.parse(workflowJson.stdout) as { valid: boolean };
    const parsedAgent = JSON.parse(agentJson.stdout) as { valid: boolean };

    assert.match(workflow.stdout, /Workflow gate do/);
    assert.match(workflow.stdout, /agents=scout,implementer,reviewer,debugger,validator/);
    assert.match(workflow.stdout, /required_artifacts/);
    assert.match(agent.stdout, /Agent validator/);
    assert.match(agent.stdout, /autonomy_ceiling=validation_only/);
    assert.match(agent.stdout, /required_artifact=\.sdd\/runs\/<branch>\/test\/validation-vN\.md/);
    assert.equal(parsedWorkflow.valid, true);
    assert.equal(parsedAgent.valid, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI exposes Phase 6 runtime, catalog, quarantine, team-mode, and route commands', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-phase60-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'master', validTaskMarkdown('ONBOARDING-1', []).replace('packages/core/src/index.ts', 'docs/onboarding.md'));
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option', force: true });
    await seedLifecycleRiskDecision(root, 'master');

    const runtime = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'agent-runtime', 'inspect'], { cwd: root });
    const runtimeJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'agent-runtime', 'validate', '--json'], { cwd: root });
    const agentCapabilities = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'agent-capabilities', 'list'], { cwd: root });
    const agentCapabilitiesJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'agent-capabilities', 'validate', '--json'], { cwd: root });
    const commandTeam = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'command-team', 'inspect'], { cwd: root });
    const commandTeamJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'command-team', 'validate', '--json'], { cwd: root });
    const commandTeamDecision = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'command-team', 'decide', '--command', 'verify', '--risk', 'runtime_evidence'], { cwd: root });
    const capability = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'inspect', 'host.edit.hashline'], { cwd: root });
    const source = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'capability-sources', 'inspect', 'ohmy_team_mode'], { cwd: root });
    const pack = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'external-packs', 'inspect', 'agency_agents_material'], { cwd: root });
    const team = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'team-mode', 'inspect'], { cwd: root });
    const route = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'route', 'ONBOARDING-1'], { cwd: root });
    const routeForce = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'route', 'ONBOARDING-1', '--team-mode'], { cwd: root });
    const routeOff = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'route', 'ONBOARDING-1', '--no-team-mode'], { cwd: root });
    const routeProfileCache = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'route', 'ONBOARDING-1', '--profile', '--cache'], { cwd: root });
    const parsedRuntime = JSON.parse(runtimeJson.stdout) as { valid: boolean; version: string };
    const parsedAgentCapabilities = JSON.parse(agentCapabilitiesJson.stdout) as { valid: boolean; version: string; catalog: { capabilities: Array<{ domain: string }>; materialPacks: Array<{ loadPolicy: string }> } };
    const parsedCommandTeam = JSON.parse(commandTeamJson.stdout) as { valid: boolean; version: string; inspection: { commandProfiles: Array<{ command: string }>; independenceRules: Array<{ id: string }> } };

    assert.match(runtime.stdout, /SDD agent\/skill\/team runtime/);
    assert.match(runtime.stdout, /team_mode_default=disabled/);
    assert.equal(parsedRuntime.valid, true);
    assert.equal(parsedRuntime.version, 'phase-6.0-agent-skill-team-runtime-v1');
    assert.match(agentCapabilities.stdout, /SDD agent capability catalog/);
    assert.match(agentCapabilities.stdout, /domain=norm_discovery/);
    assert.match(agentCapabilities.stdout, /material_packs/);
    assert.match(agentCapabilities.stdout, /material_policy=summary_only/);
    assert.equal(parsedAgentCapabilities.valid, true);
    assert.equal(parsedAgentCapabilities.version, 'phase-7.6-agent-capability-catalog-v1');
    assert.equal(parsedAgentCapabilities.catalog.capabilities.some((item) => item.domain === 'context_curation'), true);
    assert.equal(parsedAgentCapabilities.catalog.materialPacks.some((item) => item.loadPolicy === 'never_inline'), false);
    assert.match(commandTeam.stdout, /SDD command team runtime/);
    assert.match(commandTeam.stdout, /command_profiles=11/);
    assert.match(commandTeam.stdout, /role\.evidence-runner/);
    assert.match(commandTeamDecision.stdout, /Command team decision verify/);
    assert.match(commandTeamDecision.stdout, /mode=team-lite/);
    assert.match(commandTeamDecision.stdout, /ind\.verify\.runner-designer/);
    assert.equal(parsedCommandTeam.valid, true);
    assert.equal(parsedCommandTeam.version, 'phase-7.7-command-team-runtime-v1');
    assert.equal(parsedCommandTeam.inspection.commandProfiles.some((item) => item.command === 'recover'), true);
    assert.equal(parsedCommandTeam.inspection.independenceRules.some((item) => item.id === 'ind.verify.runner-designer'), true);
    assert.match(capability.stdout, /Skill capability host\.edit\.hashline/);
    assert.match(capability.stdout, /reuse_decision=reuse_direct/);
    assert.match(source.stdout, /Capability source ohmy_team_mode/);
    assert.match(source.stdout, /reuse=borrow_mechanism/);
    assert.match(source.stdout, /host_compatibility=/);
    assert.match(source.stdout, /permission_model=/);
    assert.match(source.stdout, /forbidden_authority=/);
    assert.match(pack.stdout, /status=quarantined/);
    assert.match(pack.stdout, /dangerous_command_scan/);
    assert.match(team.stdout, /decision=disabled mode=off activation=off cost=none/);
    assert.match(route.stdout, /SDD route ONBOARDING-1/);
    assert.match(route.stdout, /Routed through the direct workflow/);
    assert.match(route.stdout, /Why:/);
    assert.match(route.stdout, /Next:/);
    assert.match(routeForce.stdout, /SDD route ONBOARDING-1/);
    assert.match(routeOff.stdout, /SDD route ONBOARDING-1/);
    assert.match(routeProfileCache.stdout, /SDD route ONBOARDING-1/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI exposes Phase 6.3 project agent runtime config routes', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-phase63-runtime-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await appendProjectRuntimeConfig(root, phase63ProjectRuntimeConfig());
    await writeBranchDocs(root, 'master', phase63FrontendTaskMarkdown('FRONTEND-1'));
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option', force: true });
    await seedLifecycleRiskDecision(root, 'master');

    const runtimeText = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'agent-runtime', 'inspect'], { cwd: root });
    const skillListText = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'list'], { cwd: root });
    const sourceListText = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'capability-sources', 'list'], { cwd: root });
    const packText = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'external-packs', 'inspect', 'project_frontend_material'], { cwd: root });
    const routeText = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'route', 'FRONTEND-1'], { cwd: root });
    const routeJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'route', 'FRONTEND-1', '--json'], { cwd: root });
    const parsedRoute = JSON.parse(routeJson.stdout) as { recommendedProfile: string; routingRuleHits: string[]; resolvedAliases: Array<{ input: string; resolved: string }>; registrySources: Array<{ id: string; origin: string }> };

    assert.equal(runtimeText.stdout.includes('project_profiles=frontend'), true);
    assert.equal(runtimeText.stdout.includes('routing_rules=frontend-default'), true);
    assert.equal(skillListText.stdout.includes('project.skill.frontend_review'), true);
    assert.equal(skillListText.stdout.includes('origin=project_config'), true);
    assert.equal(sourceListText.stdout.includes('project_frontend_material'), true);
    assert.equal(sourceListText.stdout.includes('origin=project_config'), true);
    assert.equal(packText.stdout.includes('status=quarantined'), true);
    assert.equal(routeText.stdout.includes('SDD route FRONTEND-1'), true);
    assert.equal(routeText.stdout.includes('Why:'), true);
    assert.equal(routeText.stdout.includes('Next:'), true);
    assert.equal(parsedRoute.recommendedProfile, 'frontend');
    assert.deepEqual(parsedRoute.routingRuleHits, ['frontend-default']);
    assert.equal(parsedRoute.resolvedAliases.some((alias) => alias.input === 'frontend-dev' && alias.resolved === 'frontend'), true);
    assert.equal(parsedRoute.registrySources.some((source) => source.id === 'project.skill.frontend_review' && source.origin === 'project_config'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI imports skill capabilities into project agent runtime config', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-skill-import-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const configPath = path.join(root, '.sdd', 'project.yml');
    const beforeDryRun = await readFile(configPath, 'utf8');

    const dryRun = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'import', 'project.skill.dry_run', '--source', 'project', '--source-ref', '.claude/skills/dry/SKILL.md', '--domain', 'frontend', '--stage', 'plan', '--dry-run'], { cwd: root });
    assert.match(dryRun.stdout, /status=dry_run written=false/);
    assert.equal(await readFile(configPath, 'utf8'), beforeDryRun);
    const textImport = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'import', '--source', 'project', '--source-ref', '.claude/skills/frontend-review/SKILL.md', 'project.skill.cli_frontend_review', '--name', 'CLI frontend review', '--domain', 'frontend', '--domain', 'review', '--stage', 'plan', '--stage', 'do'], { cwd: root });
    const inspectSkill = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'inspect', 'project.skill.cli_frontend_review'], { cwd: root });
    const inspectSource = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'capability-sources', 'inspect', 'project_skill_cli_frontend_review_source'], { cwd: root });
    const userGlobalJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'import', 'user.skill.ui_ux_pro_max_cli', '--source', 'user-global', '--source-ref', 'C:\\Users\\inshn\\.claude\\skills\\ui-ux-pro-max\\SKILL.md', '--name', 'UI UX Pro Max CLI', '--domain', 'ui_ux', '--stage', 'test', '--evidence', 'design_context', '--json'], { cwd: root });
    const userGlobalSource = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'capability-sources', 'inspect', 'user_skill_ui_ux_pro_max_cli_source'], { cwd: root });
    const compactJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'import', 'external.skill.brainstorm_cli', '--source', 'external', '--source-ref', 'github:example/brainstorm', '--domain', 'brainstorm', '--stage', 'spec', '--compact-json'], { cwd: root });
    const duplicate = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'import', 'project.skill.cli_frontend_review', '--source', 'project', '--source-ref', '.claude/skills/frontend-review/SKILL.md', '--name', 'Changed CLI frontend review', '--domain', 'frontend', '--stage', 'plan'], { cwd: root }).catch((error: { code: number; stdout: string; stderr: string }) => error) as { code: number; stdout: string; stderr: string };
    const missing = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'import', 'missing.args'], { cwd: root }).catch((error: { code: number; stdout: string; stderr: string }) => error) as { code: number; stdout: string; stderr: string };
    const parsedUserGlobal = JSON.parse(userGlobalJson.stdout) as { status: string; written: boolean; source: string; sourceId: string };
    const parsedCompact = JSON.parse(compactJson.stdout) as { status: string; source: string; written: boolean };

    assert.match(textImport.stdout, /Skill capability import project\.skill\.cli_frontend_review/);
    assert.match(textImport.stdout, /status=created written=true source=project/);
    assert.match(textImport.stdout, /sdd agent-runtime validate/);
    assert.match(inspectSkill.stdout, /Skill capability project\.skill\.cli_frontend_review/);
    assert.match(inspectSkill.stdout, /source=project/);
    assert.match(inspectSource.stdout, /kind=project_material/);
    assert.equal(parsedUserGlobal.status, 'created');
    assert.equal(parsedUserGlobal.written, true);
    assert.equal(parsedUserGlobal.source, 'user_global');
    assert.equal(parsedUserGlobal.sourceId, 'user_skill_ui_ux_pro_max_cli_source');
    assert.match(userGlobalSource.stdout, /kind=user_global_material/);
    assert.match(userGlobalSource.stdout, /quarantine=required quarantine_required=true/);
    assert.equal(parsedCompact.status, 'created');
    assert.equal(parsedCompact.source, 'external');
    assert.equal(parsedCompact.written, true);
    assert.equal(duplicate.code, 1);
    assert.match(duplicate.stdout, /status=blocked/);
    assert.match(duplicate.stdout, /use --force/);
    assert.equal(missing.code, 2);
    assert.match(missing.stderr, /Usage: sdd skill-capabilities import/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});



test('CLI do task exposes Phase 6 route and persisted evidence visibility', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-phase60-do-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option' });
    await seedLifecycleRiskDecision(root, 'master');

    let doStdout = '';
    try {
      const success = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'do', 'task', 'ONBOARDING-1', '--team-mode'], { cwd: root });
      doStdout = success.stdout;
    } catch (error) {
      const failed = error as { stdout?: string; code?: number };
      assert.equal(failed.code, 1);
      doStdout = failed.stdout ?? '';
    }
    const runId = /- run ([^\s]+) created/.exec(doStdout)?.[1];
    assert.ok(runId);

    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'inspect', runId], { cwd: root });
    const status = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'master'], { cwd: root });

    assert.match(doStdout, /router category=implementation_review/);
    assert.match(doStdout, /team_mode=enabled mode=review-lite activation=force cost=low/);
    assert.match(doStdout, /agent_execution_records=runtime\.sqlite:agent_executions/);
    assert.match(doStdout, /team_session_records=runtime\.sqlite:team_sessions/);
    assert.match(inspect.stdout, /agent_executions=0/);
    assert.match(inspect.stdout, /team_sessions=1/);
    assert.match(inspect.stdout, /mode=review-lite activation=force cost=low/);
    assert.match(inspect.stdout, /task_evidence_view=phase-8\.12-task-evidence-view-v1 source=runtime\.sqlite\+branch-evidence-payloads/);
    assert.match(inspect.stdout, /task_evidence_payloads active=/);
    assert.match(status.stdout, /next_intent bundle=tasks target=tasks resume=start stage=tasks intent=inspect_task semantics=inspection_navigation/);
    assert.match(status.stdout, /canonical="sdd instructions tasks --branch master --json"/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI do task semantically binds natural task text and avoids legacy evidence paths', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-do-semantic-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const loginTask = validTaskMarkdown('LOGIN-1', [])
      .replace('Valid task', '登录系统')
      .replace('Stay in parser files only.', '只实现登录系统边界。')
      .replace('Parser behavior is covered.', '登录系统任务完成。');
    await writeBranchDocs(root, 'master', `# Tasks\n\n${loginTask}`);
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option' });
    await seedLifecycleRiskDecision(root, 'master');

    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'do', 'task', '做登录系统', '--branch', 'master', '--json'], { cwd: root })
      .then((success) => ({ code: 0, stdout: success.stdout }))
      .catch((error: { code: number; stdout: string }) => ({ code: error.code, stdout: error.stdout }));
    const parsed = JSON.parse(result.stdout) as {
      taskId: string;
      task: { id: string } | null;
      evidence: { pathScope: string };
      routeDecision: { taskId: string; stageRouteBinding: { status: string; targetId: string | null } | null };
    };

    assert.equal(result.code, 1);
    assert.equal(parsed.taskId, 'LOGIN-1');
    assert.equal(parsed.task?.id, 'LOGIN-1');
    assert.equal(parsed.routeDecision.taskId, 'LOGIN-1');
    assert.equal(parsed.routeDecision.stageRouteBinding?.status, 'bound');
    assert.equal(parsed.routeDecision.stageRouteBinding?.targetId, 'LOGIN-1');
    assert.match(parsed.evidence.pathScope, /\.sdd\/runs\/<branch>\/do\/\*\.md/);
    assert.doesNotMatch(result.stdout, /(?<!\.sdd[\\/])runs[\\/]|evidence[\\/]artifacts|artifacts[\\/]/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI do task preflight follows active lifecycle legal stage before do authoring', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-do-lifecycle-route-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option', force: true });
    await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'lifecycle', 'decide', '--from-text', 'Update state-machine database API contract with concurrency risk', '--branch', 'feature', '--json'], { cwd: root });

    const preflight = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'do', 'task', 'T1', '--branch', 'feature', '--preflight', '--json'], { cwd: root })
      .then((result) => ({ code: 0, stdout: result.stdout }))
      .catch((error: { code: number; stdout: string }) => ({ code: error.code, stdout: error.stdout }));
    const parsed = JSON.parse(preflight.stdout) as { status: string; sideEffects: string; blockers: string[]; nextAction: string | null };

    assert.equal(preflight.code, 1);
    assert.equal(parsed.status, 'BLOCKED');
    assert.equal(parsed.sideEffects, 'none');
    assert.match(parsed.blockers.join('\n'), /Active lifecycle graph routes to spec; do is not the current legal stage/);
    assert.equal(parsed.nextAction, 'sdd spec --branch feature --json');
    assert.doesNotMatch(preflight.stdout, /(?<!\.sdd[\\/])runs[\\/]|evidence[\\/]artifacts|artifacts[\\/]/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI do task semantically binds multiple task targets and avoids legacy evidence paths', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-do-task-batch-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const taskOne = validTaskMarkdown('T1', [])
      .replace('Valid task', '登录系统一')
      .replace('packages/core/src/index.ts', 'src/login-one.ts')
      .replace('Parser behavior is covered.', '登录系统一完成。');
    const taskTwo = validTaskMarkdown('T2', [])
      .replace('Valid task', '登录系统二')
      .replace('packages/core/src/index.ts', 'src/login-two.ts')
      .replace('Parser behavior is covered.', '登录系统二完成。');
    await writeBranchDocs(root, 'master', `# Tasks\n\n${taskOne}\n${taskTwo}`);
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option' });
    await seedLifecycleRiskDecision(root, 'master');

    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'do', 'task', 'T1,T2', '--branch', 'master', '--preflight', '--json'], { cwd: root });
    const parsed = JSON.parse(result.stdout) as { command: string; requestedTasks: string[]; taskIds: string[]; bindings: Array<{ source: string; taskId: string }>; status: string };

    assert.equal(parsed.status, 'PASS');
    assert.equal(parsed.command, 'do task');
    assert.deepEqual(parsed.requestedTasks, ['T1', 'T2']);
    assert.deepEqual(parsed.taskIds, ['T1', 'T2']);
    assert.deepEqual(parsed.bindings.map((binding) => binding.source), ['id', 'id']);
    assert.deepEqual(parsed.bindings.map((binding) => binding.taskId), ['T1', 'T2']);
    assert.doesNotMatch(result.stdout, /(?<!\.sdd[\\/])runs[\\/]|evidence[\\/]artifacts|artifacts[\\/]/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI exposes Phase 5.4 query status commands', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-phase54-query-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);

    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'query-status', 'inspect'], { cwd: root });
    const validate = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'query-status', 'validate', '--json'], { cwd: root });
    const parsed = JSON.parse(validate.stdout) as { valid: boolean; version: string; surfaces: Array<{ id: string }> };

    assert.match(inspect.stdout, /SDD query status contract/);
    assert.match(inspect.stdout, /status command=sdd status --branch <branch>/);
    assert.match(inspect.stdout, /doctor command=sdd doctor/);
    assert.equal(parsed.valid, true);
    assert.equal(parsed.version, 'phase-5.4-query-status-v1');
    assert.deepEqual(parsed.surfaces.map((surface) => surface.id), ['status', 'doctor', 'run_inspect', 'debug']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI exposes Phase 5.5 eval, learning, and context pack commands', async () => {
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;

  const evalInspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'eval', 'inspect'], { cwd: process.cwd() });
  const evalValidate = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'eval', 'validate', '--json'], { cwd: process.cwd() });
  const learningInspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'learning', 'inspect'], { cwd: process.cwd() });
  const learningValidate = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'learning', 'validate', '--json'], { cwd: process.cwd() });
  const contextPackInspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'context-pack', 'inspect'], { cwd: process.cwd() });
  const contextPackValidate = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'context-pack', 'validate', '--json'], { cwd: process.cwd() });
  const parsedEval = JSON.parse(evalValidate.stdout) as { valid: boolean; version: string; contract: { dimensions: Array<{ id: string }> } };
  const parsedLearning = JSON.parse(learningValidate.stdout) as { valid: boolean; version: string; contract: { allowedSinks: Array<{ id: string }> } };
  const parsedContextPack = JSON.parse(contextPackValidate.stdout) as { valid: boolean; version: string; contract: { entryPoint: string } };

  assert.match(evalInspect.stdout, /SDD skill\/agent eval contract/);
  assert.match(evalInspect.stdout, /risk_identification/);
  assert.equal(parsedEval.valid, true);
  assert.equal(parsedEval.version, 'phase-5.5-skill-agent-eval-v1');
  assert.equal(parsedEval.contract.dimensions.some((dimension) => dimension.id === 'agent_fit'), true);
  assert.match(learningInspect.stdout, /SDD harness learning contract/);
  assert.match(learningInspect.stdout, /generated_entry_guidance/);
  assert.equal(parsedLearning.valid, true);
  assert.equal(parsedLearning.version, 'phase-5.5-harness-learning-v1');
  assert.equal(parsedLearning.contract.allowedSinks.some((sink) => sink.id === 'doctor_check'), true);
  assert.match(contextPackInspect.stdout, /SDD project context pack contract/);
  assert.match(contextPackInspect.stdout, /runtime_sources_of_truth/);
  assert.equal(parsedContextPack.valid, true);
  assert.equal(parsedContextPack.version, 'phase-5.5-project-context-pack-v1');
  assert.equal(parsedContextPack.contract.entryPoint, 'context/memory/MEMORY.md');
});




test('CLI help groups common workflow commands and links advanced help', async () => {
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const { stdout } = await execFileAsync(process.execPath, ['--import', 'tsx', cliPath, '--help'], {
    cwd: process.cwd()
  });
  const workflow = await execFileAsync(process.execPath, ['--import', 'tsx', cliPath, 'help', 'workflow'], {
    cwd: process.cwd()
  });
  const advanced = await execFileAsync(process.execPath, ['--import', 'tsx', cliPath, 'help', 'advanced'], {
    cwd: process.cwd()
  });

  assert.match(stdout, /Common workflow:/);
  assert.match(stdout, /sdd init \[--force\] \[--ai <mode>\] \[--scaffold-docs\] \[--json\]/);
  assert.match(stdout, /sdd status \[--branch <branch>\] \[--json\|--compact-json\]/);
  assert.match(stdout, /sdd statusline \[--branch <branch>\] \[--json\|--compact-json\]/);
  assert.match(stdout, /sdd subagents run <task_id> \[--agent <agent>\]/);
  assert.match(stdout, /sdd ship close \[--branch <branch>\] \[--json\|--compact-json\]/);
  assert.match(stdout, /sdd doctor \[fast\|deep\]/);
  assert.doesNotMatch(stdout, /sdd artifact|artifacts\//);
  assert.match(stdout, /More help:/);
  assert.match(stdout, /init --branch is legacy starter-doc scaffolding/);
  assert.doesNotMatch(stdout, /sdd plugins list \[--json\]/);
  assert.match(workflow.stdout, /sdd workflow help/);
  assert.match(workflow.stdout, /sdd test batch <batch_id>/);
  assert.match(workflow.stdout, /sdd test wave/);
  assert.match(workflow.stdout, /--compact-json prints bounded one-line JSON/);
  assert.match(advanced.stdout, /sdd advanced help/);
  assert.match(advanced.stdout, /sdd plugins list\|inspect \[--json\]/);
  assert.match(advanced.stdout, /sdd init --branch <branch> creates starter docs/);
  assert.match(advanced.stdout, /sdd progress \[--branch <branch>\] \[--json\|--compact-json\]/);
  assert.match(advanced.stdout, /sdd skill-capabilities import <id> --source project\|user-global\|external/);
  assert.match(advanced.stdout, /Foreground subagents:/);
});


test('CLI help and preflight for side-effect commands do not expose legacy artifact command surface', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-command-lifecycle-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', `${validTaskMarkdown('T1', [])}\n${validTaskMarkdown('T2', []).replace('T1', 'T2').replace('risk: []', 'risk:\n  - security')}`);

    const doHelp = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'do', 'task', 'T1', '--branch', 'feature', '--help'], { cwd: root });
    const doPreflight = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'do', 'task', 'T1', '--branch', 'feature', '--preflight'], { cwd: root }).catch((error: { code: number; stdout: string }) => error) as { code: number; stdout: string };
    const riskyPreflight = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'do', 'task', 'T2', '--branch', 'feature', '--preflight'], { cwd: root }).catch((error: { code: number; stdout: string }) => error) as { code: number; stdout: string };
    const runPreflight = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'create', '--preflight'], { cwd: root });
    const artifactRejected = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'artifact', 'template', '--help'], { cwd: root }).then((result) => ({ code: 0, stdout: result.stdout, stderr: result.stderr })).catch((error: { code: number; stdout: string; stderr: string }) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }));
    const shipHelp = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'ship', '--branch', 'feature', '--help'], { cwd: root });
    const shipPreflight = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'ship', '--branch', 'feature', '--preflight'], { cwd: root });
    const runs = await listRuns(root);

    assert.match(doHelp.stdout, /Usage: sdd do task/);
    assert.match(doHelp.stdout, /--approved/);
    assert.equal(doPreflight.code, 1);
    assert.match(doPreflight.stdout, /SDD command preflight BLOCKED/);
    assert.match(doPreflight.stdout, /Stage-local entry requires an active lifecycle decision created by \/sdd or \/sdd:spec/);
    assert.equal(riskyPreflight.code, 1);
    assert.match(riskyPreflight.stdout, /SDD command preflight BLOCKED/);
    assert.match(riskyPreflight.stdout, /human approval before validation/);
    assert.match(runPreflight.stdout, /command=run create/);
    assert.equal(artifactRejected.code, 2);
    assert.match(artifactRejected.stderr, /Unknown command: artifact template --help/);
    assert.doesNotMatch(`${artifactRejected.stdout}\n${artifactRejected.stderr}`, /Usage: sdd artifact|evidence[\\/]artifacts/);
    assert.match(shipHelp.stdout, /Usage: sdd ship/);
    assert.match(shipPreflight.stdout, /command=ship/);
    assert.equal(runs.length, 0);
    await assert.rejects(readFile(path.join(root, 'specs', 'feature', 'release.md'), 'utf8'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI capabilities list and inspect registry declarations', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-capabilities-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const list = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'capabilities', 'list'], { cwd: root });
    const listJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'capabilities', 'list', '--json'], { cwd: root });
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'capabilities', 'inspect', 'sdd-cli'], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'capabilities', 'inspect', 'sdd-cli', '--json'], { cwd: root });
    const parsedList = JSON.parse(listJson.stdout) as { capabilities: Array<{ id: string }> };
    const parsedInspect = JSON.parse(inspectJson.stdout) as { id: string; forbiddenUses: string[] };

    assert.match(list.stdout, /sdd-cli category=runtime side_effect=command_execution/);
    assert.equal(parsedList.capabilities.some((capability) => capability.id === 'sdd-cli'), true);
    assert.match(inspect.stdout, /Capability sdd-cli/);
    assert.match(inspect.stdout, /forbidden_uses/);
    assert.equal(parsedInspect.id, 'sdd-cli');
    assert.equal(parsedInspect.forbiddenUses.includes('background write orchestration'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI plugins list and inspect loading contract declarations', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-plugins-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const list = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'plugins', 'list'], { cwd: root });
    const listJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'plugins', 'list', '--json'], { cwd: root });
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'plugins', 'inspect', 'sdd-cli-runtime'], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'plugins', 'inspect', 'sdd-cli-runtime', '--json'], { cwd: root });
    const parsedList = JSON.parse(listJson.stdout) as { contracts: Array<{ id: string; capabilityId: string }> };
    const parsedInspect = JSON.parse(inspectJson.stdout) as { id: string; capabilityId: string; forbiddenUses: string[] };

    assert.match(list.stdout, /sdd-cli-runtime capability=sdd-cli entry=cli load_mode=static_manifest/);
    assert.equal(parsedList.contracts.some((contract) => contract.id === 'sdd-cli-runtime' && contract.capabilityId === 'sdd-cli'), true);
    assert.match(inspect.stdout, /Plugin contract sdd-cli-runtime/);
    assert.match(inspect.stdout, /asset_path=dist\/packages\/cli\/src\/main\.js/);
    assert.equal(parsedInspect.id, 'sdd-cli-runtime');
    assert.equal(parsedInspect.capabilityId, 'sdd-cli');
    assert.equal(parsedInspect.forbiddenUses.includes('dynamic plugin execution'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI queue list and inspect derived delegation items', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-queue-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const state = await createRun(root, { runId: 'queue-run-002' });
    const delegation = createDelegationRecord({
      delegationId: 'D-T002-reviewer-001',
      task: 'T002',
      agent: 'reviewer',
      expectedArtifact: 'artifacts/review-T002.md',
      runMode: 'background'
    });
    await writeRunState(root, {
      ...state,
      currentTask: 'T002',
      delegations: { [delegation.delegationId]: delegation }
    });

    const list = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'queue', 'list'], { cwd: root });
    const listJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'queue', 'list', '--json'], { cwd: root });
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'queue', 'inspect', 'queue-run-002:D-T002-reviewer-001'], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'queue', 'inspect', 'queue-run-002:D-T002-reviewer-001', '--json'], { cwd: root });
    const parsedList = JSON.parse(listJson.stdout) as { items: Array<{ id: string; requestedCapabilityId: string }> };
    const parsedInspect = JSON.parse(inspectJson.stdout) as { id: string; taskId: string; requestedCapabilityId: string };

    assert.match(list.stdout, /queue-run-002:D-T002-reviewer-001 task=T002 agent=reviewer status=RUNNING capability=sdd-cli/);
    assert.equal(parsedList.items.some((item) => item.id === 'queue-run-002:D-T002-reviewer-001' && item.requestedCapabilityId === 'sdd-cli'), true);
    assert.match(inspect.stdout, /Queue item queue-run-002:D-T002-reviewer-001/);
    assert.match(inspect.stdout, /dedupe_key=queue-run-002:T002:reviewer/);
    assert.equal(parsedInspect.id, 'queue-run-002:D-T002-reviewer-001');
    assert.equal(parsedInspect.taskId, 'T002');
    assert.equal(parsedInspect.requestedCapabilityId, 'sdd-cli');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI state-machine inspect prints transition contract', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-state-machine-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'state-machine', 'inspect'], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'state-machine', 'inspect', '--json'], { cwd: root });
    const parsed = JSON.parse(inspectJson.stdout) as { version: string; transitions: Array<{ from: string; to: string; event: string }> };

    assert.match(inspect.stdout, /Delegation state machine phase-3\.4-delegation-state-machine-v1/);
    assert.match(inspect.stdout, /RUNNING -> COMPLETED event=delegation_completed/);
    assert.equal(parsed.version, 'phase-3.4-delegation-state-machine-v1');
    assert.equal(parsed.transitions.some((transition) => transition.from === 'RUNNING' && transition.to === 'TIMED_OUT' && transition.event === 'delegation_timeout'), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI workers list and inspect adapter manifests', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-workers-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const list = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'workers', 'list'], { cwd: root });
    const listJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'workers', 'list', '--json'], { cwd: root });
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'workers', 'inspect', 'claude-code-subagent-worker'], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'workers', 'inspect', 'claude-code-subagent-worker', '--json'], { cwd: root });
    const parsedList = JSON.parse(listJson.stdout) as { adapters: Array<{ id: string; pluginContractId: string }> };
    const parsedInspect = JSON.parse(inspectJson.stdout) as { id: string; capabilityId: string; input: { stateMachineVersion: string } };

    assert.match(list.stdout, /claude-code-subagent-worker kind=claude_code_subagent capability=sdd-cli plugin=sdd-cli-runtime/);
    assert.equal(parsedList.adapters.some((adapter) => adapter.id === 'claude-code-subagent-worker' && adapter.pluginContractId === 'sdd-cli-runtime'), true);
    assert.match(inspect.stdout, /Worker adapter claude-code-subagent-worker/);
    assert.match(inspect.stdout, /permission_prompt=Run a Claude Code\/subagent task/);
    assert.equal(parsedInspect.id, 'claude-code-subagent-worker');
    assert.equal(parsedInspect.capabilityId, 'sdd-cli');
    assert.equal(parsedInspect.input.stateMachineVersion, 'phase-3.4-delegation-state-machine-v1');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI isolation inspect renders dry-run decision', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-isolation-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'master', `# Tasks\n\n${taskMarkdownWithFiles('T1', ['packages/core/src/index.ts'], [])}`);

    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'isolation', 'inspect', 'T1', '--branch', 'master', '--capability', 'native-file-edit'], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'isolation', 'inspect', 'T1', '--branch', 'master', '--capability', 'git-local', '--json'], { cwd: root });
    const parsed = JSON.parse(inspectJson.stdout) as { mode: string; capabilitySideEffect: string };

    assert.match(inspect.stdout, /Worktree isolation required for T1/);
    assert.match(inspect.stdout, /safe_concurrency=true capability=native-file-edit side_effect=local_write/);
    assert.equal(parsed.mode, 'none');
    assert.equal(parsed.capabilitySideEffect, 'read_only');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI worktree lifecycle create inspect and remove', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-worktree-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'master', `# Tasks\n\n${taskMarkdownWithFiles('T1', ['packages/core/src/index.ts'], [])}`);
    await initializeGitRepository(root);
    await createRun(root, { runId: 'run-1' });

    const create = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'worktree', 'create', 'run-1', 'T1', '--id', 'wt-run-1-T1'], { cwd: root });
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'worktree', 'inspect', 'run-1', '--json'], { cwd: root });
    const remove = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'worktree', 'remove', 'run-1', 'wt-run-1-T1'], { cwd: root });
    const parsed = JSON.parse(inspect.stdout) as { valid: boolean; records: Array<{ worktreeId: string; status: string }> };

    assert.match(create.stdout, /Worktree created: wt-run-1-T1/);
    assert.equal(parsed.valid, true);
    assert.equal(parsed.records[0]?.worktreeId, 'wt-run-1-T1');
    assert.match(remove.stdout, /Worktree removed: wt-run-1-T1/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});



test('CLI graph inspect renders graph plan', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-graph-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'master', `# Tasks\n\n${graphTaskMarkdown('G1', [], ['src/a.ts'], [])}\n${graphTaskMarkdown('G2', ['G1'], ['src/b.ts'], [])}`);
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option', force: true });

    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'graph', 'inspect'], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'graph', 'inspect', '--json'], { cwd: root });
    const parsed = JSON.parse(inspectJson.stdout) as { valid: boolean; dependencyEdges: Array<{ from: string; to: string }> };
    const parsedHarness = JSON.parse(inspectJson.stdout) as { contract: string; nodes: Array<{ agentFit: string[]; verificationAvailability: string[]; autonomy: string | null; allowedAgents: string[]; requiredArtifacts: string[]; gapState: string | null }> };

    assert.match(inspect.stdout, /Task graph valid for master/);
    assert.match(inspect.stdout, /G1 -> G2/);
    assert.match(inspect.stdout, /contract=phase-5\.3-task-graph-v1/);
    assert.match(inspect.stdout, /agent_fit=none/);
    assert.equal(parsed.valid, true);
    assert.deepEqual(parsed.dependencyEdges, [{ from: 'G1', to: 'G2', type: 'depends_on', files: [] }]);
    assert.equal(parsedHarness.contract, 'phase-5.3-task-graph-v1');
    assert.deepEqual(parsedHarness.nodes[0].agentFit, []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI wave inspect renders wave plan', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-wave-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'master', `# Tasks\n\n${graphTaskMarkdown('W1', [], ['src/a.ts'], [])}\n${graphTaskMarkdown('W2', ['W1'], ['src/b.ts'], [])}`);
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option', force: true });

    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'wave', 'inspect'], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'wave', 'inspect', '--json'], { cwd: root });
    const parsed = JSON.parse(inspectJson.stdout) as { valid: boolean; waves: Array<{ tasks: Array<{ taskId: string }> }> };

    assert.match(inspect.stdout, /Wave plan valid for master/);
    assert.match(inspect.stdout, /wave 1: W1/);
    assert.equal(parsed.valid, true);
    assert.deepEqual(parsed.waves.map((wave) => wave.tasks.map((task) => task.taskId)), [['W1'], ['W2']]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI background run and inspect render executor evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-background-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'master', validTaskMarkdown('B1', []));
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option', force: true });
    await seedLifecycleRiskDecision(root, 'master');

    const run = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'background', 'run', 'B1'], { cwd: root });
    const runJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'background', 'run', 'B1', '--delegation', 'B-B1-cli-001', '--json'], { cwd: root });
    const parsedRun = JSON.parse(runJson.stdout) as { status: string; runId: string; delegationId: string };
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'background', 'inspect', parsedRun.runId], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'background', 'inspect', parsedRun.runId, '--json'], { cwd: root });
    const parsedInspect = JSON.parse(inspectJson.stdout) as { valid: boolean; runningDelegations: number };

    assert.match(run.stdout, /Background executor claimed for B1/);
    assert.equal(parsedRun.status, 'claimed');
    assert.match(inspect.stdout, /Background executor valid/);
    assert.equal(parsedInspect.valid, true);
    assert.equal(parsedInspect.runningDelegations, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI subagents run collects foreground evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-subagents-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  const hostCommand = [
    "const prompt = process.argv[1];",
    "const agent = prompt.match(/^Agent: (.+)$/m)?.[1] ?? 'agent';",
    "const task = prompt.match(/^Task id: (.+)$/m)?.[1] ?? 'TASK';",
    "const artifact = prompt.match(/^Expected result artifact: (.+)$/m)?.[1] ?? 'artifacts/result.md';",
    "const result = '# ' + agent + ' result\\n\\n```sdd-result\\ncontract: sdd-result-v1\\nversion: 1.3.0\\nagent: ' + agent + '\\ntask: ' + task + '\\nstatus: PASS\\nartifacts:\\n  - ' + artifact + '\\n```\\n\\n## Summary\\n' + agent + ' produced a compact digest for the parent main agent.\\n\\n## Key findings\\n- ' + agent + ' completed foreground evidence collection.\\n\\n## Recommendation\\nRead the digest first and inspect the artifact only if more detail is required.\\n\\n## Deep-read triggers\\n- Inspect ' + artifact + ' for full details.\\n';",
    "const evidence = agent === 'validator' ? '\\n```sdd-evidence\\ncontract: sdd-evidence-v1\\nversion: 1.0.0\\ntask: ' + task + '\\nacceptance: AC-1\\nstatus: PASS\\nclaim: Validation proves AC-1.\\nsource_artifact: ' + artifact + '\\nevidence_refs:\\n  - command:npm test\\nprovenance_refs:\\n  - artifact:' + artifact + '\\npolicy_refs:\\n  - acceptance-policy-v1:require-source-evidence\\n```\\n' : '';",
    "process.stdout.write(result + evidence);"
  ].join('\n');
  const env = { ...process.env, SDD_CLAUDE_CODE_COMMAND: process.execPath, SDD_CLAUDE_CODE_ARGS: JSON.stringify(['-e', hostCommand, '{prompt}']) };
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []).replace('packages/core/src/index.ts', 'docs/t1.md'));
    await seedLifecycleRiskDecision(root, 'feature');

    const text = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'subagents', 'run', 'T1', '--branch', 'feature', '--agent', 'reviewer', '--agent', 'validator'], { cwd: root, env });
    const json = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'subagents', 'run', 'T1', '--branch', 'feature', '--agent', 'reviewer', '--agent', 'validator', '--compact-json'], { cwd: root, env });
    const parsed = JSON.parse(json.stdout) as { status: string; summaryRefs: unknown[]; doNotReadUnlessNeededRefs: unknown[]; agents: Array<{ agent: string; status: string; artifactPath: string | null; digest?: { summary: string; keyFindings: string[] } }> };

    assert.match(text.stdout, /Foreground subagents completed for T1/);
    assert.match(text.stdout, /non-authoritative evidence only/);
    assert.match(text.stdout, /summary_refs=2 deep_read_refs=2/);
    assert.match(text.stdout, /digest=.*compact digest/);
    assert.match(text.stdout, /deep_read=\.sdd\/runs\/feature\/do\//);
    assert.equal(parsed.status, 'completed');
    assert.deepEqual(parsed.agents.map((agent) => `${agent.agent}:${agent.status}`), ['reviewer:completed', 'validator:completed']);
    assert.equal(parsed.agents.every((agent) => agent.artifactPath?.startsWith('.sdd/runs/feature/do/')), true);
    assert.equal(parsed.summaryRefs.length, 2);
    assert.equal(parsed.doNotReadUnlessNeededRefs.length, 2);
    assert.equal(parsed.agents.every((agent) => agent.digest?.summary.includes('compact digest')), true);
    assert.equal(parsed.agents.every((agent) => agent.digest?.keyFindings.length), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI worker-runtime claim status heartbeat and inspect render resident evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-resident-worker-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'master', validTaskMarkdown('B1', []));
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option', force: true });
    await seedLifecycleRiskDecision(root, 'master');

    const claim = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'worker-runtime', 'claim', 'B1', '--runtime', 'R-B1-cli', '--lease-seconds', '60', '--json'], { cwd: root });
    const parsedClaim = JSON.parse(claim.stdout) as { status: string; runId: string; runtimeId: string };
    const status = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'worker-runtime', 'status', '--run', parsedClaim.runId], { cwd: root });
    const heartbeat = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'worker-runtime', 'heartbeat', 'R-B1-cli', '--run', parsedClaim.runId], { cwd: root });
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'worker-runtime', 'inspect', 'R-B1-cli', '--run', parsedClaim.runId], { cwd: root });
    const runInspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'inspect', parsedClaim.runId], { cwd: root });
    const projectStatus = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'master'], { cwd: root });

    assert.equal(parsedClaim.status, 'claimed');
    assert.equal(parsedClaim.runtimeId, 'R-B1-cli');
    assert.match(status.stdout, /Resident worker runtimes/);
    assert.match(status.stdout, /R-B1-cli claimed/);
    assert.match(heartbeat.stdout, /Resident worker runtime active: R-B1-cli/);
    assert.match(inspect.stdout, /Resident worker runtime active: R-B1-cli/);
    assert.match(runInspect.stdout, /worker_runtimes=1/);
    assert.match(projectStatus.stdout, /worker_runtimes=1 stale_worker_runtimes=0/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI wave run and executor inspect render wave execution evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-wave-executor-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'master', `# Tasks\n\n${graphTaskMarkdown('WX1', [], ['src/a.ts'], [])}`);
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option', force: true });
    await seedLifecycleRiskDecision(root, 'master');
    const run = await createRun(root, { runId: 'run-1' });
    const jsonRun = await createRun(root, { runId: 'run-json' });
    await bindTestRunState(root, run.runId, 'master', 'WX1');
    await bindTestRunState(root, jsonRun.runId, 'master', 'WX1');
    await writeArtifact(root, run.runId, 'implementer-WX1.md', validResultArtifact('implementer', 'WX1', 'PASS', 'artifacts/implementer-WX1.md'));
    await writeArtifact(root, jsonRun.runId, 'implementer-WX1.md', validResultArtifact('implementer', 'WX1', 'PASS', 'artifacts/implementer-WX1.md'));
    const waveRun = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'wave', 'run', '--run', run.runId, '--artifact', 'WX1:artifacts/implementer-WX1.md'], { cwd: root });
    const waveRunJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'wave', 'run', '--run', 'run-json', '--artifact', 'WX1:artifacts/implementer-WX1.md', '--json'], { cwd: root });
    const parsedRun = JSON.parse(waveRunJson.stdout) as { status: string; runId: string };
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'wave', 'executor', parsedRun.runId], { cwd: root });
    const inspectJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'wave', 'executor', parsedRun.runId, '--json'], { cwd: root });
    const parsedInspect = JSON.parse(inspectJson.stdout) as { valid: boolean; waveEvents: unknown[] };

    assert.match(waveRun.stdout, /Wave executor completed for master/);
    assert.equal(parsedRun.status, 'completed');
    assert.match(inspect.stdout, /Wave executor valid/);
    assert.equal(parsedInspect.valid, true);
    assert.equal(parsedInspect.waveEvents.length > 0, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI run index rebuild inspect and query render derived evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-run-index-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const run = await createRun(root, { runId: 'run-cli' });
    await writeRunState(root, { ...run, status: 'completed', currentTask: 'T1', tasks: { T1: { status: 'completed' } } });

    const rebuild = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'index', 'rebuild'], { cwd: root });
    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'index', 'inspect'], { cwd: root });
    const queryJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'index', 'query', '--task', 'T1', '--json'], { cwd: root });
    const parsed = JSON.parse(queryJson.stdout) as { runs: Array<{ runId: string }>; tasks: Array<{ taskId: string }> };

    assert.match(rebuild.stdout, /Local run index phase-3.13-local-run-index-v1/);
    assert.match(inspect.stdout, /Local run index valid/);
    assert.deepEqual(parsed.runs.map((entry) => entry.runId), ['run-cli']);
    assert.deepEqual(parsed.tasks.map((entry) => entry.taskId), ['T1']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});



test('CLI compact JSON supports instructions and run-index without legacy artifact validation surface', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-compact-json-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  const parseCompactJson = <T>(stdout: string): T => {
    const trimmed = stdout.trim();
    assert.equal(trimmed.includes('\n'), false);
    return JSON.parse(trimmed) as T;
  };
  try {
    await initProject(root);
    await execFileAsync('git', ['init'], { cwd: root });
    await execFileAsync('git', ['checkout', '-b', 'feature'], { cwd: root });
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option' });
    const state = await createRun(root, { runId: 'compact-run' });
    await bindTestRunState(root, state.runId, 'feature', 'T1');

    const instructions = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'instructions', 'overview', '--compact-json'], { cwd: root });
    const rebuild = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'index', 'rebuild', '--compact-json'], { cwd: root });
    const statusline = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'statusline', '--branch', 'feature', '--compact-json'], { cwd: root }).catch((error: { stdout: string }) => error);
    const ship = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'ship', '--branch', 'feature', '--dry-run', '--compact-json'], { cwd: root }).catch((error: { stdout: string }) => error);
    const doctorFast = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'doctor', 'fast', '--branch', 'feature'], { cwd: root }).catch((error: { stdout: string }) => error);
    const doctorRecover = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'doctor', 'recover', '--branch', 'feature'], { cwd: root }).catch((error: { stdout: string }) => error);
    const status = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'feature', '--compact-json'], { cwd: root });
    const runInspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'inspect', state.runId, '--compact-json'], { cwd: root });

    assert.equal(parseCompactJson<{ action: string }>(instructions.stdout).action, 'overview');
    assert.equal(parseCompactJson<{ contract: string }>(rebuild.stdout).contract, 'phase-3.13-local-run-index-v1');
    assert.doesNotMatch(instructions.stdout, /sync-back|sync_back/);
    assert.equal(parseCompactJson<{ contract: string; branch: string }>(statusline.stdout).contract, 'sdd-statusline-projection-v1');
    assert.equal(parseCompactJson<{ contract: string; branch: string; dryRun: boolean; releasePath: string }>(ship.stdout).contract, 'sdd-ship-readiness-v1');
    assert.equal(parseCompactJson<{ dryRun: boolean; releasePath: string }>(ship.stdout).dryRun, true);
    assert.match(parseCompactJson<{ releasePath: string }>(ship.stdout).releasePath, /specs[\\/]feature[\\/]release\.md/);
    assert.match(doctorFast.stdout, /SDD doctor/);
    assert.match(doctorFast.stdout, /Why:/);
    assert.match(doctorRecover.stdout, /Next:/);
    assert.equal(parseCompactJson<{ contract: string; branch: string; counts: { latestEligibleRunsByTask: number } }>(status.stdout).contract, 'sdd-project-status-summary-v1');
    const parsedInspect = parseCompactJson<{ contract: string; runId: string; counts: { events: number }; state?: unknown; events?: unknown }>(runInspect.stdout);
    assert.equal(parsedInspect.contract, 'sdd-run-inspection-summary-v1');
    assert.equal(parsedInspect.runId, state.runId);
    assert.equal(parsedInspect.state, undefined);
    assert.equal(parsedInspect.events, undefined);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI exposes context build and evidence summary compact JSON', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-context-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  const parseCompactJson = <T>(stdout: string): T => {
    const trimmed = stdout.trim();
    assert.equal(trimmed.includes('\n'), false);
    return JSON.parse(trimmed) as T;
  };
  try {
    await initProject(root);
    await writeBranchDocs(root, 'master', contextBuildTaskMarkdown('T1'));
    const state = await createRun(root, { runId: 'context-cli-run' });
    await bindTestRunState(root, state.runId, 'master', 'T1');
    await writeArtifact(root, state.runId, 'validation-T1.md', `${validResultArtifact('validator', 'T1', 'PASS', 'artifacts/validation-T1.md')}${validTrustEvidence('T1', 'AC-1', 'artifacts/validation-T1.md')}`);

    const contextBuild = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'context', 'build', '--task', 'T1', '--branch', 'master', '--mode', 'verify', '--agent', 'validator', '--compact-json'], { cwd: root });
    const evidenceSummary = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'evidence', 'summary', state.runId, '--task', 'T1', '--compact-json'], { cwd: root });

    assert.equal(parseCompactJson<{ contract: string; authoritative: boolean; usableForPass: boolean }>(contextBuild.stdout).contract, 'sdd-context-package-v1');
    const summary = parseCompactJson<{ contract: string; authoritative: boolean; usableForPass: boolean }>(evidenceSummary.stdout);
    assert.equal(summary.contract, 'sdd-evidence-summary-v1');
    assert.equal(summary.authoritative, false);
    assert.equal(summary.usableForPass, false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});



test('CLI governance inspect and evaluate render policy evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-governance-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);

    const inspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'governance', 'inspect'], { cwd: root });
    const evaluateJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'governance', 'evaluate', 'background_executor', '--json'], { cwd: root });
    const parsed = JSON.parse(evaluateJson.stdout) as { version: string; status: string; allowed: boolean };

    assert.match(inspect.stdout, /Governance policy phase-3.14-governance-policy-v1/);
    assert.equal(parsed.version, 'phase-3.14-governance-policy-v1');
    assert.equal(parsed.status, 'allow');
    assert.equal(parsed.allowed, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});











test('CLI rejects legacy artifact command surface', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-legacy-artifact-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const template = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'artifact', 'template'], { cwd: root })
      .then((result) => ({ code: 0, stdout: result.stdout, stderr: result.stderr }))
      .catch((error: { code: number; stdout: string; stderr: string }) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }));
    const validate = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'artifact', 'validate'], { cwd: root })
      .then((result) => ({ code: 0, stdout: result.stdout, stderr: result.stderr }))
      .catch((error: { code: number; stdout: string; stderr: string }) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }));

    assert.equal(template.code, 2);
    assert.equal(validate.code, 2);
    assert.match(template.stderr, /Unknown command: artifact template/);
    assert.match(validate.stderr, /Unknown command: artifact validate/);
    assert.doesNotMatch(`${template.stdout}\n${template.stderr}\n${validate.stdout}\n${validate.stderr}`, /Usage: sdd artifact|evidence[\\/]artifacts/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});




test('CLI version compact JSON reports package identity', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-version-identity-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, '--version', '--compact-json'], { cwd: root });
    const identity = JSON.parse(result.stdout) as { version?: string; cliEntryPath?: string; packageJsonPath?: string | null };

    assert.equal(identity.version, '0.4.2');
    assert.match(identity.cliEntryPath ?? '', /packages[\\/]cli[\\/]src[\\/]main\.ts$/);
    assert.match(identity.packageJsonPath ?? '', /package\.json$/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI lifecycle decide extracts from text and file', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-lifecycle-risk-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  const riskText = '三线程状态流转，并发更新，SQL 拼接，数据一致性风险';
  try {
    await initProject(root);
    const riskFile = path.join(root, 'risk.txt');
    await writeFile(riskFile, riskText);
    const fromText = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'lifecycle', 'decide', '--from-text', riskText], { cwd: root });
    const fromFileJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'lifecycle', 'decide', '--from-file', riskFile, '--json'], { cwd: root });
    const branchJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'lifecycle', 'decide', '--from-text', riskText, '--branch', 'feature', '--json'], { cwd: root });
    const rejected = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'lifecycle', 'decide', '--from-text', riskText, '--from-file', riskFile], { cwd: root }).catch((error: { code: number; stderr: string }) => error) as { code: number; stderr: string };
    const parsed = JSON.parse(fromFileJson.stdout) as { riskExtraction: { source: string }; record: { decision: { profile: string; hard_gate_hits: string[] } }; autonomyCeiling: string };
    const parsedBranch = JSON.parse(branchJson.stdout) as { lifecycleAuthorityProjection: { lifecycleRouteProjection: { status: string; canonicalCommand: string | null }; stageWorkOrderProjectionCount: number }; lifecycleRiskProjection: { status: string } | null };
    const statusJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'feature', '--compact-json'], { cwd: root });
    const parsedStatus = JSON.parse(statusJson.stdout) as { nextIntent: { stage: string; canonicalCommand: string } };

    assert.match(fromText.stdout, /Lifecycle Risk Gate/);
    assert.match(fromText.stdout, /source=from_text/);
    assert.match(fromText.stdout, /Lifecycle decision/);
    assert.match(fromText.stdout, /Lifecycle checkpoint is required/);
    assert.match(fromText.stdout, /Why:/);
    assert.match(fromText.stdout, /Next:/);
    assert.equal(parsed.riskExtraction.source, 'from_file');
    assert.equal(parsed.record.decision.profile, 'full');
    assert.equal(parsed.autonomyCeiling, 'full_sdd_with_checkpoint');
    assert.equal(parsedBranch.lifecycleAuthorityProjection.lifecycleRouteProjection.status, 'ready');
    assert.equal(parsedBranch.lifecycleAuthorityProjection.lifecycleRouteProjection.canonicalCommand, 'sdd spec --branch feature --json');
    assert.equal(parsedBranch.lifecycleAuthorityProjection.stageWorkOrderProjectionCount, 8);
    assert.equal(parsedStatus.nextIntent.stage, 'spec');
    assert.equal(parsedStatus.nextIntent.canonicalCommand, 'sdd spec --branch feature --json');
    assert.equal(rejected.code, 2);
    assert.match(rejected.stderr, /only one of --from-text or --from-file/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI lifecycle decide with branch refreshes stage-local risk projection', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-lifecycle-branch-refresh-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    await writeVerifyContract(root, { branch: 'feature', branchSource: 'cli_option', force: true });
    const staleModel = await parseSddBranch(root, 'feature');
    await recordLifecycleRiskDecisionProjection(root, evaluateLifecycleRiskDecisionForModel('feature', staleModel));
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []).replace('packages/core/src/index.ts', 'src/refreshed.ts'));

    const lifecycle = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'lifecycle', 'decide', '--branch', 'feature', '--from-file', path.join(root, 'specs', 'feature', 'tasks.md'), '--json'], { cwd: root });
    const parsedLifecycle = JSON.parse(lifecycle.stdout) as { lifecycleRiskProjection: { id: string; status: string } | null };
    const routed = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'do', 'task', 'T1', '--branch', 'feature', '--approved', '--json'], { cwd: root })
      .then((success) => ({ code: 0, stdout: success.stdout }))
      .catch((error: { code: number; stdout: string }) => ({ code: error.code, stdout: error.stdout }));

    assert.ok(parsedLifecycle.lifecycleRiskProjection?.id);
    assert.doesNotMatch(routed.stdout, /requires a refreshed lifecycle decision|active projection is stale/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});










test('CLI ship exits non-zero when readiness is blocked', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-cli-ship-blocked-'));
  try {
    await initProject(root);
    await rm(path.join(root, 'specs', 'master', 'verify.md'), { force: true });
    const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
    const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;

    const blocked = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'ship', '--branch', 'master', '--dry-run', '--compact-json'], { cwd: root })
      .catch((error: { code: number; stdout: string }) => error) as { code: number; stdout: string };
    const parsed = JSON.parse(blocked.stdout) as { status: string; checks: Array<{ name: string; status: string; nextAction?: string }>; nextActions: string[] };

    assert.equal(blocked.code, 1);
    assert.equal(parsed.status, 'BLOCKED');
    const documentsCheck = parsed.checks.find((check) => check.name === 'documents');
    assert.equal(documentsCheck?.status, 'BLOCKED');
    assert.match(documentsCheck?.nextAction ?? '', /sdd spec/);
    assert.match(documentsCheck?.nextAction ?? '', /sdd plan/);
    assert.match(documentsCheck?.nextAction ?? '', /sdd tasks/);
    assert.doesNotMatch(parsed.nextActions.join('\n'), /--scaffold-docs|init --branch/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test('CLI doctor honors explicit branch for document-chain scope', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-doctor-branch-'));
  try {
    await initProject(root);
    await writeVerifyContract(root, { branch: 'master', branchSource: 'cli_option' });
    await execFileAsync('git', ['init'], { cwd: root });
    await execFileAsync('git', ['checkout', '-b', 'other'], { cwd: root });
    const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
    const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;

    const cli = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'doctor', '--latest-only', '--branch', 'master', '--compact-json'], { cwd: root })
      .catch((error: { code: number; stdout: string }) => ({ stdout: error.stdout }));
    const parsed = JSON.parse(cli.stdout) as { checks: Array<{ check: string; message: string }> };

    assert.equal(parsed.checks.some((check) => /Document chain skipped for other/.test(check.message)), false);
    assert.equal(parsed.checks.some((check) => check.check.startsWith('document_chain')), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI init bootstraps skill import and update re-imports without duplicates', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-cli-skill-import-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  const importArgs = [
    '--import-skill', 'user.skill.cli_ui_ux',
    '--source', 'user-global',
    '--source-ref', 'C:\\Users\\inshn\\.claude\\skills\\ui-ux-pro-max\\SKILL.md',
    '--domain', 'ui_ux',
    '--stage', 'spec',
    '--evidence', 'design_context',
    '--json'
  ];
  try {
    const init = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'init', ...importArgs], { cwd: root });
    const parsedInit = JSON.parse(init.stdout) as { skillImports: Array<{ status: string; written: boolean; capabilityId: string }> };

    assert.equal(parsedInit.skillImports[0]?.capabilityId, 'user.skill.cli_ui_ux');
    assert.equal(parsedInit.skillImports[0]?.status, 'created');
    assert.equal(parsedInit.skillImports[0]?.written, true);

    const update = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'update', ...importArgs], { cwd: root });
    const parsedUpdate = JSON.parse(update.stdout) as { command: string; skillImports: Array<{ status: string; written: boolean; capabilityId: string }> };

    assert.equal(parsedUpdate.command, 'update');
    assert.equal(parsedUpdate.skillImports[0]?.capabilityId, 'user.skill.cli_ui_ux');
    assert.equal(parsedUpdate.skillImports[0]?.status, 'unchanged');
    assert.equal(parsedUpdate.skillImports[0]?.written, false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});









async function writeAcceptedSpecStageArtifacts(root: string, branch: string, specHash: string, workOrderId: string): Promise<void> {
  const dir = path.join(root, '.sdd', 'runs', branch, 'spec');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'spec-collaboration-contract-v1.md'), specCollaborationContractArtifact(branch, workOrderId), 'utf8');
  await writeFile(path.join(dir, 'scout.md'), specScoutArtifact(branch), 'utf8');
  const review = specReviewArtifact(branch, specHash);
  const reviewHash = hashTestDocument(review);
  await writeFile(path.join(dir, 'spec-review-v1.md'), review, 'utf8');
  await writeFile(path.join(dir, 'spec-manager-v1.md'), specManagerArtifact(branch, specHash, reviewHash), 'utf8');
}

function specCollaborationContractArtifact(branch: string, workOrderId: string): string {
  return `---
contract: sdd-stage-collaboration-contract-v1
branch: ${branch}
stage: spec
kind: stage_collaboration_contract
producer: spec-manager
workOrderId: ${workOrderId}
selectedAgents:
  - scout
  - spec-drafter
  - spec-reviewer
selectedSkills:
  - cap.norm_discovery
  - cap.uncertainty_resolution
selectedMaterialPacks:
  - project-norms
  - uncertainty-map
evidenceContracts:
  - sdd-spec-scout-artifact-v1
  - sdd-spec-review-artifact-v1
  - sdd-spec-manager-artifact-v1
checkpointPlan:
  - scout_context
  - review_before_closure
writableRefs:
  - specs/${branch}/spec.md
  - .sdd/runs/${branch}/spec/scout.md
  - .sdd/runs/${branch}/spec/spec-review-v1.md
  - .sdd/runs/${branch}/spec/spec-manager-v1.md
authorityAttempts: []
maxReworkAttempts: 2
allowAutoWithinStage: true
allowAutoNextStage: false
authorityCeiling: proposal_input
---

# Spec Collaboration Contract

Spec-manager selected the spec-stage team and evidence strategy within runtime constraints.
`;
}

function specScoutArtifact(branch: string): string {
  return `---
contract: sdd-spec-scout-artifact-v1
branch: ${branch}
stage: spec
kind: scout_context
producer: scout
---

# Scout Context

The scout captured project norms and constraints for the spec drafter and reviewer.
`;
}

function specReviewArtifact(branch: string, specHash: string): string {
  return `---
contract: sdd-spec-review-artifact-v1
branch: ${branch}
stage: spec
kind: spec_review
producer: spec-reviewer
targetRef: specs/${branch}/spec.md
targetHash: ${specHash}
verdict: approved
findingCount: 0
blockingCount: 0
---

# Spec Review

Verdict: approved.
`;
}

function specManagerArtifact(branch: string, specHash: string, reviewHash: string): string {
  return `---
contract: sdd-spec-manager-artifact-v1
branch: ${branch}
stage: spec
kind: manager_closure_request
producer: spec-manager
targetRef: specs/${branch}/spec.md
targetHash: ${specHash}
reviewRef: .sdd/runs/${branch}/spec/spec-review-v1.md
reviewHash: ${reviewHash}
recommendation: close_stage
---

# Spec Manager Coordination

Recommendation: close_stage.
`;
}


async function initializeGitRepository(root: string): Promise<void> {
  await execFileAsync('git', ['-C', root, 'init']);
  await execFileAsync('git', ['-C', root, 'add', '.']);
  await execFileAsync('git', ['-C', root, '-c', 'user.name=sdd-test', '-c', 'user.email=sdd-test@example.com', 'commit', '--allow-empty', '-m', 'init']);
}

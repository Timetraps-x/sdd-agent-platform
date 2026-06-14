import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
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


import { applyAiToolEntries, checkAiToolEntryDrift, projectAiToolEntries } from '@sdd-agent-platform/core/ai-tools';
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
import { recordWorkflowHandoffProjection, type WorkflowHandoff } from '@sdd-agent-platform/core/stage-runtime';
import { getRuntimeStorePath } from '@sdd-agent-platform/core/runtime-paths';
import { readTaskDependencyGraphProjection } from '@sdd-agent-platform/core/task-execution-contract';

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

async function seedLifecycleRiskDecision(projectRoot: string, branch: string, activeStage?: Parameters<typeof recordLifecycleGraphBundle>[2] extends { activeStage?: infer T } ? T : never): Promise<void> {
  const model = await parseSddBranch(projectRoot, branch);
  const decision = evaluateLifecycleRiskDecisionForModel(branch, model);
  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordLifecycleGraphBundle(projectRoot, decision, activeStage ? { activeStage } : undefined);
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
    assert.doesNotMatch(status.stdout, /full_stage_chain/);
    assert.equal(parsedSummary.contract, 'sdd-project-status-summary-v1');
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

    assert.match(status.stdout, /next_intent .*stage=tasks/);
    assert.match(status.stdout, /next sdd tasks gaps --branch master/);
    assert.doesNotMatch(status.stdout, /next \/sdd:/);
    assert.equal(parsed.nextIntent.canonicalCommand, 'sdd tasks gaps --branch master');
    assert.equal(parsed.nextIntent.commandSemantics, 'inspection_navigation');
    assert.deepEqual(parsed.nextIntent.hostProjections.map((projection) => `${projection.host}:${projection.status}`), ['claude_code:active', 'codex:future', 'opencode:active']);
    assert.equal(parsed.nextIntent.hostProjections.find((projection) => projection.host === 'claude_code')?.entry, '/sdd:tasks gaps --branch master');
    assert.equal(parsed.nextIntent.hostProjections.find((projection) => projection.host === 'codex')?.entry, null);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI stage entries and instructions share projection handoff for spec plan and tasks', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-stage-entry-parity-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await execFileAsync('git', ['init', '--initial-branch', 'main'], { cwd: root });
    await mkdir(path.join(root, 'specs', 'dev'), { recursive: true });
    await writeFile(path.join(root, 'specs', 'dev', 'spec.md'), validSpecMarkdown(), 'utf8');
    await writeFile(path.join(root, 'specs', 'dev', 'plan.md'), validPlanMarkdown(), 'utf8');
    await writeFile(path.join(root, 'specs', 'dev', 'tasks.md'), validTasksMarkdown(), 'utf8');

    for (const stage of ['spec', 'plan', 'tasks'] as const) {
      await seedLifecycleRiskDecision(root, 'dev', stage);
      const entry = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, stage, '--branch', 'dev', '--compact-json'], { cwd: root });
      const instructions = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'instructions', stage, '--branch', 'dev', '--compact-json'], { cwd: root });
      const parsedEntry = JSON.parse(entry.stdout) as StageEntryParityPayload;
      const parsedInstructions = JSON.parse(instructions.stdout) as StageEntryParityPayload;
      const handoffKey = `${stage}StageWorkOrderHandoff` as keyof StageEntryParityPayload;

      assert.equal(parsedEntry.action, stage);
      assert.equal(parsedInstructions.action, stage);
      assert.equal(parsedEntry.context.branch, 'dev');
      assert.equal(parsedInstructions.context.branch, 'dev');
      assert.equal(parsedEntry.projectionRender.branch, 'dev');
      assert.equal(parsedInstructions.projectionRender.branch, 'dev');
      assert.equal(parsedEntry.runtimeAuthority.nextStage, stage);
      assert.equal(parsedInstructions.runtimeAuthority.nextStage, stage);
      assert.equal(parsedEntry.runtimeAuthority.canonicalCommand, parsedInstructions.runtimeAuthority.canonicalCommand);
      assert.equal(parsedEntry[handoffKey]?.contract, `sdd-${stage}-stage-work-order-handoff-v1`);
      assert.equal(parsedInstructions[handoffKey]?.contract, `sdd-${stage}-stage-work-order-handoff-v1`);
      assert.equal(parsedEntry[handoffKey]?.workOrderRef.ref, parsedInstructions[handoffKey]?.workOrderRef.ref);
      assert.match(parsedEntry[handoffKey]?.workOrderRef.ref ?? '', /phase9_stage_work_order_projection:dev/);
      assert.doesNotMatch(`${entry.stdout}\n${instructions.stdout}`, /\"branch\":\"master\"|\"branch\": \"master\"/);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

type StageEntryParityPayload = {
  action: 'spec' | 'plan' | 'tasks';
  context: { branch: string };
  projectionRender: { branch: string };
  runtimeAuthority: { nextStage: string | null; canonicalCommand: string | null };
  specStageWorkOrderHandoff?: { contract: string; workOrderRef: { ref: string } } | null;
  planStageWorkOrderHandoff?: { contract: string; workOrderRef: { ref: string } } | null;
  tasksStageWorkOrderHandoff?: { contract: string; workOrderRef: { ref: string } } | null;
};

test.skip('CLI stage close routes before legacy stage commands and avoids legacy artifact refs', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-stage-close-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await execFileAsync('git', ['init', '--initial-branch', 'main'], { cwd: root });
    const specEntry = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'spec', '--branch', 'dev', '--compact-json'], { cwd: root });
    const specInstructions = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'instructions', 'spec', '--branch', 'dev', '--compact-json'], { cwd: root });
    const planEntry = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'plan', '--branch', 'dev', '--compact-json'], { cwd: root });
    const parsedSpecEntry = JSON.parse(specEntry.stdout) as { action: string; requiredCommands: string[]; context: { branch: string; partition: string; rawBranch: string; branchSource: string; specDir: string; workingTreeMatched: boolean | null }; specStageWorkOrderHandoff: { contract: string; handoffTo: string; stage: string; workOrderRef: { ref: string }; requiredOutputKinds: string[] } | null };
    const parsedPlanEntry = JSON.parse(planEntry.stdout) as { action: string; requiredCommands: string[]; context: { branch: string; partition: string; rawBranch: string; branchSource: string; specDir: string; workingTreeMatched: boolean | null } };
    const parsedSpecInstructions = JSON.parse(specInstructions.stdout) as { specStageWorkOrderHandoff: { contract: string; handoffTo: string; stage: string; workOrderRef: { ref: string }; requiredOutputKinds: string[] } | null };

    assert.equal(parsedSpecEntry.action, 'spec');
    assert.equal(parsedSpecEntry.context.branch, 'dev');
    assert.equal(parsedSpecEntry.context.partition, 'dev');
    assert.equal(parsedSpecEntry.context.rawBranch, 'dev');
    assert.equal(parsedSpecEntry.context.branchSource, 'cli_option');
    assert.equal(parsedSpecEntry.context.specDir, 'specs/dev');
    assert.equal(parsedSpecEntry.context.workingTreeMatched, false);
    assert.equal(parsedSpecEntry.specStageWorkOrderHandoff?.contract, 'sdd-spec-stage-work-order-handoff-v1');
    assert.equal(parsedSpecEntry.specStageWorkOrderHandoff?.handoffTo, 'spec-manager');
    assert.equal(parsedSpecEntry.specStageWorkOrderHandoff?.stage, 'spec');
    assert.match(parsedSpecEntry.specStageWorkOrderHandoff?.workOrderRef.ref ?? '', /phase9_stage_work_order_projection:dev/);
    assert.equal(parsedSpecInstructions.specStageWorkOrderHandoff?.handoffTo, 'spec-manager');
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

    const testHelp = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'test', 'close', '--help'], { cwd: root })
      .then((result) => ({ code: 0, stdout: result.stdout, stderr: result.stderr }))
      .catch((error: { code: number; stdout: string; stderr: string }) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }));
    const executeHelp = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'execute', 'close', '--help'], { cwd: root });
    const removedSyncBack = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'sync-back', 'close', '--help'], { cwd: root })
      .then((result) => ({ code: 0, stdout: result.stdout, stderr: result.stderr }))
      .catch((error: { code: number; stdout: string; stderr: string }) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }));
    const shipHelp = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'ship', 'close', '--help'], { cwd: root });

    assert.equal(testHelp.code, 2);
    assert.match(testHelp.stderr, /Unknown command: test close --help/);
    assert.equal(testHelp.stdout.includes('Usage:'), false);
    assert.match(executeHelp.stdout, /Usage: sdd execute close/);
    assert.equal(removedSyncBack.code, 2);
    assert.match(removedSyncBack.stderr, /Unknown command: sync-back close --help/);
    assert.doesNotMatch(`${removedSyncBack.stdout}\n${removedSyncBack.stderr}`, /Usage: sdd sync-back/);
    assert.match(shipHelp.stdout, /Usage: sdd ship close/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test.skip('CLI tasks close accepts final tasks document and advances to execute handoff', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-tasks-close-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await mkdir(path.join(root, 'specs', 'dev'), { recursive: true });
    await writeFile(path.join(root, 'specs', 'dev', 'spec.md'), validSpecMarkdown(), 'utf8');
    await writeFile(path.join(root, 'specs', 'dev', 'plan.md'), validPlanMarkdown(), 'utf8');
    await writeFile(path.join(root, 'specs', 'dev', 'tasks.md'), validTasksMarkdown(), 'utf8');
    await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'lifecycle', 'decide', '--from-text', 'Update state-machine database API contract with concurrency risk', '--branch', 'dev', '--json'], { cwd: root });

    const runClose = async (stage: string) => execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, stage, 'close', '--branch', 'dev', '--json'], { cwd: root })
      .catch((error: { stdout?: string; stderr?: string }) => assert.fail(error.stdout || error.stderr || `${stage} close failed`));
    const specClose = await runClose('spec');
    const planClose = await runClose('plan');
    const tasksClose = await runClose('tasks');
    const parsedSpec = JSON.parse(specClose.stdout) as { acceptedRef: { ref: string } | null; registeredArtifactRefs: string[]; registeredCollaborationContracts: unknown[]; handoff: { toStage: string } | null };
    const parsedPlan = JSON.parse(planClose.stdout) as { acceptedRef: { ref: string } | null; registeredArtifactRefs: string[]; registeredCollaborationContracts: unknown[]; handoff: { toStage: string } | null };
    const parsedTasks = JSON.parse(tasksClose.stdout) as { acceptedRef: { ref: string } | null; registeredArtifactRefs: string[]; registeredCollaborationContracts: unknown[]; handoff: { toStage: string } | null };

    assert.equal(parsedSpec.acceptedRef?.ref, 'specs/dev/spec.md');
    assert.equal(parsedSpec.handoff?.toStage, 'plan');
    assert.equal(parsedPlan.acceptedRef?.ref, 'specs/dev/plan.md');
    assert.equal(parsedPlan.handoff?.toStage, 'tasks');
    assert.equal(parsedTasks.acceptedRef?.ref, 'specs/dev/tasks.md');
    assert.equal(parsedTasks.handoff?.toStage, 'execute');
    assert.deepEqual(parsedTasks.registeredArtifactRefs, []);
    assert.deepEqual(parsedTasks.registeredCollaborationContracts, []);
    assert.doesNotMatch(tasksClose.stdout, /(?<!\.sdd[\\/])runs[\\/]|evidence[\\/]artifacts|artifacts[\\/]/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test.skip('CLI spec close advances active lifecycle graph to plan handoff', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-spec-close-advances-graph-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'dev', validTaskMarkdown('T1', []));
    await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'lifecycle', 'decide', '--from-text', 'Update state-machine database API contract with concurrency risk', '--branch', 'dev', '--json'], { cwd: root });
    const specEntry = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'spec', '--branch', 'dev', '--compact-json'], { cwd: root });
    const parsedSpecEntry = JSON.parse(specEntry.stdout) as { runtimeAuthority: { workOrders: Array<{ stage: string; workOrderId: string }> } };
    assert.equal(typeof parsedSpecEntry.runtimeAuthority.workOrders.find((workOrder) => workOrder.stage === 'spec')?.workOrderId, 'string');
    const specContent = validSpecMarkdown();
    await writeFile(path.join(root, 'specs', 'dev', 'spec.md'), specContent, 'utf8');
    const specHash = hashTestDocument(specContent);

    const specClose = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'spec', 'close', '--branch', 'dev', '--json'], { cwd: root });
    const parsedSpecClose = JSON.parse(specClose.stdout) as { stageDecision: { status: string }; acceptedRef: { ref: string; hash?: string } | null; acceptedHash: string | null; registeredArtifactRefs: unknown[]; registeredCollaborationContracts: unknown[]; handoff: { fromStage: string; toStage: string; status: string } | null; kernelDecision: { decisionPointId: string | null; status: string; adapterKind: string; kernelKind: string; stateWrites: Array<{ kind: string; ref: string }> } };
    assert.equal(typeof parsedSpecClose.kernelDecision.decisionPointId, 'string');
    assert.equal(parsedSpecClose.kernelDecision.adapterKind, 'close_stage');
    assert.equal(parsedSpecClose.kernelDecision.kernelKind, 'CloseStage');
    assert.equal(parsedSpecClose.kernelDecision.status, 'proceed');
    assert.equal(parsedSpecClose.kernelDecision.stateWrites.some((ref) => ref.ref.includes('sdd_accepted_evidence_selection_v1')), true);
    assert.equal(parsedSpecClose.stageDecision.status, 'completed');
    assert.equal(parsedSpecClose.acceptedRef?.ref, 'specs/dev/spec.md');
    assert.equal(parsedSpecClose.acceptedRef?.hash, specHash);
    assert.equal(parsedSpecClose.acceptedHash, specHash);
    assert.equal(parsedSpecClose.registeredArtifactRefs.length, 0);
    assert.equal(parsedSpecClose.registeredCollaborationContracts.length, 0);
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


test('CLI rejects removed test and verifies command surfaces', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-removed-test-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);

    const removedCommands = [
      ['verifies', 'write', '--branch', 'feature'],
      ['test', 'task', 'T1', '--branch', 'feature', '--json'],
      ['test', 'task-T1', '--branch', 'feature', '--preflight', '--json'],
      ['test', 'wave', '--branch', 'feature', '--wave', '1', '--json']
    ];
    for (const args of removedCommands) {
      const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, ...args], { cwd: root })
        .then((success) => ({ code: 0, stdout: success.stdout, stderr: success.stderr }))
        .catch((error: { code: number; stdout: string; stderr: string }) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }));

      assert.equal(result.code, 2);
      assert.match(result.stderr, /Unknown command:/);
      assert.equal(result.stderr.includes(args.join(' ')), true);
      assert.equal(result.stdout.includes('Usage:'), false);
    }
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
    assert.match(inspectText.stdout, /next\n- sdd execute --branch <branch> --json/);
    assert.equal(parsed.task.id, 'T1');
    assert.deepEqual(parsed.task.acceptanceRefs, ['AC-1']);
    assert.deepEqual(parsed.task.planRefs, ['§4 Target Design Overview']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});



test.skip('CLI exposes Phase 5.2 workflow and agent registry commands', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-phase52-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);

    const workflow = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'workflow', 'inspect', 'execute'], { cwd: root });
    const workflowJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'workflow', 'validate', '--json'], { cwd: root });
    const agent = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'agents', 'inspect', 'validator'], { cwd: root });
    const agentJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'agents', 'validate', '--json'], { cwd: root });
    const parsedWorkflow = JSON.parse(workflowJson.stdout) as { valid: boolean };
    const parsedAgent = JSON.parse(agentJson.stdout) as { valid: boolean };

    assert.match(workflow.stdout, /Workflow gate execute/);
    assert.match(workflow.stdout, /agents=scout,implementer,reviewer,debugger,validator/);
    assert.match(workflow.stdout, /required_artifacts/);
    assert.match(agent.stdout, /Agent validator/);
    assert.match(agent.stdout, /autonomy_ceiling=validation_only/);
    assert.match(agent.stdout, /required_artifact=\.sdd\/runs\/<branch>\/execute\/validation-vN\.md/);
    assert.equal(parsedWorkflow.valid, true);
    assert.equal(parsedAgent.valid, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test.skip('CLI exposes Phase 6 runtime, catalog, quarantine, team-mode, and route commands', async () => {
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
    assert.match(commandTeam.stdout, /command_profiles=8/);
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
    const textImport = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'import', '--source', 'project', '--source-ref', '.claude/skills/frontend-review/SKILL.md', 'project.skill.cli_frontend_review', '--name', 'CLI frontend review', '--domain', 'frontend', '--domain', 'review', '--stage', 'plan', '--stage', 'execute'], { cwd: root });
    const inspectSkill = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'inspect', 'project.skill.cli_frontend_review'], { cwd: root });
    const inspectSource = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'capability-sources', 'inspect', 'project_skill_cli_frontend_review_source'], { cwd: root });
    const userGlobalJson = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'skill-capabilities', 'import', 'user.skill.ui_ux_pro_max_cli', '--source', 'user-global', '--source-ref', 'C:\\Users\\inshn\\.claude\\skills\\ui-ux-pro-max\\SKILL.md', '--name', 'UI UX Pro Max CLI', '--domain', 'ui_ux', '--stage', 'execute', '--evidence', 'design_context', '--json'], { cwd: root });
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



test('CLI rejects removed do task command surface', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-removed-do-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);

    const removedCommands = [
      ['do', 'task', 'ONBOARDING-1', '--team-mode'],
      ['do', 'task', '做登录系统', '--branch', 'master', '--json'],
      ['do', 'task', 'T1', '--branch', 'feature', '--preflight', '--json'],
      ['do', 'task', 'T1,T2', '--branch', 'master', '--preflight', '--json']
    ];
    for (const args of removedCommands) {
      const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, ...args], { cwd: root })
        .then((success) => ({ code: 0, stdout: success.stdout, stderr: success.stderr }))
        .catch((error: { code: number; stdout: string; stderr: string }) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }));

      assert.equal(result.code, 2);
      assert.match(result.stderr, /Unknown command:/);
      assert.equal(result.stderr.includes(args.join(' ')), true);
      assert.equal(result.stdout.includes('Usage:'), false);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test.skip('CLI evidence register records execute candidate without selecting accepted evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-evidence-register-do-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'dev', validTaskMarkdown('T1', []));
    await writeVerifyContract(root, { branch: 'dev', branchSource: 'cli_option', force: true });
    await seedLifecycleRiskDecision(root, 'dev', 'execute');
    const target = await readFile(path.join(root, 'specs', 'dev', 'tasks.md'), 'utf8');
    const artifactRef = '.sdd/runs/dev/execute/implementation-v1.md';
    const artifactPath = path.join(root, '.sdd', 'runs', 'dev', 'execute', 'implementation-v1.md');
    await mkdir(path.dirname(artifactPath), { recursive: true });
    await writeFile(artifactPath, doImplementationEvidenceArtifact('dev', hashTestDocument(target)), 'utf8');

    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'evidence', 'register', '--stage', 'execute', '--path', artifactRef, '--branch', 'dev', '--json'], { cwd: root });
    const parsed = JSON.parse(result.stdout) as {
      contract: string;
      status: string;
      branch: string;
      stage: string;
      artifact: { kind: string; producer: string; ref: string; contract: string };
      accepted: boolean;
      selectionPointerUpdated: boolean;
      kernelDecision: { decisionPointId: string | null; status: string; adapterKind: string; kernelKind: string; stateWrites: Array<{ kind: string; ref: string }> };
      next: string;
    };
    const db = new DatabaseSync(getRuntimeStorePath(root));
    try {
      const stageArtifactCount = db.prepare('SELECT COUNT(*) AS count FROM stage_artifacts WHERE branch_slug = ? AND stage = ? AND artifact_ref = ?').get('dev', 'execute', artifactRef) as { count: number };
      const selectionPointerCount = db.prepare('SELECT COUNT(*) AS count FROM selection_pointers WHERE branch_slug = ?').get('dev') as { count: number };

      assert.equal(stageArtifactCount.count, 1);
      assert.equal(selectionPointerCount.count, 0);
    } finally {
      db.close();
    }

    assert.equal(parsed.contract, 'sdd-stage-evidence-registration-v1');
    assert.equal(parsed.status, 'candidate_registered');
    assert.equal(parsed.branch, 'dev');
    assert.equal(parsed.stage, 'execute');
    assert.equal(parsed.artifact.kind, 'implementation_evidence');
    assert.equal(parsed.artifact.producer, 'implementer');
    assert.equal(parsed.artifact.ref, artifactRef);
    assert.equal(parsed.artifact.contract, 'sdd-execute-implementation-artifact-v1');
    assert.equal(parsed.accepted, false);
    assert.equal(parsed.selectionPointerUpdated, false);
    assert.equal(typeof parsed.kernelDecision.decisionPointId, 'string');
    assert.equal(parsed.kernelDecision.adapterKind, 'register_evidence');
    assert.equal(parsed.kernelDecision.kernelKind, 'RegisterCandidateEvidence');
    assert.equal(parsed.kernelDecision.status, 'proceed');
    assert.match(parsed.next, /stage close/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test.skip('CLI stage coordination register records execute manager plan without selecting accepted evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-coordination-register-do-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'dev', validTaskMarkdown('T1', []));
    await seedLifecycleRiskDecision(root, 'dev', 'execute');
    const coordinationRef = '.sdd/runs/dev/execute/do-collaboration-contract-v1.md';
    const coordinationPath = path.join(root, '.sdd', 'runs', 'dev', 'execute', 'do-collaboration-contract-v1.md');
    await mkdir(path.dirname(coordinationPath), { recursive: true });
    const workOrderId = stageWorkOrderId('execute', 'dev');
    await writeFile(coordinationPath, doCoordinationPlanArtifact('dev', workOrderId), 'utf8');

    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'stage', 'coordination', 'register', '--stage', 'execute', '--path', coordinationRef, '--branch', 'dev', '--task', 'T1', '--json'], { cwd: root });
    const parsed = JSON.parse(result.stdout) as {
      contract: string;
      status: string;
      branch: string;
      stage: string;
      coordination: { ref: string; producer: string; workOrderId: string; validationStatus: string; selectedAgents: string[]; evidenceContracts: string[] };
      workOrder: { stageManager: string; agentTeam: string[]; requiredOutputKinds: string[] };
      accepted: boolean;
      selectionPointerUpdated: boolean;
      kernelDecision: { decisionPointId: string | null; status: string; adapterKind: string; kernelKind: string; stateWrites: Array<{ kind: string; ref: string }> };
    };
    const db = new DatabaseSync(getRuntimeStorePath(root));
    try {
      const coordinationCount = db.prepare('SELECT COUNT(*) AS count FROM stage_collaboration_contracts WHERE branch_slug = ? AND stage = ? AND contract_ref = ? AND status = ?').get('dev', 'execute', coordinationRef, 'validated') as { count: number };
      const selectionPointerCount = db.prepare('SELECT COUNT(*) AS count FROM selection_pointers WHERE branch_slug = ?').get('dev') as { count: number };

      const assignmentRows = db.prepare('SELECT payload_json FROM projections WHERE projection_type = ?').all('sdd_agent_assignment_v1') as Array<{ payload_json: string }>;
      const assignments = assignmentRows.map((row) => (JSON.parse(row.payload_json) as { payload: { publicStage: string; allowedCommands: string[] } }).payload);
      const assignmentCommands = assignments.flatMap((assignment) => assignment.allowedCommands);
      assert.equal(coordinationCount.count, 1);
      assert.equal(selectionPointerCount.count, 0);
      assert.equal(assignmentRows.length, 8);
      assert.equal(assignments.every((assignment) => assignment.publicStage === 'execute'), true);
      assert.equal(assignmentCommands.every((command) => command.includes('execute')), true);
      assert.equal(assignmentCommands.some((command) => command.startsWith('sdd evidence register --stage do ')), false);
    } finally {
      db.close();
    }

    assert.equal(parsed.contract, 'sdd-stage-coordination-registration-v1');
    assert.equal(parsed.status, 'coordination_registered');
    assert.equal(parsed.branch, 'dev');
    assert.equal(parsed.stage, 'execute');
    assert.equal(parsed.coordination.ref, coordinationRef);
    assert.equal(parsed.coordination.producer, 'execute-manager');
    assert.equal(parsed.coordination.workOrderId, workOrderId);
    assert.equal(parsed.coordination.validationStatus, 'validated');
    assert.deepEqual(parsed.coordination.selectedAgents, ['implementer', 'code-reviewer', 'debugger', 'test-runner', 'validator', 'test-reviewer', 'evidence-validator', 'evidence-reviewer']);
    assert.deepEqual(parsed.coordination.evidenceContracts, ['sdd-execute-implementation-artifact-v1', 'sdd-execute-code-review-artifact-v1', 'sdd-execute-validation-artifact-v1', 'sdd-execute-checkpoint-artifact-v1', 'sdd-execute-evidence-judgment-artifact-v1', 'sdd-execute-manager-artifact-v1']);
    assert.equal(parsed.workOrder.stageManager, 'execute-manager');
    assert.deepEqual(parsed.workOrder.agentTeam, ['implementer', 'code-reviewer', 'debugger', 'test-runner', 'validator', 'test-reviewer', 'evidence-validator', 'evidence-reviewer']);
    assert.deepEqual(parsed.workOrder.requiredOutputKinds, ['implementation_evidence', 'code_review', 'validation_evidence', 'checkpoint_decision', 'evidence_judgment', 'manager_closure_request']);
    assert.equal(parsed.accepted, false);
    assert.equal(parsed.selectionPointerUpdated, false);
    assert.equal(typeof parsed.kernelDecision.decisionPointId, 'string');
    assert.equal(parsed.kernelDecision.adapterKind, 'register_coordination');
    assert.equal(parsed.kernelDecision.kernelKind, 'RegisterStageCoordination');
    assert.equal(parsed.kernelDecision.status, 'proceed');
    assert.equal(parsed.kernelDecision.stateWrites.some((ref) => ref.ref.includes('sdd_stage_wave_v1')), true);
    assert.equal(parsed.kernelDecision.stateWrites.some((ref) => ref.ref.includes('sdd_agent_assignment_v1')), true);
    assert.equal(parsed.kernelDecision.stateWrites.some((ref) => ref.ref.includes('sdd_wave_aware_obligation_v1')), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test.skip('CLI stage coordination register records spec-stage wave without accepted truth promotion', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-coordination-register-spec-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'dev', validTaskMarkdown('T1', []));
    await seedLifecycleRiskDecision(root, 'dev', 'spec');
    const workOrderId = stageWorkOrderId('spec', 'dev');
    const coordinationRef = '.sdd/runs/dev/spec/spec-collaboration-contract-v1.md';
    const coordinationPath = path.join(root, '.sdd', 'runs', 'dev', 'spec', 'spec-collaboration-contract-v1.md');
    await mkdir(path.dirname(coordinationPath), { recursive: true });
    await writeFile(coordinationPath, specCollaborationContractArtifact('dev', workOrderId), 'utf8');

    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'stage', 'coordination', 'register', '--stage', 'spec', '--path', coordinationRef, '--branch', 'dev', '--json'], { cwd: root });
    const parsed = JSON.parse(result.stdout) as {
      contract: string;
      status: string;
      branch: string;
      stage: string;
      coordination: { ref: string; producer: string; workOrderId: string; validationStatus: string; selectedAgents: string[]; evidenceContracts: string[]; frontmatter?: Record<string, unknown> };
      workOrder: { stageManager: string; agentTeam: string[]; requiredOutputKinds: string[] };
      accepted: boolean;
      selectionPointerUpdated: boolean;
      kernelDecision: { decisionPointId: string | null; status: string; adapterKind: string; kernelKind: string; stateWrites: Array<{ kind: string; ref: string }> };
    };
    const db = new DatabaseSync(getRuntimeStorePath(root));
    try {
      const coordinationCount = db.prepare('SELECT COUNT(*) AS count FROM stage_collaboration_contracts WHERE branch_slug = ? AND stage = ? AND contract_ref = ? AND status = ?').get('dev', 'spec', coordinationRef, 'validated') as { count: number };
      const selectionPointerCount = db.prepare('SELECT COUNT(*) AS count FROM selection_pointers WHERE branch_slug = ?').get('dev') as { count: number };

      assert.equal(coordinationCount.count, 1);
      assert.equal(selectionPointerCount.count, 0);
    } finally {
      db.close();
    }

    assert.equal(parsed.contract, 'sdd-stage-coordination-registration-v1');
    assert.equal(parsed.status, 'coordination_registered');
    assert.equal(parsed.branch, 'dev');
    assert.equal(parsed.stage, 'spec');
    assert.equal(parsed.coordination.ref, coordinationRef);
    assert.equal(parsed.coordination.producer, 'spec-manager');
    assert.equal(parsed.coordination.workOrderId, workOrderId);
    assert.equal(parsed.coordination.validationStatus, 'validated');
    assert.deepEqual(parsed.coordination.selectedAgents, ['scout', 'spec-reviewer']);
    assert.deepEqual(parsed.coordination.evidenceContracts, ['sdd-spec-scout-artifact-v1', 'sdd-spec-review-artifact-v1', 'sdd-spec-manager-artifact-v1']);
    assert.equal(parsed.workOrder.stageManager, 'spec-manager');
    assert.deepEqual(parsed.workOrder.agentTeam, ['scout', 'spec-reviewer']);
    assert.deepEqual(parsed.workOrder.requiredOutputKinds, ['scout_context', 'spec_review', 'manager_closure_request']);
    assert.equal(parsed.accepted, false);
    assert.equal(parsed.selectionPointerUpdated, false);
    assert.equal(typeof parsed.kernelDecision.decisionPointId, 'string');
    assert.equal(parsed.kernelDecision.adapterKind, 'register_coordination');
    assert.equal(parsed.kernelDecision.kernelKind, 'RegisterStageCoordination');
    assert.equal(parsed.kernelDecision.status, 'proceed');
    assert.equal(parsed.kernelDecision.stateWrites.some((ref) => ref.ref.includes('sdd_stage_wave_v1')), true);
    assert.equal(parsed.kernelDecision.stateWrites.some((ref) => ref.ref.includes('sdd_agent_assignment_v1')), true);
    assert.equal(parsed.kernelDecision.stateWrites.some((ref) => ref.ref.includes('sdd_wave_aware_obligation_v1')), true);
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

  assert.match(stdout, /Public lifecycle:/);
  assert.match(stdout, /spec -> plan -> tasks -> execute -> ship/);
  assert.match(stdout, /Common workflow:/);
  assert.match(stdout, /sdd init \[--force\] \[--ai <mode>\] \[--scaffold-docs\] \[--json\]/);
  assert.match(stdout, /sdd status \[--branch <branch>\] \[--json\|--compact-json\]/);
  assert.match(stdout, /sdd statusline \[--branch <branch>\] \[--json\|--compact-json\]/);
  assert.match(stdout, /sdd execute close \[--branch <branch>\] \[--json\|--compact-json\]/);
  assert.match(stdout, /sdd ship close \[--branch <branch>\] \[--json\|--compact-json\]/);
  assert.match(stdout, /sdd doctor \[fast\|deep\]/);
  assert.doesNotMatch(stdout, /sdd artifact|artifacts\//);
  assert.doesNotMatch(stdout, /Low-level diagnostics:/);
  assert.match(stdout, /More help:/);
  assert.match(stdout, /init --branch is legacy starter-doc scaffolding/);
  assert.doesNotMatch(stdout, /sdd plugins list \[--json\]/);
  assert.match(workflow.stdout, /sdd workflow help/);
  assert.doesNotMatch(workflow.stdout, /sdd verify task <task_id>/);
  assert.match(workflow.stdout, /sdd execute close --branch <branch> --json/);
  assert.match(workflow.stdout, /--compact-json prints bounded one-line JSON/);
  assert.match(advanced.stdout, /sdd advanced help/);
  assert.match(advanced.stdout, /sdd plugins list\|inspect \[--json\]/);
  assert.match(advanced.stdout, /sdd init --branch <branch> creates starter docs/);
  assert.match(advanced.stdout, /sdd progress \[--branch <branch>\] \[--json\|--compact-json\]/);
  assert.doesNotMatch(advanced.stdout, /Internal lane diagnostics:/);
  assert.doesNotMatch(advanced.stdout, /Internal lane diagnostics:/);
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

    const doRejected = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'do', 'task', 'T1', '--branch', 'feature', '--help'], { cwd: root }).then((result) => ({ code: 0, stdout: result.stdout, stderr: result.stderr })).catch((error: { code: number;
    stdout: string;
    stderr: string }) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }));
    const runPreflight = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'create', '--preflight'], { cwd: root });
    const artifactRejected = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'artifact', 'template', '--help'], { cwd: root }).then((result) => ({ code: 0, stdout: result.stdout, stderr: result.stderr })).catch((error: { code: number; stdout: string; stderr: string }) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }));
    const shipHelp = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'ship', '--branch', 'feature', '--help'], { cwd: root });
    const shipPreflight = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'ship', '--branch', 'feature', '--preflight'], { cwd: root });
    const runs = await listRuns(root);

    assert.equal(doRejected.code, 2);
    assert.match(doRejected.stderr, /Unknown command: do task T1 --branch feature --help/);
    assert.equal(doRejected.stdout.includes('Usage:'), false);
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
    assert.match(text.stdout, /deep_read=artifacts[\/]\w+-T1-/);
    assert.equal(parsed.status, 'completed');
    assert.deepEqual(parsed.agents.map((agent) => `${agent.agent}:${agent.status}`), ['reviewer:completed', 'validator:completed']);
    assert.equal(parsed.agents.every((agent) => agent.artifactPath?.startsWith('artifacts/')), true);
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



test('CLI execute routes stale accepted tasks back to tasks close', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-execute-stale-tasks-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTasksMarkdown());
    const acceptedSpec = await readFile(path.join(root, 'specs', 'feature', 'spec.md'), 'utf8');
    const acceptedPlan = await readFile(path.join(root, 'specs', 'feature', 'plan.md'), 'utf8');
    await recordWorkflowHandoffProjection(root, acceptedPlanHandoff('feature', hashTestDocument(acceptedSpec), hashTestDocument(acceptedPlan)));
    const acceptedTasks = await readFile(path.join(root, 'specs', 'feature', 'tasks.md'), 'utf8');
    await recordWorkflowHandoffProjection(root, acceptedTasksHandoff('feature', hashTestDocument(acceptedTasks)));
    await seedLifecycleRiskDecision(root, 'feature', 'execute');
    await writeFile(path.join(root, 'specs', 'feature', 'tasks.md'), `${acceptedTasks}\n\n<!-- repaired task context -->\n`, 'utf8');

    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'execute', 'T1', '--branch', 'feature', '--compact-json'], { cwd: root })
      .then((success) => ({ code: 0, stdout: success.stdout }))
      .catch((error: { code: number; stdout: string }) => ({ code: error.code, stdout: error.stdout }));
    const parsed = JSON.parse(result.stdout) as { acceptedTasks: { status: string; reasons: string[] }; projectionRender: { nextAction: { targetStage: string | null; command: string }; allowedCommands: string[] }; hostExecutionWorkOrder: unknown };

    assert.equal(result.code, 1);
    assert.equal(parsed.acceptedTasks.status, 'stale');
    assert.match(parsed.acceptedTasks.reasons.join('\n'), /Accepted upstream tasks hash is stale/);
    assert.equal(parsed.projectionRender.nextAction.targetStage, 'tasks');
    assert.match(parsed.projectionRender.nextAction.command, /sdd tasks close --branch feature --json/);
    assert.deepEqual(parsed.projectionRender.allowedCommands, ['sdd tasks close --branch feature --json']);
    assert.equal(parsed.hostExecutionWorkOrder, null);

    const tasksClose = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'close', '--branch', 'feature', '--compact-json'], { cwd: root })
      .then((success) => ({ code: 0, stdout: success.stdout }))
      .catch((error: { code: number; stdout: string }) => ({ code: error.code, stdout: error.stdout }));
    const parsedTasksClose = JSON.parse(tasksClose.stdout) as { health: string; acceptedHash: string | null; closureRefs: { reasons: string[] } };
    assert.equal(tasksClose.code, 0, parsedTasksClose.closureRefs.reasons.join('\n'));
    assert.equal(parsedTasksClose.health, 'ready_for_execute');
    assert.equal(parsedTasksClose.acceptedHash, hashTestDocument(await readFile(path.join(root, 'specs', 'feature', 'tasks.md'), 'utf8')));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI tasks close rejects missing task review reconciliation evidence', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-tasks-close-missing-review-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTasksMarkdown());
    const acceptedSpec = await readFile(path.join(root, 'specs', 'feature', 'spec.md'), 'utf8');
    const acceptedPlan = await readFile(path.join(root, 'specs', 'feature', 'plan.md'), 'utf8');
    await recordWorkflowHandoffProjection(root, acceptedPlanHandoff('feature', hashTestDocument(acceptedSpec), hashTestDocument(acceptedPlan)));
    await seedLifecycleRiskDecision(root, 'feature', 'tasks');
    const tasksPath = path.join(root, 'specs', 'feature', 'tasks.md');
    const tasks = await readFile(tasksPath, 'utf8');
    await writeFile(tasksPath, tasks
      .replace('- task-review-agent verdict: approved\n', '')
      .replace('- review_reconciliation: blocking findings resolved; review_blockers_remaining: []\n', ''), 'utf8');

    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'tasks', 'close', '--branch', 'feature', '--compact-json'], { cwd: root })
      .then((success) => ({ code: 0, stdout: success.stdout }))
      .catch((error: { code: number; stdout: string }) => ({ code: error.code, stdout: error.stdout }));
    const parsed = JSON.parse(result.stdout) as { health: string; acceptedHash: string | null; closureRefs: { reasons: string[] } };

    assert.equal(result.code, 1);
    assert.equal(parsed.health, 'rejected');
    assert.equal(parsed.acceptedHash, null);
    assert.match(parsed.closureRefs.reasons.join('\n'), /task-review-agent verdict and tasks-manager review reconciliation/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('CLI execute records task execution projections for fresh accepted tasks', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'sdd-execute-record-projections-cli-'));
  const cliPath = path.join(process.cwd(), 'packages/cli/src/main.ts');
  const tsxLoader = pathToFileURL(path.join(process.cwd(), 'node_modules', 'tsx', 'dist', 'loader.mjs')).href;
  try {
    await initProject(root);
    await writeBranchDocs(root, 'feature', validTaskMarkdown('T1', []));
    const acceptedTasks = await readFile(path.join(root, 'specs', 'feature', 'tasks.md'), 'utf8');
    const tasksHash = hashTestDocument(acceptedTasks);
    await recordWorkflowHandoffProjection(root, acceptedTasksHandoff('feature', tasksHash));

    const result = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'execute', 'T1', '--branch', 'feature', '--compact-json'], { cwd: root })
      .then((success) => ({ code: 0, stdout: success.stdout }))
      .catch((error: { code: number; stdout: string }) => ({ code: error.code, stdout: error.stdout }));
    const graph = await readTaskDependencyGraphProjection(root, 'feature');

    const parsed = JSON.parse(result.stdout) as { acceptedTasks: { status: string }; projectionRender: { nextAction: { status: string } } };
    assert.equal(parsed.acceptedTasks.status, 'fresh');
    assert.equal(graph?.payload.tasksHash, tasksHash);
    assert.equal(graph?.payload.tasksRef.ref, 'specs/feature/tasks.md');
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
    const planInstructions = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'instructions', 'plan', '--branch', 'feature', '--compact-json'], { cwd: root });
    const executeInstructions = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'execute', '--branch', 'feature', '--compact-json'], { cwd: root }).catch((error: { stdout: string }) => error);
    const rebuild = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'index', 'rebuild', '--compact-json'], { cwd: root });
    const statusline = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'statusline', '--branch', 'feature', '--compact-json'], { cwd: root }).catch((error: { stdout: string }) => error);
    const ship = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'ship', '--branch', 'feature', '--dry-run', '--compact-json'], { cwd: root }).catch((error: { stdout: string }) => error);
    const doctorFast = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'doctor', 'fast', '--branch', 'feature'], { cwd: root }).catch((error: { stdout: string }) => error);
    const doctorRecover = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'doctor', 'recover', '--branch', 'feature'], { cwd: root }).catch((error: { stdout: string }) => error);
    const status = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'status', '--branch', 'feature', '--compact-json'], { cwd: root });
    const runInspect = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'run', 'inspect', state.runId, '--compact-json'], { cwd: root });

    assert.equal(parseCompactJson<{ action: string }>(instructions.stdout).action, 'overview');
    const parsedPlanInstructions = parseCompactJson<{ projectionRender: { source: string; branch: string; nextAction: { status: string; command: string }; allowedCommands: string[] } }>(planInstructions.stdout);
    assert.equal(parsedPlanInstructions.projectionRender.source, 'runtime_kernel');
    assert.equal(parsedPlanInstructions.projectionRender.branch, 'feature');
    assert.equal(parsedPlanInstructions.projectionRender.nextAction.status, 'repair');
    assert.match(parsedPlanInstructions.projectionRender.nextAction.command, /sdd spec --branch feature --json/);
    assert.deepEqual(parsedPlanInstructions.projectionRender.allowedCommands, ['sdd spec --branch feature --json']);
    const parsedExecuteInstructions = parseCompactJson<{ action: string; acceptedTasks: { status: string; reasons: string[] }; projectionRender: { source: string; branch: string; nextAction: { status: string; targetStage: string | null; command: string }; allowedCommands: unknown[] }; executeProjectionSummary: { taskUnits: number; executionLanes: number; dependencyGraph: unknown | null; executeSignalCount: number } }>(executeInstructions.stdout);
    assert.equal(parsedExecuteInstructions.action, 'execute');
    assert.equal(parsedExecuteInstructions.projectionRender.source, 'runtime_kernel');
    assert.equal(parsedExecuteInstructions.projectionRender.branch, 'feature');
    assert.equal(parsedExecuteInstructions.projectionRender.nextAction.status, 'blocked');
    assert.match(parsedExecuteInstructions.projectionRender.nextAction.command, /sdd tasks close --branch feature --json/);
    assert.deepEqual(parsedExecuteInstructions.projectionRender.allowedCommands, ['sdd tasks close --branch feature --json']);
    assert.equal(parsedExecuteInstructions.acceptedTasks.status, 'missing_handoff');
    assert.equal(typeof parsedExecuteInstructions.executeProjectionSummary.taskUnits, 'number');
    assert.equal(typeof parsedExecuteInstructions.executeProjectionSummary.executionLanes, 'number');
    assert.equal(typeof parsedExecuteInstructions.executeProjectionSummary.executeSignalCount, 'number');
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

    const contextBuild = await execFileAsync(process.execPath, ['--import', tsxLoader, cliPath, 'context', 'build', '--task', 'T1', '--branch', 'master', '--mode', 'execute', '--agent', 'validator', '--compact-json'], { cwd: root });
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

    assert.equal(identity.version, '0.5.0');
    assert.match(identity.cliEntryPath ?? '', /packages[\\/]cli[\\/]src[\\/]main\.ts$/);
    assert.match(identity.packageJsonPath ?? '', /package\.json$/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test.skip('CLI lifecycle decide extracts from text and file', async () => {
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
    assert.equal(parsedBranch.lifecycleAuthorityProjection.stageWorkOrderProjectionCount, 5);
    assert.equal(parsedStatus.nextIntent.stage, 'spec');
    assert.equal(parsedStatus.nextIntent.canonicalCommand, 'sdd spec --branch feature --json');
    assert.equal(rejected.code, 2);
    assert.match(rejected.stderr, /only one of --from-text or --from-file/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test.skip('CLI lifecycle decide with branch refreshes stage-local risk projection', async () => {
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
    const executeEvidenceCheck = parsed.checks.find((check) => check.name === 'execute_evidence');
    assert.equal(executeEvidenceCheck?.status, 'BLOCKED');
    assert.match(executeEvidenceCheck?.nextAction ?? '', /sdd execute/);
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

test.skip('CLI init bootstraps skill import and update re-imports without duplicates', async () => {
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









function doImplementationEvidenceArtifact(branch: string, targetHash: string): string {
  return `---
contract: sdd-execute-implementation-artifact-v1
branch: ${branch}
stage: execute
kind: implementation_evidence
producer: implementer
targetRef: specs/${branch}/tasks.md
targetHash: ${targetHash}
---

# Implementation Evidence

Implementation evidence captured by the implementer.
`;
}


function doCoordinationPlanArtifact(branch: string, workOrderId: string): string {
  return `---
contract: sdd-stage-collaboration-contract-v1
branch: ${branch}
stage: execute
kind: stage_collaboration_contract
producer: execute-manager
workOrderId: ${workOrderId}
selectedAgents:
  - implementer
  - code-reviewer
  - debugger
  - test-runner
  - validator
  - test-reviewer
  - evidence-validator
  - evidence-reviewer
selectedSkills:
  - cap.implementation
  - cap.code-review
  - cap.validation
  - cap.evidence-judgment
  - cap.debugging
  - cap.checkpoint-review
selectedMaterialPacks:
  - accepted-task-contract
  - execute-lane-contract
  - validation-contract
  - checkpoint-policy
  - evidence-judgment-policy
evidenceContracts:
  - sdd-execute-implementation-artifact-v1
  - sdd-execute-code-review-artifact-v1
  - sdd-execute-validation-artifact-v1
  - sdd-execute-checkpoint-artifact-v1
  - sdd-execute-evidence-judgment-artifact-v1
  - sdd-execute-manager-artifact-v1
checkpointPlan:
  - implementation_wave
  - validation_wave
  - evidence_judgment
writableRefs:
  - .sdd/runs/${branch}/execute/implementation-v1.md
  - .sdd/runs/${branch}/execute/code-review-v1.md
  - .sdd/runs/${branch}/execute/execute-manager-v1.md
authorityAttempts: []
maxReworkAttempts: 2
allowAutoWithinStage: true
allowAutoNextStage: false
authorityCeiling: proposal_input
---

# Execute Stage Coordination Plan

The execute-manager planned implementation, validation, checkpoint, evidence judgment, and closure evidence.
`;
}

function validSpecMarkdown(): string {
  return `---
contract: sdd-spec-doc-v3
title: Valid CLI spec
---

# Valid CLI Spec

## Problem Reframing / Intent Discovery

Surface request, reframed problem, inferred real intent, and observable success are explicit for CLI close.

## Change Delta

Replace starter content with a close-ready V3 spec while preserving unchanged behavior and non-goals.

## Scope

In Scope: CLI close behavior. Out of Scope: implementation planning.

## Requirements

| ID | Requirement | Priority | Source |
|---|---|---|---|
| REQ-1 | Runtime close accepts the final spec by ref and hash. | Must | test |

## Acceptance Criteria / Evidence Targets

| ID | Acceptance | Covers | Evidence Target | Priority |
|---|---|---|---|---|
| AC-1 | The CLI reports acceptedRef and acceptedHash for specs/dev/spec.md. | REQ-1 | CLI close output | Must |

## Definitions / Rules

The final spec is the only primary runtime spec artifact.

## Planning Constraints / Signals

Plan consumes the accepted spec ref/hash only.

## Open Questions / Ambiguity Ledger

No blocking user decisions.

## Close Quality Evidence

- problem_reframed: true
- real_intent_captured: true
- researchable_unknowns_resolved_or_logged: true
- blocking_user_decisions_listed: true
- plan_task_leakage_checked: true
`;
}

function validPlanMarkdown(): string {
  return `---
contract: sdd-plan-doc-v3
title: Valid CLI plan
---

# Valid CLI Plan

## 0. Metadata

- spec_id: cli-spec
- plan_id: cli-plan
- branch: master
- lifecycle_profile: compact
- risk_level: low
- owner: plan-manager
- reviewers: []
- scout_domains: []
- created_at: 2026-06-11T00:00:00.000Z
- updated_at: 2026-06-11T00:00:00.000Z

## 1. Upstream Spec Trace

| Spec Item | Plan Section | Strategy Response |
|---|---|---|
| AC-1 | §4 Target Design Overview | Use accepted upstream truth for plan closure. |

## 2. Planning Problem / Strategy Framing

This fixture verifies CLI plan close against an accepted spec handoff without making side evidence authoritative.

## 3. Current Implementation Map

Runtime already projects accepted spec refs and plan close boundary facts.

## 4. Target Design Overview

Use the accepted spec ref/hash as upstream truth for tasks planning.

## 5. Change Topology / Responsibility Boundaries

Plan close remains output-centered around final plan.md V3. Tasks-stage owns task decomposition.

## 6. Interface / API / Schema Design

No external API change is required for this fixture.

## 7. State / Data / Concurrency Design

No persisted business data or concurrent runtime writer is modeled in this fixture.

## 8. Key Design Decisions

| Decision | Reason | Tradeoff | Rejected alternatives |
|---|---|---|---|
| Validate final plan.md only | Keep side findings non-authoritative | Requires dense plan document | Required plan side evidence |

## 9. Alternatives Considered

| Alternative | Why rejected |
|---|---|
| Close from side evidence | Would make side logs authoritative again. |

## 10. Risk Controls

| Risk | Impact | Control | Validation Hook |
|---|---|---|---|
| Thin plan fixture | Tasks lose guidance | Require V3 strategy sections | CLI stage close regression |

## 11. Validation Strategy

| Area / Acceptance | Validation Method | Command / Evidence | Notes |
|---|---|---|---|
| CLI plan close | Automated regression | CLI stage close test | Proves runtime accepts final ref/hash, not implementation quality. |

## 12. Rollout / Rollback / Compatibility

This fixture has no rollout surface beyond regression validation.

## 13. Task-stage Constraints

Tasks must consume accepted spec and accepted plan refs only; task-stage owns task IDs, execution waves, dependency graph, and per-task acceptance.

Allowed: ordering constraints, dependency rationale, task-stage constraints, atomic design boundaries, validation coverage requirements, risky seams.

Forbidden: task IDs, task lists, execution waves, dependency graph, taskClass, sdd-task blocks, implementation checklist.

## 14. Open Questions / User Decisions

| ID | Question / Decision | Owner | Blocks |
|---|---|---|---|

## 15. Plan Close Quality Evidence

- accepted_spec_ref_checked: true
- high_density_strategy_complete: true
- scout_domains_used: []
- domain_uncertainty_resolved_or_logged: true
- task_list_leakage_checked: true
- blocking_user_decisions: []
- ready_for_tasks: true
`;

}
function validTasksMarkdown(): string {
  return `---
contract: sdd-tasks-doc-v2
title: Valid CLI tasks
---

# Valid CLI Tasks

## 1. Split Basis

The tasks are split into one implementation task and one later validation task from the accepted spec and plan.

## 2. Execution Order Overview

| Wave | Tasks | Type | Why now |
|---|---|---|---|
| 1 | T1 | implementation | Implement the accepted plan boundary before validation. |
| 2 | T2 | validation | Validate T1 after implementation is accepted. |

## 3. Implementation Tasks

### T1: Implement valid task

**Type**: implementation / core  
**Execution order**: Wave 1  
**Dependencies**: none  
**Routing hint**: runtime, backend  

**Why this task exists**

T1 implements the accepted CLI task boundary and hands validation to T2.

**Spec context**

Covers REQ-1 and contributes to AC-1.

**Plan context**

Keep implementation inside PLAN-1.

**Implementation scope**

- packages/core/src/index.ts

**Do not do**

- Do not run full validation in this implementation task.

**Done when**

- Code review confirms the boundary.
- Basic code sanity passes.

**Handoff**

T1 hands off to T2 for validation.

\`\`\`sdd-task
id: T1
status: pending
taskClass: implementation
unitType: core
wave: 1
dependencies: []
validationHandoff:
  - T2
routingHints:
  - runtime
  - backend
affectedAreas:
  - packages/core/src/index.ts
sourceRequirements:
  - REQ-1
sourceAcceptanceCriteria:
  - AC-1
planRefs:
  - PLAN-1
change_surface: backend_only
depends_on: []
affected_files:
  - packages/core/src/index.ts
validation:
  - code review
risk: []
acceptance_refs:
  - AC-1
plan_refs:
  - PLAN-1
\`\`\`

#### Boundary

Stay in parser files only.

#### Acceptance

- Parser behavior is handed off to T2 for validation.

## 4. Validation Tasks

### T2: Validate valid task

**Type**: validation  
**Execution order**: Wave 2  
**Dependencies**: T1  

**Validates implementation tasks**

- T1

**Validation target**

Validate AC-1 and PLAN-1 against T1 output.

**Validation method**

- npm test

**Pass criteria**

Targeted validation passes.

**Failure routing**

- Parser validation failure returns to T1.

\`\`\`sdd-task
id: T2
status: pending
taskClass: validation
unitType: validation
wave: 2
dependencies:
  - T1
validatesImplementationTasks:
  - T1
routingHints:
  - validation
affectedAreas:
  - packages/core/src/index.ts
sourceRequirements:
  - REQ-1
sourceAcceptanceCriteria:
  - AC-1
planRefs:
  - PLAN-1
change_surface: backend_only
depends_on:
  - T1
affected_files:
  - packages/core/src/index.ts
validation:
  - npm test
risk: []
acceptance_refs:
  - AC-1
plan_refs:
  - PLAN-1
\`\`\`

#### Boundary

Validate only T1 output.

#### Acceptance

- AC-1 is validated.

## 5. Task Dependencies and Handoff

T1 runs first and hands off to T2. T2 performs validation after T1 is implementation-accepted.

## 6. Coverage Check

| Source | Covered by |
|---|---|
| REQ-1 / AC-1 | T1, T2 |
| PLAN-1 | T1, T2 |

## 7. Open Execution Questions

No blocking execution questions before execute. Failure route: tasks repair, plan repair, spec/user decision, environment diagnostic, or execute repair.

## 8. Tasks Close Quality Evidence

- task_decomposition_sufficient: true
- work_units_have_context: true
- upstream_trace_complete: true
- boundaries_and_rollback_units_defined: true
- dependency_rationale_complete: true
- completion_evidence_defined: true
- validation_expected_results_defined: true
- failure_routes_defined: true
- task-review-agent verdict: approved
- review_reconciliation: blocking findings resolved; review_blockers_remaining: []
- downstream_execution_guesswork_remaining: []
- ready_for_execute: true
`;
}

function acceptedTasksHandoff(branch: string, tasksHash: string): WorkflowHandoff {
  const now = '2026-06-13T00:00:00.000Z';
  return {
    contract: 'sdd-workflow-handoff-v1',
    id: `test-${branch}-tasks-execute-handoff`,
    scope: { branch },
    fromStage: 'tasks',
    toStage: 'execute',
    fromAgent: 'tasks-manager',
    toAgent: 'execute-stage-runtime',
    status: 'accepted',
    outputRefs: [{ kind: 'document', ref: `specs/${branch}/tasks.md`, hash: tasksHash }],
    requiredInputRefs: [{ kind: 'document', ref: `specs/${branch}/tasks.md`, hash: tasksHash }],
    riskDecisionRef: { kind: 'runtime_projection', ref: `phase8_lifecycle_risk:${branch}` },
    evidenceRefs: [],
    openQuestions: [],
    blockingGaps: [],
    createdAt: now,
    decidedAt: now
  };
}

function acceptedPlanHandoff(branch: string, specHash: string, planHash: string): WorkflowHandoff {
  const now = '2026-06-12T00:00:00.000Z';
  return {
    contract: 'sdd-workflow-handoff-v1',
    id: `test-${branch}-plan-tasks-handoff`,
    scope: { branch },
    fromStage: 'plan',
    toStage: 'tasks',
    fromAgent: 'plan-manager',
    toAgent: 'tasks-stage-runtime',
    status: 'accepted',
    outputRefs: [{ kind: 'document', ref: `specs/${branch}/plan.md`, hash: planHash }],
    requiredInputRefs: [{ kind: 'document', ref: `specs/${branch}/spec.md`, hash: specHash }, { kind: 'document', ref: `specs/${branch}/plan.md`, hash: planHash }],
    riskDecisionRef: { kind: 'runtime_projection', ref: `phase8_lifecycle_risk:${branch}` },
    evidenceRefs: [],
    openQuestions: [],
    blockingGaps: [],
    createdAt: now,
    decidedAt: now
  };
}


function stageWorkOrderId(stage: string, branch: string, taskId?: string): string {
  const scope = taskId ? { branch, taskId } : { branch };
  const hash = createHash('sha256').update(JSON.stringify([scope, []]), 'utf8').digest('hex').slice(0, 16);
  return `${stage}-work-order-${hash}`;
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
outputContract: sdd-spec-doc-v3
sideLogPolicy: optional
checkpointPlan: []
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

Spec-manager selected the spec-stage team; runtime close truth remains the final spec.md V3 ref/hash, while spec-stage logs are optional side material.
`;
}



async function initializeGitRepository(root: string): Promise<void> {
  await execFileAsync('git', ['-C', root, 'init']);
  await execFileAsync('git', ['-C', root, 'add', '.']);
  await execFileAsync('git', ['-C', root, '-c', 'user.name=sdd-test', '-c', 'user.email=sdd-test@example.com', 'commit', '--allow-empty', '-m', 'init']);
}

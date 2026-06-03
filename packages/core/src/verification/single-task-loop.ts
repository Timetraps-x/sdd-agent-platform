import { SDD_RESULT_CONTRACT, SDD_RESULT_VERSION } from '../contracts.js';
import { toBranchStageEvidenceRef } from '../runtime-paths.js';
import { artifactKind, writeArtifact } from '../run-state/artifacts.js';
import { appendEvent } from '../run-state/events.js';
import type { RunState, RunStateTaskRuntime } from '../run-state/model.js';
import { createRun, readRunState, writeRunState } from '../run-state/run-state.js';
import { resolveSddContext } from '../sdd-docs/context.js';
import { bindRunStateToTask } from '../sdd-docs/run-binding.js';
import { inspectSddTask, taskGap } from '../sdd-docs/task-inspection.js';
import { parseSddBranch, type SddTask, type SddTaskGap } from '../sdd-docs/task-parser.js';
import type { AgentRouterDecision } from '../router/agent-runtime.js';
import type { LifecycleRiskDecision } from '../risk/contracts.js';
import { readLifecycleRiskDecisionProjection } from '../risk/kernel.js';
import type { TeamModeActivation } from '../router/route-cache.js';
import { routeSddTask } from '../router/route-sdd-task.js';
import { buildAgentExecutionRecord, buildTeamSessionRecord, writeAgentExecutionRecord, writeTeamSessionRecord } from '../execution/agent-execution-records.js';
import { runBackgroundExecutor } from '../execution/background-executor.js';
import { reconcileDoCollaborationClosure } from '../stage-collaboration.js';

export type SingleTaskLoopStatus = 'completed' | 'blocked' | 'failed';

interface LoopAgentStep {
  agent: 'implementer' | 'reviewer' | 'debugger' | 'validator';
  suppliedArtifact?: string;
  expectedArtifact: string;
  required: boolean;
}

export interface SingleTaskLoopOptions {
  branch?: string;
  taskId: string;
  runId?: string;
  implementArtifact?: string;
  reviewArtifact?: string;
  validationArtifact?: string;
  debugArtifact?: string;
  teamModeEnabled?: boolean;
  teamModeActivation?: TeamModeActivation;
  approved?: boolean;
}

export interface SingleTaskLoopResult {
  runId: string;
  taskId: string;
  status: SingleTaskLoopStatus;
  task: SddTask | null;
  gaps: SddTaskGap[];
  requiredArtifacts: string[];
  acceptedArtifacts: string[];
  routeDecision: AgentRouterDecision;
  message: string;
}

export async function runSingleTaskLoop(projectRoot: string, options: SingleTaskLoopOptions): Promise<SingleTaskLoopResult> {
  const context = await resolveSddContext(projectRoot, options.branch ? { branch: options.branch, branchSource: 'cli_option' } : {});
  const branch = context.partition;
  const model = await parseSddBranch(projectRoot, branch);
  const routeDecision = await routeSddTask(projectRoot, { taskId: options.taskId, branch, teamModeEnabled: options.teamModeEnabled, teamModeActivation: options.teamModeActivation, approved: options.approved });
  const taskId = routeDecision.taskId;
  const inspected = inspectSddTask(model, taskId);
  const runState = options.runId ? await readRunState(projectRoot, options.runId) : await createRun(projectRoot);
  const boundRunState = await bindRunStateToTask(projectRoot, runState, context, model, inspected.task ?? null, taskId);
  const runId = boundRunState.runId;
  await appendEvent(projectRoot, runId, {
    event: 'agent_router_preflight',
    runId,
    summary: `Agent router preflight ${routeDecision.blockedReason ? 'blocked' : 'passed'} for ${taskId}`,
    data: { taskId: taskId, decision: routeDecision }
  });
  if (routeDecision.teamMode.enabled || routeDecision.teamMode.decision !== 'disabled') {
    await writeTeamSessionRecord(projectRoot, buildTeamSessionRecord({
      runId,
      taskId: taskId,
      route: routeDecision,
      status: routeDecision.teamMode.decision === 'enabled' ? 'created' : routeDecision.teamMode.decision === 'blocked' ? 'blocked' : 'disabled',
      artifacts: [],
      evidenceSummary: `Team-mode ${routeDecision.teamMode.decision} during task preflight.`
    }));
  }

  await appendEvent(projectRoot, runId, {
    event: 'phase_started',
    runId,
    summary: `Phase 3.15 ingestion-aware task loop started for ${taskId}`,
    data: { phase: 'do', branch, task: taskId }
  });

  const stageEvidenceResult = await reconcileDoStageEvidenceIfAvailable(projectRoot, {
    branch,
    runId,
    taskId: taskId,
    task: inspected.task,
    routeDecision,
    options
  });
  if (stageEvidenceResult) {
    return stageEvidenceResult;
  }

  if (routeDecision.blockedReason || routeDecision.toolPermission?.policy === 'deny' || !inspected.task || inspected.gaps.some((gap) => gap.severity === 'blocking')) {
    const routeGap = routeDecision.blockedReason ? [taskGap(taskId, 'agent_router', routeDecision.blockedReason, routeDecision.nextAction)] : [];
    const toolPermissionGap = routeDecision.toolPermission?.policy === 'deny' ? [taskGap(taskId, 'tool_permission', 'Agent router denied required tool permission for this task.', 'Change task scope, tool policy, or route through a permitted profile before execution.')] : [];
    const allGaps = [...routeGap, ...toolPermissionGap, ...inspected.gaps];
    await persistLoopState(projectRoot, runId, {
      status: 'blocked',
      phase: 'do',
      taskId: taskId,
      taskState: buildRuntimeTaskState(inspected.task, 'blocked', 'blocked', allGaps, []),
      validationStatus: 'blocked',
      artifacts: []
    });
    await appendEvent(projectRoot, runId, {
      event: 'gap_detected',
      runId,
      summary: `Task ${taskId} is blocked before implementation.`,
      data: { gaps: allGaps, routeDecision }
    });
    await writeAgentExecutionRecord(projectRoot, buildAgentExecutionRecord({
      runId,
      taskId: taskId,
      agent: 'orchestrator',
      route: routeDecision,
      status: 'blocked',
      delegationId: `P-${taskId}-router-001`,
      evidenceSummary: `Task loop blocked before implementation by router preflight or task gaps with ${allGaps.length} issue(s).`
    }));
    return {
      runId,
      taskId: taskId,
      status: 'blocked',
      task: inspected.task,
      gaps: allGaps,
      requiredArtifacts: [],
      acceptedArtifacts: [],
      routeDecision,
      message: 'Task loop blocked before implementation by router preflight or task gaps.'
    };
  }

  await appendEvent(projectRoot, runId, {
    event: 'task_selected',
    runId,
    summary: `Task selected for ingestion-aware task loop: ${taskId}`,
    data: { task: taskId, title: inspected.task.title, source: inspected.task.source }
  });

  const steps = buildLoopSteps(branch, taskId, options, inspected.task);
  const acceptedArtifacts: string[] = [];
  const gaps: SddTaskGap[] = [];
  let terminalStatus: SingleTaskLoopStatus = 'completed';
  let validationStatus: RunState['validation']['status'] = 'not_run';

  for (const step of steps) {
    const stepRouteDecision = await routeSddTask(projectRoot, { taskId: taskId, branch, agent: step.agent, teamModeEnabled: options.teamModeEnabled, teamModeActivation: options.teamModeActivation, approved: options.approved });
    if (!step.suppliedArtifact) {
      if (!step.required) {
        await appendEvent(projectRoot, runId, {
          event: 'delegation_cancelled',
          runId,
          summary: `${step.agent} artifact not supplied; optional step skipped for ${taskId}`,
          data: { agent: step.agent, expectedArtifact: step.expectedArtifact }
        });
        await writeAgentExecutionRecord(projectRoot, buildAgentExecutionRecord({
          runId,
          taskId: taskId,
          agent: step.agent,
          route: stepRouteDecision,
          status: 'skipped',
          delegationId: `B-${taskId}-${step.agent}-001`,
          evidenceSummary: `${step.agent} artifact was not supplied and the step is optional.`
        }));
        continue;
      }
      const gap = taskGap(taskId, step.agent, `${step.agent} artifact was not supplied; the task loop facade does not invoke external agents directly.`, `Run the ${step.agent} step in Claude Code and provide agent-authored evidence under .sdd/runs/<branch>/do/*.md before closing do-stage evidence.`);
      gaps.push(gap);
      await appendEvent(projectRoot, runId, {
        event: 'delegation_failed',
        runId,
        summary: `${step.agent} artifact missing for ${taskId}`,
        data: { agent: step.agent, expectedArtifact: step.expectedArtifact }
      });
      await writeAgentExecutionRecord(projectRoot, buildAgentExecutionRecord({
        runId,
        taskId: taskId,
        agent: step.agent,
        route: stepRouteDecision,
        status: 'blocked',
        delegationId: `B-${taskId}-${step.agent}-001`,
        evidenceSummary: `${step.agent} artifact was not supplied; execution is blocked before host invocation.`
      }));
      terminalStatus = 'blocked';
      validationStatus = step.agent === 'validator' ? 'blocked' : validationStatus;
      break;
    }

    const result = await runBackgroundExecutor(projectRoot, {
      branch,
      runId,
      taskId: taskId,
      agent: step.agent,
      artifactPath: step.suppliedArtifact,
      delegationId: `B-${taskId}-${step.agent}-001`,
      approved: options.approved
    });

    if (!result.ingestion || result.ingestion.status !== 'accepted' || !result.ingestion.resultStatus) {
      const issueText = result.issues.map((issue) => issue.message).join('; ') || result.message;
      const recommendation = issueText.includes('manual isolation gate') || issueText.includes('requires confirmation')
        ? 'Resolve the manual isolation or approval gate for this high-risk task before ingesting execution artifacts.'
        : `Fix ${step.suppliedArtifact} so the Phase 3 executor can ingest one valid sdd-result block for ${step.agent}/${taskId}.`;
      gaps.push(taskGap(taskId, step.agent, `${step.agent} artifact ${step.suppliedArtifact} could not be ingested: ${issueText}`, recommendation));
      terminalStatus = 'blocked';
      validationStatus = step.agent === 'validator' ? 'blocked' : validationStatus;
      break;
    }

    acceptedArtifacts.push(result.ingestion.artifactPath);

    if (step.agent === 'reviewer') {
      if (result.ingestion.resultStatus === 'PASS') {
        await appendEvent(projectRoot, runId, { event: 'review_passed', runId, summary: `Review passed for ${taskId}`, data: { artifact: result.ingestion.artifactPath } });
      } else {
        await appendEvent(projectRoot, runId, { event: 'review_failed', runId, summary: `Review did not pass for ${taskId}; debugger may be supplied once.`, data: { artifact: result.ingestion.artifactPath, status: result.ingestion.resultStatus } });
        if (!options.debugArtifact) {
          gaps.push(taskGap(taskId, 'debugger', 'Review did not pass and no debugger artifact was supplied.', 'Run one debugger attempt or create a gap report; the task loop allows only one debugger pass.'));
          terminalStatus = result.ingestion.resultStatus === 'BLOCKED' ? 'blocked' : 'failed';
          validationStatus = 'fail';
          break;
        }
      }
    }

    if (step.agent === 'validator') {
      if (result.ingestion.resultStatus === 'PASS') {
        await appendEvent(projectRoot, runId, { event: 'validation_passed', runId, summary: `Validation passed for ${taskId}`, data: { artifact: result.ingestion.artifactPath } });
        validationStatus = 'pass';
      } else if (result.ingestion.resultStatus === 'PASS_WITH_GAPS') {
        await appendEvent(projectRoot, runId, { event: 'validation_passed', runId, summary: `Validation passed with gaps for ${taskId}; task remains blocked until gaps are resolved.`, data: { artifact: result.ingestion.artifactPath, status: result.ingestion.resultStatus } });
        gaps.push(taskGap(taskId, 'validation_gaps', 'Validator returned PASS_WITH_GAPS; the task loop cannot mark the task completed without structured gap evidence.', 'Inspect the validator artifact, resolve or defer each validation gap, then rerun with PASS validation evidence.'));
        validationStatus = 'pass_with_gaps';
        terminalStatus = 'blocked';
      } else {
        await appendEvent(projectRoot, runId, { event: 'validation_failed', runId, summary: `Validation failed for ${taskId}`, data: { artifact: result.ingestion.artifactPath, status: result.ingestion.resultStatus } });
        gaps.push(taskGap(taskId, 'validation', `Validator returned ${result.ingestion.resultStatus}.`, 'Do not mark the task completed; create a gap report or revise the task/plan.'));
        validationStatus = result.ingestion.resultStatus === 'BLOCKED' ? 'blocked' : 'fail';
        terminalStatus = result.ingestion.resultStatus === 'BLOCKED' ? 'blocked' : 'failed';
      }
    }
  }

  if (gaps.length > 0 && terminalStatus !== 'completed') {
    const gapFileName = `gap-report-${taskId}.md`;
    await writeArtifact(projectRoot, runId, gapFileName, renderLoopGapReport(branch, taskId, gaps));
    const gapRef = toBranchStageEvidenceRef(branch, 'do', gapFileName);
    acceptedArtifacts.push(gapRef);
    await appendEvent(projectRoot, runId, {
      event: 'gap_created',
      runId,
      summary: `Gap report created for ${taskId}`,
      data: { artifact: gapRef, gaps }
    });
  }

  const taskState = buildRuntimeTaskState(inspected.task, terminalStatus, validationStatus, gaps, acceptedArtifacts);
  await persistLoopState(projectRoot, runId, {
    status: terminalStatus,
    phase: 'do',
    taskId: taskId,
    taskState,
    validationStatus,
    artifacts: acceptedArtifacts.map((artifactPath) => ({ path: artifactPath, kind: artifactKind(artifactPath), task: taskId, agent: agentFromArtifactPath(artifactPath) }))
  });
  await appendEvent(projectRoot, runId, {
    event: terminalStatus === 'completed' ? 'run_completed' : terminalStatus === 'blocked' ? 'gap_escalated' : 'validation_failed',
    runId,
    summary: `Phase 3.15 ingestion-aware task loop ${terminalStatus} for ${taskId}`,
    data: { task: taskId, artifacts: acceptedArtifacts, gaps }
  });
  if (routeDecision.teamMode.enabled || routeDecision.teamMode.decision !== 'disabled') {
    await writeTeamSessionRecord(projectRoot, buildTeamSessionRecord({
      runId,
      taskId: taskId,
      route: routeDecision,
      status: terminalStatus === 'completed' ? 'completed' : 'blocked',
      artifacts: acceptedArtifacts,
      evidenceSummary: `Team-mode ${routeDecision.teamMode.decision}; task loop ${terminalStatus} with ${acceptedArtifacts.length} artifact(s).`
    }));
  }

  return {
    runId,
    taskId: taskId,
    status: terminalStatus,
    task: inspected.task,
    gaps,
    requiredArtifacts: steps.map((step) => step.expectedArtifact),
    acceptedArtifacts,
    routeDecision,
    message: terminalStatus === 'completed' ? 'Task loop completed through Phase 3 executor artifact ingestion.' : validationStatus === 'pass_with_gaps' ? 'Task loop blocked because validator returned PASS_WITH_GAPS; inspect gap report and stage runtime metadata.' : 'Task loop stopped; inspect gap report and stage runtime metadata.'
  };
}

async function reconcileDoStageEvidenceIfAvailable(projectRoot: string, input: { branch: string; runId: string; taskId: string; task: SddTask | null; routeDecision: AgentRouterDecision; options: SingleTaskLoopOptions }): Promise<SingleTaskLoopResult | null> {
  if (input.options.implementArtifact || input.options.reviewArtifact || input.options.validationArtifact || input.options.debugArtifact || input.routeDecision.blockedReason) {
    return null;
  }
  const decision = await resolveDoLifecycleDecision(projectRoot, input.branch);
  if (!decision) {
    return null;
  }
  const result = await reconcileDoCollaborationClosure(projectRoot, {
    decision,
    runId: input.runId,
    allowedChangedFileRefs: input.task?.affectedFiles ?? []
  });
  const health = result.adjudication.health;
  const status: SingleTaskLoopStatus = doStageLoopStatus(health, result.adjudication.rejection?.reasonCode ?? null);
  const gaps = status === 'completed' ? [] : [taskGap(input.taskId, 'do-stage-runtime', result.adjudication.rejection?.explanation ?? `Do-stage reconciliation returned ${health}.`, result.adjudication.rejection?.requiredNextAction ?? 'Inspect .sdd/runs/<branch>/do/*.md frontmatter, hashes, review verdict, and manager closure recommendation.')];
  const acceptedArtifacts = result.artifactRefs.map((ref) => ref.ref);
  const validationStatus: RunState['validation']['status'] = status === 'completed' ? 'not_run' : status === 'blocked' ? 'blocked' : 'fail';
  const state = await readRunState(projectRoot, result.runId);
  const createdAt = new Date().toISOString();
  await writeRunState(projectRoot, {
    ...state,
    status,
    phase: 'do',
    currentTask: input.taskId,
    taskId: input.taskId,
    tasks: {
      ...state.tasks,
      [input.taskId]: buildRuntimeTaskState(input.task, status, validationStatus, gaps, acceptedArtifacts)
    },
    artifacts: acceptedArtifacts.map((artifactPath) => ({ path: artifactPath, kind: artifactKind(artifactPath), task: input.taskId, agent: agentFromStageEvidenceRef(artifactPath), createdAt })),
    validation: {
      ...state.validation,
      status: validationStatus
    }
  });
  await appendEvent(projectRoot, result.runId, {
    event: 'stage_collaboration_reconciled',
    runId: result.runId,
    summary: `Do-stage evidence reconciliation ${status} for ${input.taskId}.`,
    data: { health, artifactRefs: acceptedArtifacts, projectionRef: result.projectionRef }
  });
  return {
    runId: result.runId,
    taskId: input.taskId,
    status,
    task: input.task,
    gaps,
    requiredArtifacts: ['.sdd/runs/<branch>/do/implementation-vN.md', '.sdd/runs/<branch>/do/code-review-vN.md', '.sdd/runs/<branch>/do/do-manager-vN.md'],
    acceptedArtifacts,
    routeDecision: input.routeDecision,
    message: status === 'completed' ? 'Task loop completed through do-stage runtime reconciliation over .sdd/runs/<branch>/do/*.md evidence.' : 'Task loop stopped after do-stage runtime reconciliation; inspect stage collaboration rejection metadata.'
  };
}

function doStageLoopStatus(health: string, reasonCode: string | null): SingleTaskLoopStatus {
  if (health === 'ready_for_test') {
    return 'completed';
  }
  if (health === 'blocked' || reasonCode === 'missing_refs') {
    return 'blocked';
  }
  return 'failed';
}


async function resolveDoLifecycleDecision(projectRoot: string, branch: string): Promise<LifecycleRiskDecision | null> {
  const existing = await readLifecycleRiskDecisionProjection(projectRoot, { branch });
  return existing?.payload ?? null;
}

function agentFromStageEvidenceRef(ref: string): string {
  const fileName = ref.split('/').pop() ?? ref;
  if (fileName.startsWith('implementation-')) {
    return 'implementer';
  }
  if (fileName.startsWith('code-review-')) {
    return 'reviewer';
  }
  if (fileName.startsWith('do-manager-')) {
    return 'do-manager';
  }
  return 'stage-agent';
}

function buildLoopSteps(branch: string, taskId: string, options: SingleTaskLoopOptions, task: SddTask | null): LoopAgentStep[] {
  const steps: LoopAgentStep[] = [
    { agent: 'implementer', suppliedArtifact: options.implementArtifact, expectedArtifact: toBranchStageEvidenceRef(branch, 'do', `implementation-${taskId}.md`), required: false },
    { agent: 'reviewer', suppliedArtifact: options.reviewArtifact, expectedArtifact: toBranchStageEvidenceRef(branch, 'do', `code-review-${taskId}.md`), required: true }
  ];
  if (options.debugArtifact) {
    steps.push({ agent: 'debugger', suppliedArtifact: options.debugArtifact, expectedArtifact: toBranchStageEvidenceRef(branch, 'do', `debug-${taskId}.md`), required: false });
  }
  steps.push({ agent: 'validator', suppliedArtifact: options.validationArtifact, expectedArtifact: toBranchStageEvidenceRef(branch, 'test', `validation-${taskId}.md`), required: requiresImmediateValidation(task) });
  return steps;
}

function requiresImmediateValidation(task: SddTask | null): boolean {
  return !task || task.requiresVerifyBeforeNext || task.validationTiming === 'task_end';
}

function buildRuntimeTaskState(task: SddTask | null, status: SingleTaskLoopStatus, validationStatus: RunState['validation']['status'], gaps: SddTaskGap[], artifacts: string[]): RunStateTaskRuntime {
  const implementationStatus: NonNullable<RunStateTaskRuntime['implementationStatus']> = status === 'completed' ? 'implemented' : status === 'blocked' ? 'blocked' : 'failed';
  const verificationStatus: NonNullable<RunStateTaskRuntime['verificationStatus']> = verificationStatusForLoop(task, status, validationStatus);
  return {
    status: runtimeTaskStatus(implementationStatus, verificationStatus),
    implementationStatus,
    verificationStatus,
    validationBatch: task?.validationBatch ?? null,
    validationTiming: task?.validationTiming ?? 'task_end',
    requiresVerifyBeforeNext: task?.requiresVerifyBeforeNext ?? true,
    gaps,
    artifacts
  };
}

function verificationStatusForLoop(task: SddTask | null, status: SingleTaskLoopStatus, validationStatus: RunState['validation']['status']): NonNullable<RunStateTaskRuntime['verificationStatus']> {
  if (validationStatus === 'pass') {
    return 'pass';
  }
  if (validationStatus === 'pass_with_gaps') {
    return 'pass_with_gaps';
  }
  if (validationStatus === 'blocked') {
    return 'blocked';
  }
  if (validationStatus === 'fail') {
    return 'failed';
  }
  if (status !== 'completed') {
    return status === 'failed' ? 'failed' : 'blocked';
  }
  return task && !requiresImmediateValidation(task) ? 'pending_batch' : 'not_run';
}

function runtimeTaskStatus(implementationStatus: NonNullable<RunStateTaskRuntime['implementationStatus']>, verificationStatus: NonNullable<RunStateTaskRuntime['verificationStatus']>): string {
  if (implementationStatus === 'implemented' && verificationStatus === 'pending_batch') {
    return 'implemented_pending_validation';
  }
  if (implementationStatus === 'implemented' && verificationStatus === 'pass') {
    return 'implemented_verified';
  }
  if (verificationStatus === 'pass_with_gaps' || verificationStatus === 'blocked') {
    return 'validation_blocked';
  }
  if (implementationStatus === 'failed' || verificationStatus === 'failed') {
    return 'failed';
  }
  return implementationStatus;
}

async function persistLoopState(projectRoot: string, runId: string, input: {
  status: SingleTaskLoopStatus;
  phase: string;
  taskId: string;
  taskState: RunStateTaskRuntime;
  validationStatus: RunState['validation']['status'];
  artifacts: Array<{ path: string; kind: string; task: string; agent: string }>;
}): Promise<void> {
  const state = await readRunState(projectRoot, runId);
  const now = new Date().toISOString();
  const knownArtifactPaths = new Set(state.artifacts.map((artifact) => artifact.path));
  const newArtifacts = input.artifacts
    .filter((artifact) => !knownArtifactPaths.has(artifact.path))
    .map((artifact) => ({ ...artifact, createdAt: now }));
  await writeRunState(projectRoot, {
    ...state,
    status: input.status,
    phase: input.phase,
    currentTask: input.taskId,
    tasks: {
      ...state.tasks,
      [input.taskId]: input.taskState
    },
    artifacts: [...state.artifacts, ...newArtifacts],
    validation: {
      ...state.validation,
      status: input.validationStatus,
      evidence: input.artifacts.filter((artifact) => artifact.kind === 'validation').map((artifact) => artifact.path)
    }
  });
}


function renderLoopGapReport(branch: string, taskId: string, gaps: SddTaskGap[]): string {
  const gapRef = toBranchStageEvidenceRef(branch, 'do', `gap-report-${taskId}.md`);
  return `# Gap Report ${taskId}\n\n\`\`\`sdd-result\ncontract: ${SDD_RESULT_CONTRACT}\nversion: ${SDD_RESULT_VERSION}\nagent: runtime\ntask: ${taskId}\nstatus: BLOCKED\nartifacts:\n  - ${gapRef}\n\`\`\`\n\n## Gaps\n\n${gaps.length > 0 ? gaps.map((gap) => `- [${gap.severity}] ${gap.type} ${gap.field}: ${gap.message} Recommendation: ${gap.recommendation}`).join('\n') : '- No structured gaps were provided; inspect task selection and supplied stage evidence.'}\n`;
}


function agentFromArtifactPath(artifactPath: string): string {
  const kind = artifactKind(artifactPath);
  if (kind === 'implement') {
    return 'implementer';
  }
  if (kind === 'review' || kind === 'validation' || kind === 'debug') {
    return kind === 'debug' ? 'debugger' : kind === 'review' ? 'reviewer' : 'validator';
  }
  if (kind === 'gap-report') {
    return 'runtime';
  }
  return 'unknown';
}


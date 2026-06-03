import { runGoalVerify } from '@sdd-agent-platform/core/verification';
import { renderGoalVerifyResult, renderSingleTaskLoopResult } from '@sdd-agent-platform/core/verification';
import { runSingleTaskLoop } from '@sdd-agent-platform/core/verification';
import { readBranchOption, readOptionalPositionalArgument, readResolvedBranch, readTeamModeActivation } from '../args.js';
import { hasHelpFlag, hasPreflightFlag, readOption } from '../options.js';
import { jsonOutput, wantsJson } from '../renderers/json.js';
import { inspectSddTask, parseSddBranch, type SddTask, type SddTaskModel } from '@sdd-agent-platform/core/sdd-docs';
import { evaluateTaskWorkflowGate } from '@sdd-agent-platform/core/risk';
import { routeSddTask } from '@sdd-agent-platform/core/router';

export interface CliResult {
  exitCode: number;
  output?: string;
  error?: string;
}

export async function handleVerifyCommand(projectRoot: string, command: string | undefined, subcommand: string | undefined, rest: string[]): Promise<CliResult | null> {
  if (command === 'do' && subcommand === 'task') {
    if (hasHelpFlag(rest)) {
      return {
        exitCode: 0,
        output: doTaskUsage()
      };
    }
    const taskInput = rest.find((item) => !item.startsWith('--'));
    if (!taskInput) {
      return {
        exitCode: 2,
        error: doTaskUsage()
      };
    }
    if (hasLegacyDoArtifactFlag(rest)) {
      return {
        exitCode: 2,
        error: 'Legacy artifact flags are no longer supported for sdd do task. Write agent-authored .sdd/runs/<branch>/do/*.md evidence and rerun sdd do task <task_id-or-task_text> --branch <branch>.'
      };
    }
    const taskInputs = splitCommaSeparatedInputs(taskInput);
    if (taskInputs.length === 0) {
      return {
        exitCode: 2,
        error: doTaskUsage()
      };
    }
    if (taskInputs.length > 1) {
      return handleDoTaskBatchCommand(projectRoot, taskInputs, rest);
    }
    if (hasPreflightFlag(rest)) {
      const preflight = await doTaskPreflight(projectRoot, taskInputs[0], rest);
      return {
        exitCode: preflight.status === 'PASS' ? 0 : 1,
        output: wantsJson(rest) ? jsonOutput(preflight, rest) : commandPreflightOutput(preflight, rest)
      };
    }
    const binding = await resolveDoTaskBinding(projectRoot, taskInputs[0], rest);
    if (binding.blockers.length > 0) {
      const preflight = commandPreflightFromBinding(binding, binding.blockers, null);
      return {
        exitCode: 1,
        output: wantsJson(rest) ? jsonOutput(preflight, rest) : commandPreflightOutput(preflight, rest)
      };
    }
    const result = await runSingleTaskLoop(projectRoot, {
      taskId: binding.taskId,
      branch: readBranchOption(rest),
      runId: readOption(rest, '--run') ?? undefined,
      teamModeActivation: readTeamModeActivation(rest),
      approved: rest.includes('--approved')
    });
    const json = wantsJson(rest);
    return {
      exitCode: result.status === 'completed' ? 0 : 1,
      output: json ? jsonOutput(doTaskJsonPayload(result), rest) : renderSingleTaskLoopResult(result)
    };
  }

  if (command === 'verify' && subcommand === 'task') {
    if (hasHelpFlag(rest)) {
      return {
        exitCode: 0,
        output: verifyTaskUsage()
      };
    }
    const taskId = readOptionalPositionalArgument(rest);
    const runId = readOption(rest, '--run');
    if (!taskId) {
      return {
        exitCode: 2,
        error: verifyTaskUsage()
      };
    }
    if (hasLegacyDoArtifactFlag(rest)) {
      return {
        exitCode: 2,
        error: 'Legacy artifact flags are no longer supported for sdd verify task. Use runtime-selected .sdd/runs/<branch>/test/*.md evidence or sdd test close through the /sdd:test bundle.'
      };
    }
    if (hasPreflightFlag(rest)) {
      return {
        exitCode: 0,
        output: commandPreflightOutput('verify task', taskId, rest)
      };
    }
    const result = await runGoalVerify(projectRoot, {
      taskId,
      runId: runId ?? undefined,
      branch: readBranchOption(rest)
    });
    const json = wantsJson(rest);
    return {
      exitCode: result.status === 'PASS' ? 0 : 1,
      output: json ? jsonOutput(result, rest) : renderGoalVerifyResult(result)
    };
  }

  return null;
}

function doTaskJsonPayload(result: Awaited<ReturnType<typeof runSingleTaskLoop>>) {
  const task = result.task ? {
    id: result.task.id,
    title: result.task.title,
    status: result.task.status,
    boundary: result.task.boundary,
    acceptance: result.task.acceptance,
    affectedFiles: result.task.affectedFiles,
    validationCommands: result.task.validationCommands,
    risk: result.task.risk,
    acceptanceRefs: result.task.acceptanceRefs,
    source: result.task.source
  } : null;
  return {
    contract: 'sdd-do-task-cli-result-v1',
    runId: result.runId,
    taskId: result.taskId,
    status: result.status,
    task,
    gaps: result.gaps,
    evidence: {
      pathScope: 'agent-authored .sdd/runs/<branch>/do/*.md evidence; runtime writes runtime.sqlite only',
      requiredRefs: result.requiredArtifacts,
      acceptedRefs: result.acceptedArtifacts
    },
    routeDecision: {
      version: result.routeDecision.version,
      taskId: result.routeDecision.taskId,
      branch: result.routeDecision.branch,
      category: result.routeDecision.category,
      recommendedProfile: result.routeDecision.recommendedProfile,
      autonomyCeiling: result.routeDecision.autonomyCeiling,
      lifecycleGate: result.routeDecision.lifecycleGate,
      lifecycleProfile: result.routeDecision.lifecycleProfile,
      approvalPolicy: result.routeDecision.approvalPolicy,
      primaryReason: result.routeDecision.primaryReason,
      blockedReason: result.routeDecision.blockedReason,
      nextAction: result.routeDecision.nextAction,
      stageRouteBinding: result.routeDecision.stageRouteBinding ?? null,
      teamMode: {
        enabled: result.routeDecision.teamMode.enabled,
        decision: result.routeDecision.teamMode.decision,
        mode: result.routeDecision.teamMode.mode,
        activation: result.routeDecision.teamMode.activation,
        costClass: result.routeDecision.teamMode.costClass,
        reason: result.routeDecision.teamMode.reason,
        blockedReason: result.routeDecision.teamMode.blockedReason
      }
    },
    message: result.message
  };
}
function doTaskUsage(): string {
  return 'Usage: sdd do task <task_id-or-task_text>[,<task_id-or-task_text>...] [--branch <branch>] [--run <run_id>] [--approved] [--team-mode [auto|force|off]] [--no-team-mode] [--preflight] [--json]';
}

function verifyTaskUsage(): string {
  return 'Usage: sdd verify task <task_id> [--run <run_id>] [--branch <branch>] [--preflight] [--json]';
}

function hasLegacyDoArtifactFlag(args: string[]): boolean {
  return args.some((arg) => /^--(implement|review|debug|validation)-artifact$/.test(arg));
}
type DoTaskBindingSource = 'id' | 'title' | 'partial_title' | null;

interface DoTaskBindingResult {
  model: SddTaskModel;
  requestedTask: string;
  taskId: string;
  task: SddTask | null;
  bindingSource: DoTaskBindingSource;
  blockers: string[];
}

interface CommandPreflightResult {
  contract: 'sdd-command-preflight-v1';
  command: string;
  requestedTask: string;
  taskId: string;
  binding: { source: Exclude<DoTaskBindingSource, null>; title: string | null } | null;
  sideEffects: 'none';
  status: 'PASS' | 'BLOCKED';
  blockers: string[];
  nextAction: string | null;
}

interface DoTaskBatchPreflightResult {
  contract: 'sdd-command-preflight-v1';
  command: 'do task';
  requestedTasks: string[];
  taskIds: string[];
  bindings: Array<{ requestedTask: string; taskId: string; source: Exclude<DoTaskBindingSource, null>; title: string | null }>;
  sideEffects: 'none';
  status: 'PASS' | 'BLOCKED';
  blockers: string[];
}

async function handleDoTaskBatchCommand(projectRoot: string, taskInputs: string[], rest: string[]): Promise<CliResult> {
  const runId = readOption(rest, '--run') ?? undefined;
  const preflights = await Promise.all(taskInputs.map((taskInput) => doTaskPreflight(projectRoot, taskInput, rest)));
  const blockers = [
    ...(runId ? ['--run is only supported for a single sdd do task target.'] : []),
    ...preflights.flatMap((preflight) => preflight.blockers.map((blocker) => `${preflight.requestedTask}: ${blocker}`))
  ];
  const preflight = doTaskBatchPreflight(taskInputs, preflights, blockers);
  if (hasPreflightFlag(rest) || blockers.length > 0) {
    return {
      exitCode: preflight.status === 'PASS' ? 0 : 1,
      output: wantsJson(rest) ? jsonOutput(preflight, rest) : renderDoTaskBatchPreflight(preflight)
    };
  }

  const results = [];
  for (const item of preflights) {
    results.push(await runSingleTaskLoop(projectRoot, {
      taskId: item.taskId,
      branch: readBranchOption(rest),
      teamModeActivation: readTeamModeActivation(rest),
      approved: rest.includes('--approved')
    }));
  }
  const payload = doTaskBatchJsonPayload(taskInputs, results);
  return {
    exitCode: payload.status === 'completed' ? 0 : 1,
    output: wantsJson(rest) ? jsonOutput(payload, rest) : results.map(renderSingleTaskLoopResult).join('\n\n---\n\n')
  };
}

function doTaskBatchPreflight(taskInputs: string[], preflights: CommandPreflightResult[], blockers: string[]): DoTaskBatchPreflightResult {
  return {
    contract: 'sdd-command-preflight-v1',
    command: 'do task',
    requestedTasks: taskInputs,
    taskIds: preflights.map((preflight) => preflight.taskId),
    bindings: preflights.flatMap((preflight) => preflight.binding ? [{
      requestedTask: preflight.requestedTask,
      taskId: preflight.taskId,
      source: preflight.binding.source,
      title: preflight.binding.title
    }] : []),
    sideEffects: 'none',
    status: blockers.length > 0 ? 'BLOCKED' : 'PASS',
    blockers
  };
}

function doTaskBatchJsonPayload(taskInputs: string[], results: Array<Awaited<ReturnType<typeof runSingleTaskLoop>>>) {
  return {
    contract: 'sdd-do-task-batch-cli-result-v1',
    requestedTasks: taskInputs,
    taskIds: results.map((result) => result.taskId),
    status: results.every((result) => result.status === 'completed') ? 'completed' : 'blocked',
    evidence: {
      pathScope: 'agent-authored .sdd/runs/<branch>/do/*.md evidence; runtime writes runtime.sqlite only'
    },
    results: results.map(doTaskJsonPayload)
  };
}

function renderDoTaskBatchPreflight(preflight: DoTaskBatchPreflightResult): string {
  const bindings = preflight.bindings.length > 0 ? `\nbindings:\n${preflight.bindings.map((binding) => `- ${binding.source}:${binding.requestedTask}->${binding.taskId}`).join('\n')}` : '';
  const blockers = preflight.blockers.length > 0 ? `\nblockers=${preflight.blockers.length}\n${preflight.blockers.map((blocker) => `- ${blocker}`).join('\n')}` : '';
  return `SDD command preflight ${preflight.status}\ncommand=${preflight.command}\ntasks=${preflight.taskIds.join(',')}${bindings}\nside_effects=${preflight.sideEffects}${blockers}`;
}

function splitCommaSeparatedInputs(value: string): string[] {
  return [...new Set(value.split(',').map((item) => item.trim()).filter((item) => item.length > 0))];
}

async function doTaskPreflight(projectRoot: string, taskInput: string, args: string[]): Promise<CommandPreflightResult> {
  const binding = await resolveDoTaskBinding(projectRoot, taskInput, args);
  const blockers = [...binding.blockers];
  if (binding.task) {
    const inspected = inspectSddTask(binding.model, binding.taskId);
    blockers.push(...inspected.gaps.filter((gap) => gap.severity === 'blocking').map((gap) => `${gap.field}: ${gap.message}`));
    blockers.push(...dependencyBlockingReasonsForTask(binding.model, binding.taskId));
    const workflowGate = evaluateTaskWorkflowGate({ task: binding.task, taskId: binding.taskId, approved: args.includes('--approved') });
    if (workflowGate.blocksRoute) {
      blockers.push(workflowGate.primaryReason);
    }
  }
  const routeDecision = await routeSddTask(projectRoot, {
    taskId: binding.taskId,
    branch: readBranchOption(args),
    teamModeActivation: readTeamModeActivation(args),
    approved: args.includes('--approved'),
    recordBinding: false,
    enforceLifecycleStage: true
  });
  if (routeDecision.blockedReason) {
    blockers.push(routeDecision.blockedReason);
  }
  return commandPreflightFromBinding(binding, blockers, routeDecision.blockedReason ? routeDecision.nextAction : null);
}

async function resolveDoTaskBinding(projectRoot: string, taskInput: string, args: string[]): Promise<DoTaskBindingResult> {
  const branch = await readResolvedBranch(projectRoot, args);
  const model = await parseSddBranch(projectRoot, branch);
  const byId = model.tasks.find((task) => task.id === taskInput) ?? null;
  if (byId) {
    return { model, requestedTask: taskInput, taskId: byId.id, task: byId, bindingSource: 'id', blockers: [] };
  }
  const normalizedInput = normalizeTaskBindingText(taskInput);
  const exactTitleMatches = model.tasks.filter((task) => task.title && normalizeTaskBindingText(task.title) === normalizedInput);
  if (exactTitleMatches.length === 1) {
    const task = exactTitleMatches[0];
    return { model, requestedTask: taskInput, taskId: task.id, task, bindingSource: 'title', blockers: [] };
  }
  if (exactTitleMatches.length > 1) {
    return unresolvedTaskBinding(model, taskInput, exactTitleMatches);
  }
  const partialTitleMatches = model.tasks.filter((task) => {
    const normalizedTitle = task.title ? normalizeTaskBindingText(task.title) : '';
    return normalizedTitle.length > 0 && (normalizedTitle.includes(normalizedInput) || normalizedInput.includes(normalizedTitle));
  });
  if (partialTitleMatches.length === 1) {
    const task = partialTitleMatches[0];
    return { model, requestedTask: taskInput, taskId: task.id, task, bindingSource: 'partial_title', blockers: [] };
  }
  if (partialTitleMatches.length > 1) {
    return unresolvedTaskBinding(model, taskInput, partialTitleMatches);
  }
  return { model, requestedTask: taskInput, taskId: taskInput, task: null, bindingSource: null, blockers: [`Task ${taskInput} was not found.`] };
}

function unresolvedTaskBinding(model: SddTaskModel, taskInput: string, matches: SddTask[]): DoTaskBindingResult {
  return {
    model,
    requestedTask: taskInput,
    taskId: taskInput,
    task: null,
    bindingSource: null,
    blockers: [`Task ${taskInput} is ambiguous: ${matches.map((task) => task.id).join(', ')}.`]
  };
}

function commandPreflightFromBinding(binding: DoTaskBindingResult, blockers: string[], nextAction: string | null): CommandPreflightResult {
  return {
    contract: 'sdd-command-preflight-v1',
    command: 'do task',
    requestedTask: binding.requestedTask,
    taskId: binding.taskId,
    binding: binding.bindingSource ? { source: binding.bindingSource, title: binding.task?.title ?? null } : null,
    sideEffects: 'none',
    status: blockers.length > 0 ? 'BLOCKED' : 'PASS',
    blockers,
    nextAction
  };
}

function normalizeTaskBindingText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function dependencyBlockingReasonsForTask(model: Pick<SddTaskModel, 'tasks'>, taskId: string): string[] {
  const task = model.tasks.find((candidate) => candidate.id === taskId) ?? null;
  if (!task) {
    return [`Task ${taskId} was not found.`];
  }
  return task.dependsOn.flatMap((dependencyId) => {
    const dependency = model.tasks.find((candidate) => candidate.id === dependencyId) ?? null;
    if (!dependency) {
      return [`Task ${taskId} depends on ${dependencyId}, but ${dependencyId} was not found.`];
    }
    return dependency.status === 'completed' ? [] : [`Task ${taskId} depends on ${dependency.id}, but ${dependency.id} is not completed.`];
  });
}

function commandPreflightOutput(preflight: CommandPreflightResult | string, taskIdOrArgs: string[] | string, maybeArgs?: string[]): string {
  if (typeof preflight === 'string') {
    const commandName = preflight;
    const taskId = taskIdOrArgs as string;
    const args = maybeArgs ?? [];
    if (wantsJson(args)) {
      return jsonOutput({ contract: 'sdd-command-preflight-v1', command: commandName, taskId, sideEffects: 'none', status: 'PASS' }, args);
    }
    return `SDD command preflight PASS\ncommand=${commandName}\ntask=${taskId}\nside_effects=none`;
  }
  const blockers = preflight.blockers.length > 0 ? `\nblockers=${preflight.blockers.length}\n${preflight.blockers.map((blocker) => `- ${blocker}`).join('\n')}` : '';
  const binding = preflight.binding ? `\nbinding=${preflight.binding.source}:${preflight.requestedTask}->${preflight.taskId}` : '';
  const nextAction = preflight.nextAction ? `\nnext_action=${preflight.nextAction}` : '';
  return `SDD command preflight ${preflight.status}\ncommand=${preflight.command}\ntask=${preflight.taskId}${binding}\nside_effects=${preflight.sideEffects}${blockers}${nextAction}`;
}
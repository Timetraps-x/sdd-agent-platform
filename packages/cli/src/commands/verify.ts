import { runGoalVerify } from '@sdd-agent-platform/core/verification';
import { renderGoalVerifyResult, renderSingleTaskLoopResult } from '@sdd-agent-platform/core/verification';
import { runSingleTaskLoop } from '@sdd-agent-platform/core/verification';
import { readBranchOption, readOptionalPositionalArgument, readResolvedBranch, readTeamModeActivation } from '../args.js';
import { hasHelpFlag, hasPreflightFlag, readOption } from '../options.js';
import { jsonOutput, wantsJson } from '../renderers/json.js';
import { inspectSddTask, parseSddBranch, type SddTaskModel } from '@sdd-agent-platform/core/sdd-docs';
import { evaluateTaskWorkflowGate } from '@sdd-agent-platform/core/risk';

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
    const taskId = rest.find((item) => !item.startsWith('--'));
    if (!taskId) {
      return {
        exitCode: 2,
        error: doTaskUsage()
      };
    }
    if (hasPreflightFlag(rest)) {
      const preflight = await doTaskPreflight(projectRoot, taskId, rest);
      return {
        exitCode: preflight.status === 'PASS' ? 0 : 1,
        output: wantsJson(rest) ? jsonOutput(preflight, rest) : commandPreflightOutput(preflight, rest)
      };
    }
    const result = await runSingleTaskLoop(projectRoot, {
      taskId,
      branch: readBranchOption(rest),
      runId: readOption(rest, '--run') ?? undefined,
      implementArtifact: readOption(rest, '--implement-artifact') ?? undefined,
      reviewArtifact: readOption(rest, '--review-artifact') ?? undefined,
      debugArtifact: readOption(rest, '--debug-artifact') ?? undefined,
      validationArtifact: readOption(rest, '--validation-artifact') ?? undefined,
      teamModeActivation: readTeamModeActivation(rest),
      approved: rest.includes('--approved')
    });
    const json = wantsJson(rest);
    return {
      exitCode: result.status === 'completed' ? 0 : 1,
      output: json ? jsonOutput(result, rest) : renderSingleTaskLoopResult(result)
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
    if (hasPreflightFlag(rest)) {
      return {
        exitCode: 0,
        output: commandPreflightOutput('verify task', taskId, rest)
      };
    }
    const result = await runGoalVerify(projectRoot, {
      taskId,
      runId: runId ?? undefined,
      branch: readBranchOption(rest),
      reviewArtifact: readOption(rest, '--review-artifact') ?? undefined,
      validationArtifact: readOption(rest, '--validation-artifact') ?? undefined
    });
    const json = wantsJson(rest);
    return {
      exitCode: result.status === 'PASS' ? 0 : 1,
      output: json ? jsonOutput(result, rest) : renderGoalVerifyResult(result)
    };
  }

  return null;
}
function doTaskUsage(): string {
  return 'Usage: sdd do task <task_id> [--branch <branch>] [--run <run_id>] [--approved] [--team-mode [auto|force|off]] [--no-team-mode] [--preflight] [--implement-artifact artifacts/path.md] [--review-artifact artifacts/path.md] [--debug-artifact artifacts/path.md] [--validation-artifact artifacts/path.md]';
}

function verifyTaskUsage(): string {
  return 'Usage: sdd verify task <task_id> [--run <run_id>] [--branch <branch>] [--preflight] [--review-artifact artifacts/path.md] [--validation-artifact artifacts/path.md] [--json]';
}

interface CommandPreflightResult {
  contract: 'sdd-command-preflight-v1';
  command: string;
  taskId: string;
  sideEffects: 'none';
  status: 'PASS' | 'BLOCKED';
  blockers: string[];
}

async function doTaskPreflight(projectRoot: string, taskId: string, args: string[]): Promise<CommandPreflightResult> {
  const branch = await readResolvedBranch(projectRoot, args);
  const model = await parseSddBranch(projectRoot, branch);
  const inspected = inspectSddTask(model, taskId);
  const blockers: string[] = [];
  if (!inspected.task) {
    blockers.push(`Task ${taskId} was not found.`);
  }
  if (inspected.task) {
    blockers.push(...inspected.gaps.filter((gap) => gap.severity === 'blocking').map((gap) => `${gap.field}: ${gap.message}`));
    blockers.push(...dependencyBlockingReasonsForTask(model, taskId));
    const workflowGate = evaluateTaskWorkflowGate({ task: inspected.task, taskId, approved: args.includes('--approved') });
    if (workflowGate.blocksRoute) {
      blockers.push(workflowGate.primaryReason);
    }
  }
  return { contract: 'sdd-command-preflight-v1', command: 'do task', taskId, sideEffects: 'none', status: blockers.length > 0 ? 'BLOCKED' : 'PASS', blockers };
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
  return `SDD command preflight ${preflight.status}\ncommand=${preflight.command}\ntask=${preflight.taskId}\nside_effects=${preflight.sideEffects}${blockers}`;
}
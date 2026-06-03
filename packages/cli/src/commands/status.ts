import { getProjectStatus, getStatuslineProjection } from '@sdd-agent-platform/core/status';
import { readBranchContext } from '../args.js';
import { isCompactJson, jsonOutput, wantsJson } from '../renderers/json.js';
import { renderProjectStatus, renderStatuslineProjection } from '../renderers/workflow.js';

export interface CliResult {
  exitCode: number;
  output?: string;
  error?: string;
}

export async function handleStatusCommand(projectRoot: string, command: string | undefined, subcommand: string | undefined, rest: string[]): Promise<CliResult | null> {
  if (command !== 'status' && command !== 'statusline' && command !== 'progress') {
    return null;
  }

  const statusArgs = [subcommand, ...rest].filter((item): item is string => Boolean(item));
  if (command === 'statusline' || command === 'progress' || statusArgs.includes('--statusline')) {
    const projection = await getStatuslineProjection(projectRoot, readBranchContext(statusArgs));
    const json = wantsJson(statusArgs);
    return {
      exitCode: 0,
      output: json ? jsonOutput(projection, statusArgs) : renderStatuslineProjection(projection)
    };
  }
  const result = await getProjectStatus(projectRoot, readBranchContext(statusArgs));
  const json = wantsJson(statusArgs);
  return {
    exitCode: 0,
    output: json ? jsonOutput(isCompactJson(statusArgs) ? summarizeProjectStatus(result) : result, statusArgs) : renderProjectStatus(result)
  };
}

function summarizeProjectStatus(status: Awaited<ReturnType<typeof getProjectStatus>>): Record<string, unknown> {
  return {
    contract: 'sdd-project-status-summary-v1',
    branch: status.branch,
    workflowStatus: status.workflowStatus,
    nextIntent: status.nextIntent,
    recommendedNextCommand: status.recommendedNextCommand,
    context: {
      rawBranch: status.context.rawBranch,
      partition: status.context.partition,
      branchSource: status.context.branchSource,
      specDir: status.context.specDir,
      currentGitBranch: status.context.currentGitBranch,
      workingTreeMatched: status.context.workingTreeMatched
    },
    documents: {
      spec: status.documents.specExists,
      plan: status.documents.planExists,
      tasks: status.documents.tasksExists,
      verify: status.documents.verifyExists,
      planStale: status.documents.planStale,
      tasksStale: status.documents.tasksStale,
      verifyStale: status.documents.verifyStale
    },
    tasks: status.tasks,
    taskRisk: status.taskRisk,
    latestRun: status.latestRun,
    latestRunEvidence: status.latestRunEvidence,
    latestRunStaleReasons: status.latestRunStaleReasons,
    counts: {
      latestRunsByTask: status.latestRunsByTask.length,
      latestEligibleRunsByTask: status.latestEligibleRunsByTask.length,
      latestEligibleSelected: status.latestEligibleRunsByTask.filter((selection) => selection.selected).length,
      latestEligibleRejected: status.latestEligibleRunsByTask.reduce((sum, selection) => sum + selection.rejected.length, 0),
      affectedFileConflicts: status.affectedFileConflicts.length,
      dependencyBlockers: status.dependencyBlockers.length,
      gaps: status.gaps.length,
      durableGaps: status.durableGaps.length
    },
    latestEligibleRunsByTask: status.latestEligibleRunsByTask.slice(0, 20).map((selection) => ({
      taskId: selection.taskId,
      selected: selection.selected ? {
        runId: selection.selected.runId,
        runStatus: selection.selected.runStatus,
        compatibility: selection.selected.compatibility
      } : null,
      candidates: selection.candidates.length,
      rejected: selection.rejected.length
    })),
    affectedFileConflicts: status.affectedFileConflicts.slice(0, 20),
    dependencyBlockers: status.dependencyBlockers.slice(0, 20),
    capabilityHealth: status.capabilityHealth,
    workflowHandoff: status.workflowHandoff,
    fullStageChain: status.fullStageChain,
    runtimeProjectionP0: status.runtimeProjectionP0,
    workflowGateHealth: {
      decisions: status.workflowGateHealth.decisions,
      blocked: status.workflowGateHealth.blocked,
      warnings: status.workflowGateHealth.warnings,
      humanRequired: status.workflowGateHealth.humanRequired,
      statusesByKind: status.workflowGateHealth.statusesByKind,
      evidenceSelection: status.workflowGateHealth.evidenceSelection
    },
    truthReconciliation: status.truthReconciliation
  };
}

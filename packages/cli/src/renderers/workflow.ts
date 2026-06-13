import type { InitProjectResult } from '@sdd-agent-platform/core/status';
import type { ProjectStatus } from '@sdd-agent-platform/core/status';
import type { StatuslineProjection } from '@sdd-agent-platform/core/status';
import type { RunSummary } from '@sdd-agent-platform/core/run-state';
import type { RunInspection } from '@sdd-agent-platform/core/run-state';
import type { LocalRunIndex, LocalRunIndexInspection } from '@sdd-agent-platform/core/run-state';
import type { ShipResult } from '@sdd-agent-platform/core/lifecycle';
import { renderIssuesOrNone, renderWorkflowDocumentGaps } from './issues.js';

type SyncBackInspection = {
  taskId?: string | null;
  runId: string;
  branch: string;
  status: 'blocked' | 'ready' | string;
  reasons: string[];
  staleVerifyRecoveryCommand?: string | null;
  proposalPath?: string | null;
  gaps: Array<{ message: string }>;
  applyPolicy: { requiresApproval: boolean; reasons: string[] };
  capabilityReadiness: {
    status: string;
    requiredDomains: string[];
    accepted: unknown[];
    candidate: unknown[];
    quarantined: unknown[];
    blocked: unknown[];
    authoritativeForApply: boolean;
  };
  taskEvidenceView: {
    source: string;
    latestEligibleRun?: { runId: string } | null;
    compatibility?: string | null;
    candidates: unknown[];
    rejected: unknown[];
    payloads: { active: unknown[]; candidate: unknown[]; rejected: unknown[]; superseded: unknown[] };
  };
  approvalCard: { nextAction: string };
};

type SyncBackApplyResult = {
  inspection: SyncBackInspection;
  taskId: string;
  applied: boolean;
  tasksPath: string;
  message: string;
};

export function renderInitResult(result: InitProjectResult): string {
  const aiEntries = result.aiTools.flatMap((tool) => tool.entries);
  const aiCounts = new Map<string, number>();
  for (const entry of aiEntries) {
    aiCounts.set(entry.status, (aiCounts.get(entry.status) ?? 0) + 1);
  }
  const aiSummary = Array.from(aiCounts.entries()).map(([status, count]) => `${status}=${count}`).join(' ') || 'none';
  const scaffoldedDocuments = result.documents.documents.filter((document) => document.status !== 'skipped');
  const lines = ['SDD init', 'changed'];
  lines.push(`- config ${result.created ? 'created/updated' : 'unchanged'} at ${result.configPath}`);
  lines.push(`- semantic docs ${scaffoldedDocuments.map((document) => `${document.status}:${document.relativePath}`).join(', ') || 'none'}`);
  lines.push(`- ai entries ${aiSummary}`);
  lines.push('decision');
  if (scaffoldedDocuments.length > 0) {
    lines.push(`- legacy_scaffold_branch=${result.documents.branch}`);
    lines.push(`- legacy_spec_dir=${result.documents.root}`);
  }
  lines.push('- sdd init is project-level setup; workflow partition/spec work starts from sdd status and the spec stage');
  lines.push('evidence');
  for (const document of scaffoldedDocuments) {
    lines.push(`- [${document.status}] ${document.relativePath}: ${document.message}`);
  }
  if (aiEntries.length === 0) {
    lines.push('- ai entries skipped');
  } else {
    lines.push(`- ${aiEntries.length} managed AI entry projection(s) checked/applied`);
  }
  lines.push('- doctor checks git repository health; run git init first in fresh temporary projects before relying on doctor/run-index checks');
  lines.push('gaps');
  const driftEntries = aiEntries.filter((entry) => entry.status === 'drifted' || entry.status === 'user-modified' || entry.status === 'foreign' || entry.status === 'conflict');
  if (driftEntries.length === 0) {
    lines.push('- none');
  } else {
    for (const entry of driftEntries) {
      lines.push(`- [${entry.status}] ${entry.relativePath}: ${entry.action ?? entry.message}`);
    }
  }
  lines.push('next');
  lines.push('- sdd status');
  return lines.join('\n');
}

export function renderProjectStatus(status: ProjectStatus): string {
  const lines = [`SDD status for ${status.branch}`];
  const staleDocuments = [
    status.documents.planStale ? 'plan' : null,
    status.documents.tasksStale ? 'tasks' : null,
    status.documents.verifyStale ? 'verify' : null
  ].filter((item): item is string => item !== null);
  const hasDocumentHashes = Boolean(
    status.documents.specHash
    || status.documents.planHash
    || status.documents.tasksHash
    || status.documents.planBasedOnSpecHash
    || status.documents.tasksBasedOnPlanHash
    || status.documents.verifyHash
    || status.documents.verifyBasedOnTasksHash
  );
  lines.push('decision');
  lines.push(`- workflow_status=${status.workflowStatus}`);
  lines.push(`- next_intent stage=${status.nextIntent.stage} intent=${status.nextIntent.intent} semantics=${status.nextIntent.commandSemantics} canonical="${status.nextIntent.canonicalCommand}" hosts=${status.nextIntent.hostProjections.map((projection) => `${projection.host}:${projection.status}${projection.entry ? `:${projection.entry}` : ''}`).join(',')}`);
  lines.push(`- context raw_branch=${status.context.rawBranch} partition=${status.context.partition} source=${status.context.branchSource} spec_dir=${status.context.specDir}`);
  lines.push(`- git current_branch=${status.context.currentGitBranch ?? 'none'} working_tree_matched=${status.context.workingTreeMatched ?? 'unknown'}`);
  lines.push(`- documents spec=${status.documents.specExists} plan=${status.documents.planExists} tasks=${status.documents.tasksExists} verify=${status.documents.verifyExists} stale=${staleDocuments.join(',') || 'none'}`);
  if (hasDocumentHashes) {
    lines.push(`- document_hashes spec=${status.documents.specHash ?? 'none'} plan=${status.documents.planHash ?? 'none'} tasks=${status.documents.tasksHash ?? 'none'} verify=${status.documents.verifyHash ?? 'none'} plan_based_on_spec=${status.documents.planBasedOnSpecHash ?? 'none'} tasks_based_on_plan=${status.documents.tasksBasedOnPlanHash ?? 'none'} verify_based_on_tasks=${status.documents.verifyBasedOnTasksHash ?? 'none'}`);
  }
  lines.push(`- tasks total=${status.tasks.total} pending=${status.tasks.pending} in_progress=${status.tasks.inProgress} completed=${status.tasks.completed} blocked=${status.tasks.blocked} deferred=${status.tasks.deferred} unknown=${status.tasks.unknown} gaps=${status.tasks.gaps}`);
  lines.push(`- task_risk high=${status.taskRisk.highRiskTasks.join(',') || 'none'} medium=${status.taskRisk.mediumRiskTasks.join(',') || 'none'} source_boundary=${status.taskRisk.sourceBoundaryTasks.join(',') || 'none'} context=${status.taskRisk.contextRiskTasks.join(',') || 'none'} token=${status.taskRisk.tokenRiskTasks.join(',') || 'none'} performance=${status.taskRisk.performanceRiskTasks.join(',') || 'none'}`);
  lines.push(`- lifecycle_risk status=${status.lifecycleRisk.status} profile=${status.lifecycleRisk.profile ?? 'none'} approval=${status.lifecycleRisk.approvalPolicy ?? 'none'} input=${status.lifecycleRisk.inputHash ?? 'none'} expected=${status.lifecycleRisk.expectedInputHash}`);
  lines.push(`- capability_health status=${status.capabilityHealth.status} domains=${status.capabilityHealth.baselineDomains.length}/${status.capabilityHealth.requiredProfessionalDomains.length} active=${status.capabilityHealth.activeDomains.join(',') || 'none'} packs=${status.capabilityHealth.activePacks.join(',') || 'none'} sources_quarantined=${status.capabilityHealth.sources.quarantined} sources_denied=${status.capabilityHealth.sources.denied} evidence_candidate=${status.capabilityHealth.evidence.candidate} evidence_quarantined=${status.capabilityHealth.evidence.quarantined} evidence_blocked=${status.capabilityHealth.evidence.blocked}`);
  lines.push(`- workflow_handoff status=${status.workflowHandoff.status} active_stage=${status.workflowHandoff.activeStage?.stage ?? 'none'} latest_stage=${status.workflowHandoff.latestStageRun?.stage ?? 'none'} latest_handoff=${status.workflowHandoff.latestHandoff ? `${status.workflowHandoff.latestHandoff.fromStage}->${status.workflowHandoff.latestHandoff.toStage}:${status.workflowHandoff.latestHandoff.status}` : 'none'} stage_projections=${status.workflowHandoff.projectionCounts.stageRuns} handoff_projections=${status.workflowHandoff.projectionCounts.handoffs}`);
  lines.push(`- context_offload level=${status.contextRuntime.level} action=${status.contextRuntime.action} load_signals=${status.contextRuntime.loadSignals} offload_decisions=${status.contextRuntime.offloadDecisions} dispatch_refs=${status.contextRuntime.dispatchRefs}`);
  lines.push(`- subagent_dispatch status=${status.subagentDispatches.status} dispatches=${status.subagentDispatches.dispatches} blocking_open=${status.subagentDispatches.blockingOpen} failed=${status.subagentDispatches.failed} stale=${status.subagentDispatches.stale} completed=${status.subagentDispatches.completed} archived=${status.subagentDispatches.archived} superseded=${status.subagentDispatches.superseded}`);
  if (status.latestEligibleRunsByTask.length > 0) {
    lines.push(`- latest_eligible_runs tasks=${status.latestEligibleRunsByTask.length} selected=${status.latestEligibleRunsByTask.filter((selection) => selection.selected).length} rejected=${status.latestEligibleRunsByTask.reduce((sum, selection) => sum + selection.rejected.length, 0)}`);
    for (const selection of status.latestEligibleRunsByTask) {
      lines.push(`  - task=${selection.taskId} selected=${selection.selected ? `${selection.selected.runId}:${selection.selected.compatibility}` : 'none'} candidates=${selection.candidates.length} rejected=${selection.rejected.map((candidate) => `${candidate.runId}:${candidate.compatibility}:${candidate.reasons.join('|') || 'none'}`).join(';') || 'none'}`);
    }
  }
  if (status.latestRun) {
    lines.push(`- latest_run ${status.latestRun.runId} status=${status.latestRun.status} phase=${status.latestRun.phase ?? 'n/a'} task=${status.latestRun.currentTask ?? 'n/a'} validation=${status.latestRun.validationStatus} sync_back=${status.latestRun.syncBackStatus}`);
    if (status.latestRunEvidence) {
      lines.push(`- latest_run_evidence route_preflight=${status.latestRunEvidence.routePreflight} agent_executions=${status.latestRunEvidence.agentExecutions} team_sessions=${status.latestRunEvidence.teamSessions} worker_runtimes=${status.latestRunEvidence.workerRuntimes} stale_worker_runtimes=${status.latestRunEvidence.staleWorkerRuntimes} artifact_ingestions=${status.latestRunEvidence.artifactIngestions}`);
      if (status.latestRunEvidence.tasksChangedAfterRun && status.latestRun.syncBackStatus !== 'applied') {
        lines.push('- latest_run_evidence may be stale: tasks.md changed after the latest run; inspect the task or rerun before relying on this run.');
      } else if (status.latestRunEvidence.tasksChangedAfterRun) {
        lines.push('- latest_run_evidence tasks.md changed after sync-back apply; task completion state is already recorded.');
      }
    }
  } else {
    lines.push('- latest_run none');
  }
  lines.push('evidence');
  lines.push(`- branch documents loaded from ${status.context.specDir}`);
  lines.push(status.gitRoot
    ? `- git repository detected at ${status.gitRoot}; doctor and run-index checks can use Git repository context`
    : '- doctor and run-index checks expect Git repository context; run git init first in fresh temporary projects');
  renderWorkflowDocumentGaps(lines, status.gaps);
  lines.push(`next ${status.nextIntent.canonicalCommand}`);
  return lines.join('\n');
}

export function renderStatuslineProjection(statusline: StatuslineProjection): string {
  return [
    `sdd ${statusline.branch}`,
    `wf=${statusline.workflow}`,
    `tasks=${statusline.taskHealth}:${statusline.counts.tasks.completed}/${statusline.counts.tasks.total}`,
    `runtime=${statusline.runtimeHealth}`,
    `test=${statusline.testHealth}`,
    `team=${statusline.teamHealth}:${statusline.counts.teamSessions}`,
    `tokens=${statusline.tokenHealth}`,
    `context=${statusline.contextLoad}:${statusline.contextAction}`,
    `subagents=${statusline.subagentHealth}:${statusline.counts.subagentDispatches}`,
    `risk=high:${statusline.taskRisk.highRiskTasks.length},source:${statusline.taskRisk.sourceBoundaryTasks.length},ctx:${statusline.taskRisk.contextRiskTasks.length},tok:${statusline.taskRisk.tokenRiskTasks.length},perf:${statusline.taskRisk.performanceRiskTasks.length}`,
    `cap=${statusline.capabilityHealth}:${statusline.counts.capabilityWarnings}`,
    `evidence=${statusline.evidenceHealth}:${statusline.counts.artifactIngestions}`,
    `run=${statusline.latestRunId ?? 'none'}`,
    `next=${statusline.next}`
  ].join(' | ');
}

export function renderRunList(runs: RunSummary[]): string {
  if (runs.length === 0) {
    return 'No SDD runs found.';
  }
  const lines = ['SDD runs'];
  for (const run of runs) {
    lines.push(`${run.runId}\t${run.status}\tphase=${run.phase ?? 'n/a'}\ttask=${run.currentTask ?? 'n/a'}\tvalidation=${run.validationStatus}\tsync_back=${run.syncBackStatus}\tupdated=${run.updatedAt}`);
  }
  return lines.join('\n');
}

export function renderLocalRunIndex(index: LocalRunIndex): string {
  const lines = [`Local run index ${index.contract}`];
  lines.push(`generated=${index.generatedAt} runs=${index.runs.length} tasks=${index.tasks.length} delegations=${index.delegations.length} artifacts=${index.artifacts.length} waves=${index.waves.length}`);
  for (const run of index.runs) {
    lines.push(`- ${run.runId}: ${run.status} phase=${run.phase ?? 'n/a'} task=${run.currentTask ?? 'n/a'} artifacts=${run.artifactCount} updated=${run.updatedAt}`);
  }
  return lines.join('\n');
}

export function renderLocalRunIndexInspection(inspection: LocalRunIndexInspection): string {
  const lines = [`Local run index ${inspection.valid ? 'valid' : 'invalid'}`];
  lines.push(`path=${inspection.indexPath} exists=${inspection.exists}`);
  if (inspection.index) {
    lines.push(`contract=${inspection.index.contract} runs=${inspection.index.runs.length} tasks=${inspection.index.tasks.length} delegations=${inspection.index.delegations.length} artifacts=${inspection.index.artifacts.length} waves=${inspection.index.waves.length}`);
  }
  renderIssuesOrNone(lines, inspection.issues);
  return lines.join('\n');
}

export function renderRunInspection(inspection: RunInspection): string {
  const lines = [`SDD run ${inspection.summary.runId}`];
  lines.push(`status=${inspection.summary.status} phase=${inspection.summary.phase ?? 'n/a'} task=${inspection.summary.currentTask ?? 'n/a'} updated=${inspection.summary.updatedAt}`);
  lines.push(`validation=${inspection.validation.status} evidence=${inspection.validation.evidence.join(',') || 'none'}`);
  lines.push(`sync_back=${inspection.syncBack.status} proposal=${inspection.syncBack.proposalPath ?? 'none'}`);
  lines.push(`task_run_evidence=${inspection.taskRunEvidence.version} gaps=${inspection.taskRunEvidence.gaps.length} sync_back=${inspection.taskRunEvidence.syncBackProposal ?? 'none'}`);
  if (inspection.taskEvidenceView) {
    const evidence = inspection.taskEvidenceView;
    lines.push(`task_evidence_view=${evidence.contract} source=${evidence.source} latest_eligible=${evidence.latestEligibleRun?.runId ?? 'none'} compatibility=${evidence.compatibility ?? 'none'} candidates=${evidence.candidates.length} rejected=${evidence.rejected.length}`);
    lines.push(`task_evidence_payloads active=${evidence.payloads.active.length} candidate=${evidence.payloads.candidate.length} rejected=${evidence.payloads.rejected.length} superseded=${evidence.payloads.superseded.length}`);
  }
  lines.push(`artifacts=${inspection.artifacts.length}`);
  for (const artifact of inspection.artifacts) {
    lines.push(`- ${artifact.path} kind=${artifact.kind} task=${artifact.task ?? 'n/a'} agent=${artifact.agent ?? 'n/a'}`);
  }
  lines.push(`artifact_ingestions=${inspection.artifactIngestions.length}`);
  for (const ingestion of inspection.artifactIngestions) {
    lines.push(`- ${ingestion.delegationId} ${ingestion.status} artifact=${ingestion.artifactPath} result=${ingestion.resultStatus ?? 'n/a'} delegation=${ingestion.delegationStatus ?? 'n/a'}`);
  }
  lines.push(`agent_executions=${inspection.agentExecutions.length}`);
  for (const execution of inspection.agentExecutions) {
    lines.push(`- ${execution.executionId} profile=${execution.profile} status=${execution.status} task=${execution.taskId} artifacts=${execution.artifacts.join(',') || 'none'}`);
  }
  lines.push(`team_sessions=${inspection.teamSessions.length}`);
  for (const session of inspection.teamSessions) {
    lines.push(`- ${session.teamId} status=${session.status} mode=${session.teamMode.mode} activation=${session.teamMode.activation} cost=${session.teamMode.costClass} chief=${session.chiefProfile} members=${session.memberProfiles.join(',') || 'none'} artifacts=${session.artifacts.join(',') || 'none'}`);
  }
  lines.push(`worker_runtimes=${inspection.workerRuntimes.length}`);
  for (const runtime of inspection.workerRuntimes) {
    lines.push(`- ${runtime.runtimeId} status=${runtime.status} task=${runtime.taskId} agent=${runtime.agent} delegation=${runtime.delegationId} lease_expires=${runtime.leaseExpiresAt}`);
  }
  lines.push(`events=${inspection.eventCount}`);
  for (const event of inspection.recentEvents) {
    lines.push(`- ${event.time} ${event.event}${event.summary ? `: ${event.summary}` : ''}`);
  }
  return lines.join('\n');
}

export function renderSyncBackInspection(inspection: SyncBackInspection): string {
  const taskId = inspection.taskId ?? 'n/a';
  const lines = [`SDD sync-back ${taskId}`];
  lines.push('');
  lines.push(syncBackResultSentence(inspection));
  lines.push('');
  lines.push('Why:');
  lines.push(`- ${primarySyncBackReason(inspection)}`);
  lines.push(`- capability_readiness=${syncBackCapabilitySummary(inspection)}`);
  lines.push(`- task_evidence source=${inspection.taskEvidenceView.source} latest_eligible=${inspection.taskEvidenceView.latestEligibleRun?.runId ?? 'none'} compatibility=${inspection.taskEvidenceView.compatibility ?? 'none'} candidates=${inspection.taskEvidenceView.candidates.length} rejected=${inspection.taskEvidenceView.rejected.length} payloads=active:${inspection.taskEvidenceView.payloads.active.length},candidate:${inspection.taskEvidenceView.payloads.candidate.length},rejected:${inspection.taskEvidenceView.payloads.rejected.length},superseded:${inspection.taskEvidenceView.payloads.superseded.length}`);
  lines.push('');
  lines.push('Next:');
  lines.push(`- ${nextSyncBackAction(inspection)}`);
  return lines.join('\n');
}

export function renderSyncBackApplyResult(result: SyncBackApplyResult): string {
  const inspection = result.inspection;
  const taskId = inspection.taskId ?? result.taskId;
  const lines = [`SDD sync-back apply ${taskId}`];
  lines.push('');
  lines.push(result.applied ? 'Sync-back applied.' : 'Sync-back was not applied.');
  lines.push('');
  lines.push('Why:');
  lines.push(`- ${result.applied ? `Task status and sync-back note were written to ${result.tasksPath}.` : result.message}`);
  lines.push('');
  lines.push('Next:');
  lines.push(`- ${result.applied ? `Run sdd status --branch ${inspection.branch} to inspect the next workflow intent.` : nextSyncBackAction(inspection)}`);
  return lines.join('\n');
}

function syncBackResultSentence(inspection: SyncBackInspection): string {
  if (inspection.status === 'blocked') {
    return 'Diagnostic sync-back is blocked before recovery/replay apply.';
  }
  if (inspection.applyPolicy.requiresApproval) {
    return 'Diagnostic sync-back recovery is available and needs review before apply.';
  }
  return 'Diagnostic sync-back recovery is available for explicit apply.';
}

function primarySyncBackReason(inspection: SyncBackInspection): string {
  if (inspection.reasons.length > 0) {
    return inspection.reasons[0];
  }
  if (inspection.staleVerifyRecoveryCommand) {
    return `verify.md is stale for ${inspection.taskId ?? inspection.runId}.`;
  }
  if (inspection.gaps.length > 0) {
    return inspection.gaps[0].message;
  }
  if (inspection.applyPolicy.reasons.length > 0) {
    return inspection.applyPolicy.reasons[0];
  }
  if (inspection.applyPolicy.requiresApproval) {
    return 'This diagnostic recovery can write tasks.md, but the apply policy requires review first.';
  }
  return 'Validation evidence and sync-back proposal are available for explicit diagnostic recovery.';
}

function syncBackCapabilitySummary(inspection: SyncBackInspection): string {
  const readiness = inspection.capabilityReadiness;
  return `status=${readiness.status}; required=${readiness.requiredDomains.join(',') || 'none'}; accepted=${readiness.accepted.length}; candidate=${readiness.candidate.length}; quarantined=${readiness.quarantined.length}; blocked=${readiness.blocked.length}; authoritative=${readiness.authoritativeForApply}`;
}

function nextSyncBackAction(inspection: SyncBackInspection): string {
  if (inspection.staleVerifyRecoveryCommand) {
    return `${inspection.staleVerifyRecoveryCommand} only if you are intentionally repairing stale verify.md after reviewed task-contract changes.`;
  }
  if (inspection.status === 'ready') {
    const approvedFlag = inspection.applyPolicy.requiresApproval ? ' --approved' : '';
    const command = `sdd sync-back apply ${inspection.runId} --branch ${inspection.branch} --task ${inspection.taskId ?? 'TASK'}${approvedFlag}`;
    return inspection.applyPolicy.requiresApproval
      ? `For diagnostic/recovery replay only: review ${inspection.proposalPath ?? 'the sync-back proposal'} and apply policy, then run ${command}.`
      : `For diagnostic/recovery replay only, run ${command}.`;
  }
  return inspection.approvalCard.nextAction;
}

export function renderShipResult(result: ShipResult): string {
  const blockedCheck = result.checks.find((check) => check.status === 'BLOCKED');
  const lines = [`SDD ship ${result.branch}`];
  lines.push('');
  lines.push(result.status === 'PASS' ? (result.dryRun ? 'Ship dry-run passed.' : 'Ship completed.') : 'Blocked before ship.');
  lines.push('');
  lines.push('Why:');
  lines.push(`- ${blockedCheck?.message ?? 'All ship readiness checks passed.'}`);
  lines.push(`- capability_health=${result.projectStatus.capabilityHealth.status}; release_critical=${result.projectStatus.capabilityHealth.releaseCriticalGaps?.join(',') || 'none'}`);
  lines.push('');
  lines.push('Next:');
  lines.push(`- ${blockedCheck?.nextAction ?? result.nextActions[0] ?? 'No ship action is required.'}`);
  return lines.join('\n');
}


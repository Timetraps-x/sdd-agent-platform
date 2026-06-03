import type { InitProjectResult } from '@sdd-agent-platform/core/status';
import type { ProjectStatus } from '@sdd-agent-platform/core/status';
import type { StatuslineProjection } from '@sdd-agent-platform/core/status';
import type { RunSummary } from '@sdd-agent-platform/core/run-state';
import type { RunInspection } from '@sdd-agent-platform/core/run-state';
import type { LocalRunIndex, LocalRunIndexInspection } from '@sdd-agent-platform/core/run-state';
import type { ShipResult } from '@sdd-agent-platform/core/lifecycle';
import { renderIssuesOrNone, renderWorkflowDocumentGaps } from './issues.js';

export function renderInitResult(result: InitProjectResult): string {
  const aiEntries = result.aiTools.flatMap((tool) => tool.entries);
  const aiCounts = new Map<string, number>();
  for (const entry of aiEntries) {
    aiCounts.set(entry.status, (aiCounts.get(entry.status) ?? 0) + 1);
  }
  const aiSummary = Array.from(aiCounts.entries()).map(([status, count]) => `${status}=${count}`).join(' ') || 'none';
  const skillImportCounts = new Map<string, number>();
  for (const entry of result.skillImports) {
    skillImportCounts.set(entry.status, (skillImportCounts.get(entry.status) ?? 0) + 1);
  }
  const skillImportSummary = Array.from(skillImportCounts.entries()).map(([status, count]) => `${status}=${count}`).join(' ') || 'none';
  const scaffoldedDocuments = result.documents.documents.filter((document) => document.status !== 'skipped');
  const lines = ['SDD init', 'changed'];
  lines.push(`- config ${result.created ? 'created/updated' : 'unchanged'} at ${result.configPath}`);
  lines.push(`- semantic docs ${scaffoldedDocuments.map((document) => `${document.status}:${document.relativePath}`).join(', ') || 'none'}`);
  lines.push(`- ai entries ${aiSummary}`);
  lines.push(`- skill imports ${skillImportSummary}`);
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
  if (result.skillImports.length > 0) {
    lines.push(`- ${result.skillImports.length} external skill import request(s) checked/applied`);
  }
  lines.push('- doctor checks git repository health; run git init first in fresh temporary projects before relying on doctor/run-index checks');
  lines.push('gaps');
  const driftEntries = aiEntries.filter((entry) => entry.status === 'drifted' || entry.status === 'user-modified' || entry.status === 'foreign' || entry.status === 'conflict');
  const blockedSkillImports = result.skillImports.filter((entry) => entry.status === 'blocked');
  if (driftEntries.length === 0 && blockedSkillImports.length === 0) {
    lines.push('- none');
  } else {
    for (const entry of driftEntries) {
      lines.push(`- [${entry.status}] ${entry.relativePath}: ${entry.action ?? entry.message}`);
    }
    for (const entry of blockedSkillImports) {
      lines.push(`- [blocked] ${entry.capabilityId}: ${entry.issues.join('; ') || 'skill import blocked'}`);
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
    || status.documents.verifyHash
  );
  lines.push('decision');
  lines.push(`- workflow_status=${status.workflowStatus}`);
  lines.push(`- next_intent bundle=${status.nextIntent.bundle} target=${status.nextIntent.targetRuntimeStage} resume=${status.nextIntent.resumeMode} stage=${status.nextIntent.stage} intent=${status.nextIntent.intent} semantics=${status.nextIntent.commandSemantics} canonical="${status.nextIntent.canonicalCommand}" display="${status.nextIntent.displayCommand}" hosts=${status.nextIntent.hostProjections.map((projection) => `${projection.host}:${projection.status}${projection.entry ? `:${projection.entry}` : ''}`).join(',')}`);
  lines.push(`- context raw_branch=${status.context.rawBranch} partition=${status.context.partition} source=${status.context.branchSource} spec_dir=${status.context.specDir}`);
  lines.push(`- git current_branch=${status.context.currentGitBranch ?? 'none'} working_tree_matched=${status.context.workingTreeMatched ?? 'unknown'}`);
  lines.push(`- documents spec=${status.documents.specExists} plan=${status.documents.planExists} tasks=${status.documents.tasksExists} verify=${status.documents.verifyExists} stale=${staleDocuments.join(',') || 'none'}`);
  if (hasDocumentHashes) {
    lines.push(`- document_hashes spec=${status.documents.specHash ?? 'none'} plan=${status.documents.planHash ?? 'none'} tasks=${status.documents.tasksHash ?? 'none'} verify=${status.documents.verifyHash ?? 'none'}`);
  }
  lines.push(`- tasks total=${status.tasks.total} pending=${status.tasks.pending} in_progress=${status.tasks.inProgress} completed=${status.tasks.completed} blocked=${status.tasks.blocked} deferred=${status.tasks.deferred} unknown=${status.tasks.unknown} gaps=${status.tasks.gaps}`);
  lines.push(`- task_risk high=${status.taskRisk.highRiskTasks.join(',') || 'none'} medium=${status.taskRisk.mediumRiskTasks.join(',') || 'none'} source_boundary=${status.taskRisk.sourceBoundaryTasks.join(',') || 'none'} context=${status.taskRisk.contextRiskTasks.join(',') || 'none'} token=${status.taskRisk.tokenRiskTasks.join(',') || 'none'} performance=${status.taskRisk.performanceRiskTasks.join(',') || 'none'}`);
  lines.push(`- lifecycle_risk status=${status.lifecycleRisk.status} profile=${status.lifecycleRisk.profile ?? 'none'} approval=${status.lifecycleRisk.approvalPolicy ?? 'none'} input=${status.lifecycleRisk.inputHash ?? 'none'} expected=${status.lifecycleRisk.expectedInputHash}`);
  lines.push(`- capability_health status=${status.capabilityHealth.status} domains=${status.capabilityHealth.baselineDomains.length}/${status.capabilityHealth.requiredProfessionalDomains.length} active=${status.capabilityHealth.activeDomains.join(',') || 'none'} packs=${status.capabilityHealth.activePacks.join(',') || 'none'} sources_quarantined=${status.capabilityHealth.sources.quarantined} sources_denied=${status.capabilityHealth.sources.denied} evidence_candidate=${status.capabilityHealth.evidence.candidate} evidence_quarantined=${status.capabilityHealth.evidence.quarantined} evidence_blocked=${status.capabilityHealth.evidence.blocked}`);
  lines.push(`- workflow_handoff status=${status.workflowHandoff.status} active_stage=${status.workflowHandoff.activeStage?.stage ?? 'none'} latest_stage=${status.workflowHandoff.latestStageRun?.stage ?? 'none'} latest_handoff=${status.workflowHandoff.latestHandoff ? `${status.workflowHandoff.latestHandoff.fromStage}->${status.workflowHandoff.latestHandoff.toStage}:${status.workflowHandoff.latestHandoff.status}` : 'none'} stage_projections=${status.workflowHandoff.projectionCounts.stageRuns} handoff_projections=${status.workflowHandoff.projectionCounts.handoffs}`);
  lines.push(`- full_stage_chain status=${status.fullStageChain.status} completed=${status.fullStageChain.projectionCounts.completedStages}/${status.fullStageChain.stages.length} contracts=${status.fullStageChain.projectionCounts.validatedCollaborationContracts}/${status.fullStageChain.stages.length} adjudications=${status.fullStageChain.projectionCounts.adjudications} handoffs=${status.fullStageChain.projectionCounts.handoffs} final=${status.fullStageChain.finalHealth ?? 'none'}`);
  lines.push(`- runtime_projection_p0 status=${status.runtimeProjectionP0.status} inventory=${status.runtimeProjectionP0.inventory.length} ref_hash_registry=${status.runtimeProjectionP0.refHashRegistry.status} registry_staleness=${status.runtimeProjectionP0.refHashRegistry.envelopeStaleness} stale_refs=${status.runtimeProjectionP0.refHashRegistry.staleRefs.length}`);
  lines.push(`- gate_evidence source=${status.workflowGateHealth.evidenceSelection.source} pointer=${status.workflowGateHealth.evidenceSelection.selectionPointerRef ?? 'none'} evidence_set=${status.workflowGateHealth.evidenceSelection.acceptedEvidenceSetRef ?? 'none'} selected=${status.workflowGateHealth.evidenceSelection.selectedRefs.length} ignored=${status.workflowGateHealth.evidenceSelection.ignoredRefs.length} ignored_rejected=${status.workflowGateHealth.evidenceSelection.ignoredCounts.rejected} ignored_superseded=${status.workflowGateHealth.evidenceSelection.ignoredCounts.superseded} ignored_quarantined=${status.workflowGateHealth.evidenceSelection.ignoredCounts.quarantined} ignored_stale=${status.workflowGateHealth.evidenceSelection.ignoredCounts.stale} reasons=${status.workflowGateHealth.evidenceSelection.selectionReasons.join('|') || 'none'}`);
  lines.push(status.truthReconciliation ? `- truth_reconciliation change=${status.truthReconciliation.changeKind} impact=${status.truthReconciliation.semanticImpact} owner=${status.truthReconciliation.ownerStage}-manager frontier=${status.truthReconciliation.minimalFrontier.join('>') || 'none'} preserves=${status.truthReconciliation.preservesEvidenceRefs.length} supersedes=${status.truthReconciliation.supersedesEvidenceRefs.length} next="${status.truthReconciliation.nextIntent.canonicalCommand}" reasons=${status.truthReconciliation.reasons.join('|') || 'none'}` : '- truth_reconciliation none');
  lines.push(`- context_offload level=${status.contextRuntime.level} action=${status.contextRuntime.action} load_signals=${status.contextRuntime.loadSignals} offload_decisions=${status.contextRuntime.offloadDecisions} dispatch_refs=${status.contextRuntime.dispatchRefs}`);
  lines.push(`- subagent_dispatch status=${status.subagentDispatches.status} dispatches=${status.subagentDispatches.dispatches} blocking_open=${status.subagentDispatches.blockingOpen} failed=${status.subagentDispatches.failed} stale=${status.subagentDispatches.stale} completed=${status.subagentDispatches.completed} archived=${status.subagentDispatches.archived} superseded=${status.subagentDispatches.superseded}`);
  if (status.latestEligibleRunsByTask.length > 0) {
    lines.push(`- latest_eligible_runs tasks=${status.latestEligibleRunsByTask.length} selected=${status.latestEligibleRunsByTask.filter((selection) => selection.selected).length} rejected=${status.latestEligibleRunsByTask.reduce((sum, selection) => sum + selection.rejected.length, 0)}`);
    for (const selection of status.latestEligibleRunsByTask) {
      lines.push(`  - task=${selection.taskId} selected=${selection.selected ? `${selection.selected.runId}:${selection.selected.compatibility}` : 'none'} candidates=${selection.candidates.length} rejected=${selection.rejected.map((candidate) => `${candidate.runId}:${candidate.compatibility}:${candidate.reasons.join('|') || 'none'}`).join(';') || 'none'}`);
    }
  }
  if (status.latestRun) {
    lines.push(`- latest_run ${status.latestRun.runId} status=${status.latestRun.status} phase=${status.latestRun.phase ?? 'n/a'} task=${status.latestRun.currentTask ?? 'n/a'} validation=${status.latestRun.validationStatus} elapsed_ms=${status.latestRun.durationBreakdown.elapsedDurationMs} slow_reason=${status.latestRun.durationBreakdown.slowReason}`);
    if (status.latestRunEvidence) {
      lines.push(`- latest_run_evidence route_preflight=${status.latestRunEvidence.routePreflight} agent_executions=${status.latestRunEvidence.agentExecutions} team_sessions=${status.latestRunEvidence.teamSessions} worker_runtimes=${status.latestRunEvidence.workerRuntimes} stale_worker_runtimes=${status.latestRunEvidence.staleWorkerRuntimes} artifact_ingestions=${status.latestRunEvidence.artifactIngestions}`);
      if (status.latestRunEvidence.tasksChangedAfterRun) {
        lines.push('- latest_run_evidence may be stale: tasks.md changed after the latest run; inspect the task or rerun before relying on this run.');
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
    lines.push(`${run.runId}\t${run.status}\tphase=${run.phase ?? 'n/a'}\ttask=${run.currentTask ?? 'n/a'}\tvalidation=${run.validationStatus}\tupdated=${run.updatedAt}`);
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
  lines.push(`duration elapsed_ms=${inspection.summary.durationBreakdown.elapsedDurationMs} active_ms=${inspection.summary.durationBreakdown.activeRuntimeDurationMs} validation_ms=${inspection.summary.durationBreakdown.validationDurationMs} waiting_ms=${inspection.summary.durationBreakdown.waitingDurationMs} blocked_ms=${inspection.summary.durationBreakdown.blockedDurationMs} slow_reason=${inspection.summary.durationBreakdown.slowReason}`);
  for (const contributor of inspection.summary.durationBreakdown.topContributors) {
    lines.push(`- duration ${contributor.kind} ${contributor.durationMs}ms ${contributor.reason}`);
  }
  lines.push(`validation=${inspection.validation.status} evidence=${inspection.validation.evidence.join(',') || 'none'}`);
  lines.push(`task_run_evidence=${inspection.taskRunEvidence.version} gaps=${inspection.taskRunEvidence.gaps.length}`);
  if (inspection.taskEvidenceView) {
    const evidence = inspection.taskEvidenceView;
    lines.push(`task_evidence_view=${evidence.contract} source=${evidence.source} latest_eligible=${evidence.latestEligibleRun?.runId ?? 'none'} compatibility=${evidence.compatibility ?? 'none'} candidates=${evidence.candidates.length} rejected=${evidence.rejected.length}`);
    lines.push(`task_evidence_payloads active=${evidence.payloads.active.length} candidate=${evidence.payloads.candidate.length} partial=${evidence.payloads.partial.length} active_attempt=${evidence.payloads.active_attempt.length} rejected=${evidence.payloads.rejected.length} superseded=${evidence.payloads.superseded.length} quarantined=${evidence.payloads.quarantined.length} stale=${evidence.payloads.stale.length}`);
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


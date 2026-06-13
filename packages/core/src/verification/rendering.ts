import type { SddTask, SddTaskGap } from '../sdd-docs/task-parser.js';
import { appendTaskGaps } from '../sdd-docs/task-rendering.js';

export type TaskEvidenceJudgmentStatus = 'PASS' | 'PASS_WITH_GAPS' | 'FAIL' | 'BLOCKED';
export type HarnessVerifyStatus = 'PASS' | 'GAPS' | 'BLOCKED' | 'HUMAN_NEEDED';
export type SingleTaskLoopStatus = 'completed' | 'blocked' | 'failed';


interface AcceptanceCoverageItemLike {
  acceptance: string;
  status: string;
  evidence: string;
}

export interface TaskEvidenceJudgmentResultLike {
  runId: string;
  taskId: string;
  status: TaskEvidenceJudgmentStatus;
  standardStatus: HarnessVerifyStatus;
  task: SddTask | null;
  reviewArtifact: string | null;
  validationArtifact: string | null;
  coverageArtifactPath: string;
  acceptanceCoverage: AcceptanceCoverageItemLike[];
  commands: string[];
  plannedCommands?: string[];
  executedCommands?: string[];
  gaps: SddTaskGap[];
  message: string;
}

export interface SingleTaskLoopResultLike {
  runId: string | null;
  taskId: string;
  status: SingleTaskLoopStatus;
  task: SddTask | null;
  gaps: SddTaskGap[];
  requiredArtifacts: string[];
  acceptedArtifacts: string[];
  routeDecision: {
    category: string;
    recommendedProfile: string | null;
    autonomyCeiling: string;
    teamMode: {
      decision: string;
      mode: string;
      activation: string;
      costClass: string;
    };
  };
  message: string;
}

export function renderTaskEvidenceJudgmentResult(result: TaskEvidenceJudgmentResultLike): string {
  const lines = ['SDD execute evidence judgment result', 'changed'];
  lines.push(`- acceptance coverage written to ${result.coverageArtifactPath}`);
  lines.push('decision');
  lines.push(`- status=${result.status}`);
  lines.push(`- standard_status=${result.standardStatus}`);
  lines.push(`- message=${result.message}`);
  lines.push('evidence');
  lines.push(`- run=${result.runId}`);
  lines.push(`- task=${result.taskId}`);
  lines.push('- artifact_path_scope=execute consumes accepted runtime evidence refs; runtime writes runtime.sqlite only');
  lines.push(`- review_artifact=${result.reviewArtifact ?? 'none'}`);
  lines.push(`- validation_artifact=${result.validationArtifact ?? 'none'}`);
  lines.push(`- planned_commands=${(result.plannedCommands ?? result.commands).join(', ') || 'none'}`);
  lines.push(`- executed_commands=${(result.executedCommands ?? []).join(', ') || 'none'}`);
  if (result.acceptanceCoverage.length === 0) {
    lines.push('- acceptance_coverage=none');
  } else {
    for (const item of result.acceptanceCoverage) {
      lines.push(`- acceptance ${item.status}: ${item.acceptance} evidence=${item.evidence}`);
    }
  }
  lines.push('gaps');
  if (result.gaps.length === 0) {
    lines.push('- none');
  } else {
    appendTaskGaps(lines, result.gaps, result.taskId);
  }
  lines.push('next');
  if (result.status === 'PASS') {
    lines.push(`- sdd execute --run ${result.runId} --branch <branch>`);
    lines.push('- then follow execute evidence judgment and ship gate readiness.');
  } else {
    lines.push(`- update review/validator artifacts and rerun sdd execute --run ${result.runId} --branch <branch>`);
  }
  return lines.join('\n');
}

export function renderSingleTaskLoopResult(result: SingleTaskLoopResultLike): string {
  const lines = ['SDD execute task result', 'changed'];
  lines.push(result.runId ? `- run ${result.runId} created or updated for task ${result.taskId}` : `- no run created for task ${result.taskId}`);
  if (result.acceptedArtifacts.length > 0) {
    lines.push(`- accepted artifacts: ${result.acceptedArtifacts.join(', ')}`);
  }
  lines.push('decision');
  lines.push(`- status=${result.status}`);
  lines.push(`- message=${result.message}`);
  lines.push(`- router category=${result.routeDecision.category} recommended_profile=${result.routeDecision.recommendedProfile ?? 'none'} autonomy=${result.routeDecision.autonomyCeiling}`);
  lines.push(`- team_mode=${result.routeDecision.teamMode.decision} mode=${result.routeDecision.teamMode.mode} activation=${result.routeDecision.teamMode.activation} cost=${result.routeDecision.teamMode.costClass}`);
  lines.push('evidence');
  lines.push('- artifact_path_scope=agent-authored .sdd/runs/<branch>/execute/*.md evidence; runtime reads frontmatter/hashes and writes runtime.sqlite only');
  lines.push(`- required_artifacts=${result.requiredArtifacts.join(',') || 'none'}`);
  lines.push(`- accepted_artifacts=${result.acceptedArtifacts.join(',') || 'none'}`);
  lines.push('- agent_execution_records=runtime.sqlite:agent_executions');
  lines.push('- team_session_records=runtime.sqlite:team_sessions');
  lines.push('gaps');
  if (result.gaps.length === 0) {
    lines.push('- none');
  } else {
    appendTaskGaps(lines, result.gaps, result.taskId);
  }
  lines.push('next');
  if (result.status === 'completed') {
    if (result.task && !requiresImmediateValidation(result.task) && result.task.validationBatch) {
      lines.push(`- sdd status --branch <branch> to select the next safe execute task or validation boundary`);
      lines.push(`- after all tasks in validation_batch ${result.task.validationBatch} are implemented, run sdd execute --branch <branch> --json`);
    } else {
      lines.push(`- sdd execute --run ${result.runId} --branch <branch>`);
    }
  } else {
    const missingArtifacts = result.requiredArtifacts.filter((artifact) => !result.acceptedArtifacts.includes(artifact));
    if (missingArtifacts.length > 0) {
      lines.push(`- write missing execute-stage evidence: ${missingArtifacts.join(', ')}`);
      lines.push('- runtime must not author Markdown artifacts for this entrypoint');
    }
    lines.push(`- sdd execute --run ${result.runId} --branch <branch>`);
  }
  return lines.join('\n');
}

function requiresImmediateValidation(task: SddTask): boolean {
  return task.requiresVerifyBeforeNext || task.validationTiming === 'task_end';
}


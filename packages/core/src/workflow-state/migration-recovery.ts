import type { SddTask, SddTaskModel } from '../sdd-docs/task-parser.js';
import type { LatestEligibleRunSelection } from './latest-eligible-run.js';

export type MixedVersionRecoveryIssueKind = 'legacy_artifact_ref' | 'non_executable_validation' | 'strict_stale_contract_drift' | 'legacy_stage_state' | 'missing_stage_evidence_rule';
export type MixedVersionRecoveryIssueSeverity = 'info' | 'warn' | 'blocking';

export interface MixedVersionRecoveryIssue {
  kind: MixedVersionRecoveryIssueKind;
  severity: MixedVersionRecoveryIssueSeverity;
  file?: string;
  taskId?: string;
  current?: string;
  expected?: string;
  safeFixAvailable: boolean;
  message: string;
}

export interface MixedVersionMechanicalUpdate {
  issueKind: MixedVersionRecoveryIssueKind;
  file: string;
  current: string;
  expected: string;
  preview: string;
}

export interface MixedVersionStaleRunImpact {
  taskId: string;
  runId: string;
  reasons: string[];
}

export interface MixedVersionRecoveryPlan {
  detectedIssues: MixedVersionRecoveryIssue[];
  safeMechanicalUpdates: MixedVersionMechanicalUpdate[];
  behaviorChangingUpdates: MixedVersionRecoveryIssue[];
  staleRunImpact: MixedVersionStaleRunImpact[];
  evidenceReplayNeeded: string[];
  nextCommands: string[];
}

export function buildMixedVersionRecoveryPlan(input: { model: SddTaskModel; latestEligibleRunsByTask: LatestEligibleRunSelection[]; verifyText?: string | null }): MixedVersionRecoveryPlan {
  const issues = [
    ...legacyArtifactRefIssues(input.model),
    ...validationCommandIssues(input.model),
    ...strictStaleIssues(input.latestEligibleRunsByTask)
  ];
  if (input.model.documents.verifyExists && input.verifyText !== undefined && !mentionsStageEvidenceRule(input.verifyText)) {
    issues.push({
      kind: 'missing_stage_evidence_rule',
      severity: 'warn',
      file: input.model.verifyPath,
      current: 'missing stage evidence ref rule',
      expected: 'verify.md states result evidence must use .sdd/runs/<branch>/<stage>/*.md refs',
      safeFixAvailable: false,
      message: 'verify.md does not state the stage evidence reference rule.'
    });
  }
  const safeMechanicalUpdates = issues.flatMap((issue) => mechanicalUpdateForIssue(issue));
  const staleRunImpact = input.latestEligibleRunsByTask.flatMap((selection) => selection.rejected
    .filter((candidate) => candidate.reasons.some((reason) => reason.includes('strict_stale')))
    .map((candidate) => ({ taskId: selection.taskId, runId: candidate.runId, reasons: candidate.reasons })));
  const evidenceReplayNeeded = [...new Set(staleRunImpact.map((impact) => impact.taskId))].sort();
  return {
    detectedIssues: issues,
    safeMechanicalUpdates,
    behaviorChangingUpdates: issues.filter((issue) => !issue.safeFixAvailable),
    staleRunImpact,
    evidenceReplayNeeded,
    nextCommands: nextCommands(input.model.branch, safeMechanicalUpdates.length, evidenceReplayNeeded)
  };
}

export function canonicalRunRelativeArtifactRef(_branch: string, _ref: string): string | null {
  return null;
}

function legacyArtifactRefIssues(model: SddTaskModel): MixedVersionRecoveryIssue[] {
  return model.tasks.flatMap((task) => task.requiredArtifacts.flatMap((artifact) => {
    const canonical = canonicalRunRelativeArtifactRef(model.branch, artifact);
    return canonical ? [{
      kind: 'legacy_artifact_ref' as const,
      severity: 'warn' as const,
      file: task.source.filePath,
      taskId: task.id,
      current: artifact,
      expected: canonical,
      safeFixAvailable: true,
      message: `Task ${task.id} uses legacy evidence ref ${artifact}; use .sdd/runs/<branch>/<stage>/*.md stage evidence refs instead.`
    }] : [];
  }));
}


function validationCommandIssues(model: SddTaskModel): MixedVersionRecoveryIssue[] {
  return model.tasks.flatMap((task) => task.validationCommands.flatMap((command) => nonExecutableValidationIssue(task, command.command)));
}

function nonExecutableValidationIssue(task: SddTask, command: string): MixedVersionRecoveryIssue[] {
  const normalized = command.trim().toLowerCase();
  if (!normalized.startsWith('```') && !normalized.startsWith('powershell') && !normalized.startsWith('manual:')) {
    return [];
  }
  return [{
    kind: 'non_executable_validation',
    severity: 'blocking',
    file: task.source.filePath,
    taskId: task.id,
    current: command,
    expected: 'plain executable validation command',
    safeFixAvailable: normalized.startsWith('```'),
    message: `Task ${task.id} validation command is not directly executable: ${command}`
  }];
}

function strictStaleIssues(selections: LatestEligibleRunSelection[]): MixedVersionRecoveryIssue[] {
  return selections.flatMap((selection) => selection.rejected.flatMap((candidate) => candidate.reasons
    .filter((reason) => reason.includes('strict_stale'))
    .map((reason) => ({
      kind: 'strict_stale_contract_drift' as const,
      severity: 'warn' as const,
      taskId: selection.taskId,
      current: candidate.runId,
      expected: 'replay evidence against current document contracts',
      safeFixAvailable: false,
      message: reason
    }))));
}

function mentionsStageEvidenceRule(verifyText: string | null): boolean {
  return Boolean(verifyText && /runs\/<branch>\/<stage>|stage evidence/i.test(verifyText));
}

function mechanicalUpdateForIssue(issue: MixedVersionRecoveryIssue): MixedVersionMechanicalUpdate[] {
  if (!issue.safeFixAvailable || !issue.file || !issue.current || !issue.expected) {
    return [];
  }
  return [{
    issueKind: issue.kind,
    file: issue.file,
    current: issue.current,
    expected: issue.expected,
    preview: `replace ${issue.current} -> ${issue.expected}`
  }];
}

function nextCommands(branch: string, safeFixes: number, replayTaskIds: string[]): string[] {
  const commands: string[] = [];
  if (safeFixes > 0) {
    commands.push(`sdd doctor --branch ${branch} --latest-only`);
  }
  for (const taskId of replayTaskIds) {
    commands.push(`sdd test task-${taskId} --branch ${branch}`);
  }
  if (commands.length === 0) {
    commands.push(`sdd status --branch ${branch}`);
  }
  return commands;
}

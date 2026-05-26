import { evaluateAndRecordWorkflowGateDecision } from '../workflow-gate/evidence-packet.js';
import type { WorkflowGateDecision, WorkflowGateStatus } from '../workflow-gate/types.js';

export const REVIEW_GATE_RUNTIME_CONTRACT_VERSION = 'phase-8.17-review-gate-runtime-v1';

export interface RunReviewGateOptions {
  branch?: string | null;
  taskId?: string | null;
  runId?: string | null;
  waveRunId?: string | null;
  taskIds?: string[];
  runIds?: string[];
  evidenceRefs?: string[];
}

export interface ReviewGateRunResult {
  contract: typeof REVIEW_GATE_RUNTIME_CONTRACT_VERSION;
  branch: string;
  taskId: string | null;
  runId: string | null;
  status: WorkflowGateStatus;
  workflowGateDecision: WorkflowGateDecision;
  next: string;
}

export async function runReviewGate(projectRoot: string, options: RunReviewGateOptions = {}): Promise<ReviewGateRunResult> {
  const { decision } = await evaluateAndRecordWorkflowGateDecision(projectRoot, {
    branch: options.branch,
    taskId: options.taskId,
    runId: options.runId,
    decisionKind: 'review_gate',
    waveRunId: options.waveRunId,
    taskIds: options.taskIds,
    runIds: options.runIds,
    evidenceRefs: options.evidenceRefs
  });
  return {
    contract: REVIEW_GATE_RUNTIME_CONTRACT_VERSION,
    branch: decision.partition,
    taskId: decision.taskId,
    runId: decision.runId,
    status: decision.status,
    workflowGateDecision: decision,
    next: nextForReviewGate(decision)
  };
}

export function renderReviewGateResult(result: ReviewGateRunResult): string {
  return [
    'SDD review gate',
    '',
    `status=${result.status}`,
    `branch=${result.branch}`,
    `task=${result.taskId ?? 'none'}`,
    `run=${result.runId ?? 'none'}`,
    `workflow_gate=${result.workflowGateDecision.status}:${result.workflowGateDecision.decisionId}`,
    '',
    'Next:',
    `- ${result.next}`
  ].join('\n');
}

function nextForReviewGate(decision: WorkflowGateDecision): string {
  if (decision.status === 'PASS') {
    return `Continue workflow after review gate ${decision.decisionId}.`;
  }
  if (decision.status === 'WARN') {
    return `Inspect review gate ${decision.decisionId} warnings before continuing.`;
  }
  if (decision.status === 'HUMAN_REQUIRED') {
    return `Create a decision card for review gate ${decision.decisionId}.`;
  }
  if (decision.status === 'ADVISORY_ONLY') {
    return `Inspect advisor assessments for review gate ${decision.decisionId}; do not treat advisory output as pass.`;
  }
  return `Resolve review gate ${decision.decisionId} blockers before continuing.`;
}

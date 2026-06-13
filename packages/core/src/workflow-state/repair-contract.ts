import type { RuntimeRepairRecord, RuntimeRepairType } from '../storage/runtime-store.js';
import { runtimeScopedId } from '../storage/runtime-store.js';

export interface RepairClassificationInput {
  branchSlug: string;
  taskId?: string | null;
  runId?: string | null;
  gateDecisionId?: string | null;
  message: string;
  recommendedCommands?: string[];
  requiredEvidence?: string[];
}

export function classifyRepairType(message: string): RuntimeRepairType {
  const normalized = message.toLowerCase();
  if (normalized.includes('mixed-version') || normalized.includes('legacy') || normalized.includes('0.4.x')) {
    return 'migration_repair';
  }
  if (normalized.includes('contract') || normalized.includes('stale') || normalized.includes('spec') || normalized.includes('plan') || normalized.includes('verify.md') || normalized.includes('tasks.md')) {
    return 'contract_repair';
  }
  if (normalized.includes('validation command') || normalized.includes('not directly executable') || normalized.includes('manual:')) {
    return 'validation_command_repair';
  }
  if (normalized.includes('artifact') || normalized.includes('digest') || normalized.includes('evidence')) {
    return 'artifact_repair';
  }
  if (normalized.includes('env') || normalized.includes('node:sqlite') || normalized.includes('maven') || normalized.includes('jdk') || normalized.includes('external service')) {
    return 'environment_repair';
  }
  if (normalized.includes('gate') || normalized.includes('policy') || normalized.includes('human')) {
    return 'gate_policy_repair';
  }
  return 'implementation_repair';
}

export function buildOpenRepairRecord(input: RepairClassificationInput): RuntimeRepairRecord {
  const repairType = classifyRepairType(input.message);
  const taskId = input.taskId ?? null;
  const runId = input.runId ?? null;
  return {
    repairId: runtimeScopedId('repair', input.branchSlug, taskId ?? 'workflow', runId ?? 'none', repairType, input.message),
    branchSlug: input.branchSlug,
    taskId,
    repairType,
    repairOfRunId: runId,
    repairOfGateDecisionId: input.gateDecisionId ?? null,
    status: 'open',
    affectedTasks: taskId ? [taskId] : [],
    blockers: [input.message],
    recommendedCommands: input.recommendedCommands ?? defaultRepairCommands(input.branchSlug, taskId, repairType),
    requiredEvidence: input.requiredEvidence ?? defaultRequiredEvidence(repairType),
    createdAt: new Date().toISOString(),
    resolvedAt: null,
    payload: { source: 'repair_classifier' }
  };
}

function defaultRepairCommands(branchSlug: string, taskId: string | null, repairType: RuntimeRepairType): string[] {
  if (repairType === 'contract_repair' || repairType === 'migration_repair' || repairType === 'validation_command_repair') {
    return [`sdd doctor --branch ${branchSlug} --latest-only`];
  }
  if (taskId) {
    return [`sdd test task-${taskId} --branch ${branchSlug}`];
  }
  return [`sdd status --branch ${branchSlug}`];
}

function defaultRequiredEvidence(repairType: RuntimeRepairType): string[] {
  if (repairType === 'contract_repair' || repairType === 'migration_repair' || repairType === 'validation_command_repair') {
    return ['current document contract and executable validation evidence'];
  }
  if (repairType === 'gate_policy_repair') {
    return ['accepted workflow gate PASS decision'];
  }
  return ['new accepted validation evidence'];
}

import type { RunState } from '../run-state/model.js';
import type { SddTaskModel } from '../sdd-docs/task-parser.js';

export type DocumentCompatibilityClass = 'compatible' | 'soft_stale' | 'strict_stale' | 'incompatible';

export interface LatestEligibleRunCandidate {
  partition: string;
  gitBranch: string | null;
  taskId: string;
  runId: string;
  runStatus: RunState['status'];
  validationStatus: RunState['validation']['status'];
  affectedFiles: string[];
  updatedAt: string;
  compatibility: DocumentCompatibilityClass;
  eligibleForDefaultApply: boolean;
  reasons: string[];
}

export interface LatestEligibleRunSelection {
  partition: string;
  taskId: string;
  selected: LatestEligibleRunCandidate | null;
  candidates: LatestEligibleRunCandidate[];
  rejected: LatestEligibleRunCandidate[];
}

export function selectLatestEligibleRun(input: { states: RunState[]; model: SddTaskModel; partition: string; taskId: string; currentGitBranch?: string | null }): LatestEligibleRunSelection {
  const candidates = input.states
    .filter((state) => state.partition === input.partition && state.taskId === input.taskId)
    .map((state) => latestEligibleCandidate(state, input.model));
  const visible = candidates.filter((candidate) => candidate.runStatus !== 'archived').sort(compareCandidates);
  const eligible = visible.filter((candidate) => candidate.eligibleForDefaultApply);
  return {
    partition: input.partition,
    taskId: input.taskId,
    selected: eligible[0] ?? null,
    candidates: visible,
    rejected: candidates.filter((candidate) => !candidate.eligibleForDefaultApply).sort(compareCandidates)
  };
}

export function selectLatestEligibleRunsByTask(input: { states: RunState[]; model: SddTaskModel; partition: string; currentGitBranch?: string | null }): LatestEligibleRunSelection[] {
  const taskIds = Array.from(new Set([
    ...input.model.tasks.map((task) => task.id),
    ...input.states
      .filter((state) => state.partition === input.partition && state.taskId)
      .map((state) => state.taskId as string)
  ]))
    .sort((left, right) => left.localeCompare(right));
  return taskIds.map((taskId) => selectLatestEligibleRun({ ...input, taskId }));
}

function latestEligibleCandidate(state: RunState, model: SddTaskModel): LatestEligibleRunCandidate {
  const compatibility = classifyDocumentCompatibility(state, model);
  const reasons = candidateRejectionReasons(state, model, compatibility);
  return {
    partition: state.partition ?? model.branch,
    gitBranch: state.gitBranch,
    taskId: state.taskId ?? state.currentTask ?? '',
    runId: state.runId,
    runStatus: state.status,
    validationStatus: state.validation.status,
    affectedFiles: state.affectedFiles,
    updatedAt: state.updatedAt,
    compatibility,
    eligibleForDefaultApply: reasons.length === 0,
    reasons
  };
}

export function classifyDocumentCompatibility(state: RunState, model: SddTaskModel): DocumentCompatibilityClass {
  const snapshot = state.documentSnapshot;
  const hasSnapshot = Boolean(snapshot.specHash || snapshot.planHash || snapshot.tasksHash || snapshot.specContractHash || snapshot.planContractHash || snapshot.tasksContractHash);
  if (!hasSnapshot) {
    return 'incompatible';
  }
  const specMismatch = snapshot.specContractHash !== null
    ? documentHashMismatch(snapshot.specContractHash, model.documents.specContractHash ?? null)
    : documentHashMismatch(snapshot.specHash, model.documents.specHash ?? null);
  const planMismatch = snapshot.planContractHash !== null
    ? documentHashMismatch(snapshot.planContractHash, model.documents.planContractHash ?? null)
    : documentHashMismatch(snapshot.planHash, model.documents.planHash ?? null);
  const task = (state.taskId ?? state.currentTask) ? model.tasks.find((candidate) => candidate.id === (state.taskId ?? state.currentTask)) ?? null : null;
  const taskContractMismatch = snapshot.taskContractHash !== null && task
    ? documentHashMismatch(snapshot.taskContractHash, task.contractHash)
    : false;
  const tasksSemanticMismatch = snapshot.tasksContractHash !== null
    ? documentHashMismatch(snapshot.tasksContractHash, model.documents.tasksContractHash ?? null) && !runTaskContractStillCompatible(state, task)
    : false;
  const tasksDocMismatch = documentHashMismatch(snapshot.tasksHash, model.documents.tasksHash ?? null);
  if (specMismatch || planMismatch) {
    return 'strict_stale';
  }
  if (model.documents.planStale || model.documents.verifyStale) {
    return 'strict_stale';
  }
  if (taskContractMismatch) {
    return 'strict_stale';
  }
  if (tasksSemanticMismatch) {
    return 'strict_stale';
  }
  if (tasksDocMismatch) {
    return 'soft_stale';
  }
  return 'compatible';
}

function candidateRejectionReasons(state: RunState, model: SddTaskModel, compatibility: DocumentCompatibilityClass): string[] {
  const reasons: string[] = [];
  if (state.status === 'archived') {
    reasons.push('Run is archived.');
  }
  if (state.status === 'failed') {
    reasons.push('Run failed.');
  }
  if (state.status === 'blocked') {
    reasons.push('Run is blocked.');
  }
  if (state.validation.status === 'fail' || state.validation.status === 'blocked') {
    reasons.push(`Run validation status is ${state.validation.status}.`);
  }
  if (compatibility === 'strict_stale') {
    reasons.push(...strictStaleReasons(state, model));
  }
  if (compatibility === 'incompatible') {
    reasons.push('Run document compatibility is incompatible.');
  }
  return reasons;
}

function strictStaleReasons(state: RunState, model: SddTaskModel): string[] {
  const snapshot = state.documentSnapshot;
  const reasons: string[] = [];
  if (documentHashMismatch(snapshot.specContractHash ?? snapshot.specHash, snapshot.specContractHash !== null ? model.documents.specContractHash ?? null : model.documents.specHash ?? null)) {
    reasons.push('Run document compatibility is strict_stale: spec hash drift.');
  }
  if (documentHashMismatch(snapshot.planContractHash ?? snapshot.planHash, snapshot.planContractHash !== null ? model.documents.planContractHash ?? null : model.documents.planHash ?? null)) {
    reasons.push('Run document compatibility is strict_stale: plan hash drift.');
  }
  const task = (state.taskId ?? state.currentTask) ? model.tasks.find((candidate) => candidate.id === (state.taskId ?? state.currentTask)) ?? null : null;
  if (snapshot.taskContractHash !== null && task && documentHashMismatch(snapshot.taskContractHash, task.contractHash)) {
    reasons.push('Run document compatibility is strict_stale: task contract hash drift.');
  }
  if (snapshot.tasksContractHash !== null && documentHashMismatch(snapshot.tasksContractHash, model.documents.tasksContractHash ?? null) && !runTaskContractStillCompatible(state, task)) {
    reasons.push('Run document compatibility is strict_stale: tasks contract hash drift.');
  }
  if (snapshot.tasksContractHash === null && documentHashMismatch(snapshot.tasksHash, model.documents.tasksHash ?? null) && !runTaskContractStillCompatible(state, task)) {
    reasons.push('Run document compatibility is strict_stale: tasks semantic hash drift.');
  }
  if (model.documents.planStale) {
    reasons.push('Run document compatibility is strict_stale: plan contract hash drift.');
  }
  if (model.documents.verifyStale) {
    reasons.push('Run document compatibility is strict_stale: verify contract hash drift.');
  }
  return reasons.length > 0 ? reasons : ['Run document compatibility is strict_stale.'];
}

function runTaskContractStillCompatible(state: RunState, task: SddTaskModel['tasks'][number] | null): boolean {
  if (!task) {
    return false;
  }
  const snapshot = state.documentSnapshot;
  if (snapshot.taskContractHash !== null) {
    return !documentHashMismatch(snapshot.taskContractHash, task.contractHash);
  }
  if (state.affectedFiles.length > 0 && !sameStringList(state.affectedFiles, task.affectedFiles)) {
    return false;
  }
  const runtime = state.tasks[task.id];
  if (runtime) {
    if ((runtime.validationBatch ?? null) !== (task.validationBatch ?? null)) {
      return false;
    }
    if ((runtime.validationTiming ?? 'task_end') !== task.validationTiming) {
      return false;
    }
    if ((runtime.requiresVerifyBeforeNext ?? true) !== task.requiresVerifyBeforeNext) {
      return false;
    }
  }
  return true;
}

function sameStringList(left: string[], right: string[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  const normalizedLeft = [...left].sort();
  const normalizedRight = [...right].sort();
  return normalizedLeft.every((value, index) => value === normalizedRight[index]);
}

function documentHashMismatch(expected: string | null, actual: string | null): boolean {
  if (!expected && !actual) {
    return false;
  }
  return expected !== actual;
}

function compareCandidates(left: LatestEligibleRunCandidate, right: LatestEligibleRunCandidate): number {
  const leftRank = compatibilityRank(left.compatibility);
  const rightRank = compatibilityRank(right.compatibility);
  if (leftRank !== rightRank) {
    return leftRank - rightRank;
  }
  const updatedAt = Date.parse(right.updatedAt) - Date.parse(left.updatedAt);
  return updatedAt !== 0 ? updatedAt : right.runId.localeCompare(left.runId);
}

function compatibilityRank(compatibility: DocumentCompatibilityClass): number {
  switch (compatibility) {
    case 'compatible':
      return 0;
    case 'soft_stale':
      return 1;
    case 'strict_stale':
      return 2;
    case 'incompatible':
      return 3;
  }
}

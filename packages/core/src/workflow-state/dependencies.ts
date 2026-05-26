import type { RunStateTaskRuntime } from '../run-state/model.js';
import type { SddTask, SddTaskModel } from '../sdd-docs/task-parser.js';
type TaskDependencyModel = Pick<SddTaskModel, 'tasks'>;

export interface TaskDependencyReadinessOptions {
  runtimeByTask?: Map<string, RunStateTaskRuntime>;
}

export interface TaskDependencyReadinessEntry {
  taskId: string;
  status: SddTask['status'] | 'missing';
  ready: boolean;
  reason: string | null;
}

export interface TaskDependencyReadiness {
  taskId: string;
  ready: boolean;
  dependencies: TaskDependencyReadinessEntry[];
  blockingReasons: string[];
}

export interface WorkflowDependencyBlocker {
  taskId: string;
  dependencyId: string;
  dependencyStatus: SddTask['status'] | 'missing';
  reason: string;
}

export function resolveTaskDependencyReadiness(model: TaskDependencyModel, taskId: string, options: TaskDependencyReadinessOptions = {}): TaskDependencyReadiness {
  const task = model.tasks.find((candidate) => candidate.id === taskId) ?? null;
  if (!task) {
    return { taskId, ready: false, dependencies: [], blockingReasons: [`Task ${taskId} was not found.`] };
  }

  const dependencies = task.dependsOn.map((dependencyId) => dependencyReadinessEntry(task.id, dependencyId, model.tasks.find((candidate) => candidate.id === dependencyId) ?? null, options.runtimeByTask?.get(dependencyId)));
  const blockingReasons = dependencies.map((dependency) => dependency.reason).filter((reason): reason is string => Boolean(reason));
  return {
    taskId: task.id,
    ready: blockingReasons.length === 0,
    dependencies,
    blockingReasons
  };
}

export function dependencyBlockingReasonsForTask(model: TaskDependencyModel, taskId: string, options: TaskDependencyReadinessOptions = {}): string[] {
  return resolveTaskDependencyReadiness(model, taskId, options).blockingReasons;
}

export function workflowDependencyBlockers(model: TaskDependencyModel, options: TaskDependencyReadinessOptions = {}): WorkflowDependencyBlocker[] {
  const blockers: WorkflowDependencyBlocker[] = [];
  for (const task of model.tasks) {
    if (task.status === 'completed' || task.status === 'deferred') {
      continue;
    }
    for (const dependency of resolveTaskDependencyReadiness(model, task.id, options).dependencies) {
      if (!dependency.ready && dependency.reason) {
        blockers.push({
          taskId: task.id,
          dependencyId: dependency.taskId,
          dependencyStatus: dependency.status,
          reason: dependency.reason
        });
      }
    }
  }
  return blockers;
}

export function nextDependencyTaskId(model: TaskDependencyModel, taskId: string, options: TaskDependencyReadinessOptions = {}): string | null {
  return resolveTaskDependencyReadiness(model, taskId, options).dependencies.find((dependency) => !dependency.ready)?.taskId ?? null;
}

function dependencyReadinessEntry(taskId: string, dependencyId: string, dependency: SddTask | null, runtime: RunStateTaskRuntime | undefined): TaskDependencyReadinessEntry {
  if (!dependency) {
    return {
      taskId: dependencyId,
      status: 'missing',
      ready: false,
      reason: `Task ${taskId} depends on ${dependencyId}, but ${dependencyId} was not found; restore or remove the dependency before continuing ${taskId}.`
    };
  }
  if (dependency.status === 'completed' || dependencyRuntimeSatisfiesImplementationBoundary(dependency, runtime)) {
    return {
      taskId: dependency.id,
      status: dependency.status,
      ready: true,
      reason: null
    };
  }
  return {
    taskId: dependency.id,
    status: dependency.status,
    ready: false,
    reason: dependencyRequiresVerifiedBoundary(dependency)
      ? `Task ${taskId} depends on ${dependency.id}, but ${dependency.id} has not passed required verification; run sdd test task ${dependency.id} before continuing ${taskId}.`
      : `Task ${taskId} depends on ${dependency.id}, but ${dependency.id} is not implemented; run sdd do task ${dependency.id} before continuing ${taskId}.`
  };
}

function dependencyRuntimeSatisfiesImplementationBoundary(task: SddTask, runtime: RunStateTaskRuntime | undefined): boolean {
  if (!runtimeTaskImplemented(runtime)) {
    return false;
  }
  return !dependencyRequiresVerifiedBoundary(task) || runtime?.verificationStatus === 'pass' || runtime?.status === 'implemented_verified';
}

function dependencyRequiresVerifiedBoundary(task: SddTask): boolean {
  return task.requiresVerifyBeforeNext || task.validationTiming === 'task_end';
}

function runtimeTaskImplemented(runtime: RunStateTaskRuntime | undefined): boolean {
  return runtime?.implementationStatus === 'implemented' || runtime?.status === 'implemented_pending_validation' || runtime?.status === 'implemented_verified';
}

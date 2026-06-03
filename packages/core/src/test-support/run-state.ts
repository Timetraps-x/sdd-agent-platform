import { readRunState, writeRunState } from '../run-state/run-state.js';
import { inspectSddTask } from '../sdd-docs/task-inspection.js';
import { parseSddBranch } from '../sdd-docs/task-parser.js';

export async function bindTestRunState(root: string, runId: string, branch: string, taskId: string): Promise<void> {
  const state = await readRunState(root, runId);
  const model = await parseSddBranch(root, branch);
  const task = inspectSddTask(model, taskId).task;
  await writeRunState(root, {
    ...state,
    currentTask: taskId,
    partition: branch,
    gitBranch: branch,
    taskId,
    affectedFiles: task?.affectedFiles ?? [],
    documentSnapshot: {
      specHash: model.documents.specHash ?? null,
      planHash: model.documents.planHash ?? null,
      tasksHash: model.documents.tasksHash ?? null,
      specContractHash: model.documents.specContractHash ?? null,
      planContractHash: model.documents.planContractHash ?? null,
      tasksContractHash: model.documents.tasksContractHash ?? null,
      taskContractHash: task?.contractHash ?? null,
      planBasedOnSpecHash: model.documents.planBasedOnSpecHash ?? null,
      tasksBasedOnPlanHash: model.documents.tasksBasedOnPlanHash ?? null,
      planBasedOnSpecContractHash: model.documents.planBasedOnSpecContractHash ?? null,
      tasksBasedOnPlanContractHash: model.documents.tasksBasedOnPlanContractHash ?? null
    }
  });
}

export async function markTestRunReadyForShip(root: string, runId: string, taskId: string): Promise<void> {
  const state = await readRunState(root, runId);
  const evidence = [`artifacts/validation-${taskId}.md`];
  await writeRunState(root, {
    ...state,
    status: 'completed',
    tasks: {
      ...state.tasks,
      [taskId]: {
        ...state.tasks[taskId],
        status: 'implemented_verified',
        implementationStatus: 'implemented',
        verificationStatus: 'pass',
        validationStatus: 'pass',
        artifacts: [...(state.tasks[taskId]?.artifacts ?? []), ...evidence]
      }
    },
    validation: {
      status: 'pass',
      commands: ['npm test'],
      evidence
    }
  });
}


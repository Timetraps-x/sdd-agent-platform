import { writeArtifact } from '../run-state/artifacts.js';
import { readRunState, writeRunState } from '../run-state/run-state.js';
import { inspectSddTask } from '../sdd-docs/task-inspection.js';
import { parseSddBranch } from '../sdd-docs/task-parser.js';
import { hashTestDocument } from './fixtures.js';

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
      planBasedOnSpecHash: model.documents.planBasedOnSpecHash ?? null,
      tasksBasedOnPlanHash: model.documents.tasksBasedOnPlanHash ?? null,
      planBasedOnSpecContractHash: model.documents.planBasedOnSpecContractHash ?? null,
      tasksBasedOnPlanContractHash: model.documents.tasksBasedOnPlanContractHash ?? null
    }
  });
}

export async function markTestRunReadyForSyncBack(root: string, runId: string, taskId: string): Promise<void> {
  const state = await readRunState(root, runId);
  const proposal = 'status: verified\n';
  await writeArtifact(root, runId, 'sync-back-proposal.md', proposal);
  await writeRunState(root, {
    ...state,
    status: 'completed',
    tasks: {
      ...state.tasks,
      [taskId]: {
        status: 'implemented_verified',
        implementationStatus: 'implemented',
        verificationStatus: 'pass',
        validationBatch: null,
        validationTiming: 'task_end',
        requiresVerifyBeforeNext: true,
        gaps: [],
        artifacts: ['artifacts/sync-back-proposal.md']
      }
    },
    validation: {
      status: 'pass',
      commands: ['npm test'],
      evidence: ['artifacts/sync-back-proposal.md']
    },
    syncBack: {
      mode: 'proposal',
      proposalPath: 'artifacts/sync-back-proposal.md',
      proposalDigest: hashTestDocument(proposal),
      sourceVerifyStatus: 'PASS',
      status: 'proposed'
    },
    artifacts: [
      ...state.artifacts,
      { path: 'artifacts/sync-back-proposal.md', kind: 'sync_back_proposal', task: taskId, agent: null, createdAt: new Date().toISOString() }
    ]
  });
}

export async function markTestRunReadyForShip(root: string, runId: string, taskId: string): Promise<void> {
  const state = await readRunState(root, runId);
  const evidence = 'status: pass\n';
  await writeArtifact(root, runId, 'validation-evidence.md', evidence);
  await writeRunState(root, {
    ...state,
    status: 'completed',
    tasks: {
      ...state.tasks,
      [taskId]: {
        status: 'implemented_verified',
        implementationStatus: 'implemented',
        verificationStatus: 'pass',
        validationBatch: null,
        validationTiming: 'task_end',
        requiresVerifyBeforeNext: true,
        gaps: [],
        artifacts: ['artifacts/validation-evidence.md']
      }
    },
    validation: {
      status: 'pass',
      commands: ['npm test'],
      evidence: ['artifacts/validation-evidence.md']
    },
    artifacts: [
      ...state.artifacts,
      { path: 'artifacts/validation-evidence.md', kind: 'validation_evidence', task: taskId, agent: null, createdAt: new Date().toISOString() }
    ]
  });
}

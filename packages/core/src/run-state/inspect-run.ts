import { TASK_RUN_EVIDENCE_CONTRACT_VERSION } from '../contracts.js';
import { listAgentExecutionRecords as listRuntimeBackedAgentExecutionRecords, listTeamSessionRecords as listRuntimeBackedTeamSessionRecords } from '../execution/agent-execution-records.js';
import { listResidentWorkerRuntimeRecords as listRuntimeBackedResidentWorkerRuntimeRecords } from '../execution/resident-worker.js';
import { listRuntimeTestRuns, listRuntimeTestSteps } from '../storage/runtime-store.js';
import type { ArtifactIndexEntry, InvocationLedgerEntry, RunState, RunStateArtifactIngestionRecord, RunStateWorktreeLifecycleRecord, RunStatus, RunSummary, RuntimeEvent } from './model.js';
import { readRunEvents } from './events.js';
import { listInvocationLedgerEntries } from './invocation-ledger.js';
import { readRunState, summarizeRunState } from './run-state.js';
import { readTaskEvidenceView, type TaskEvidenceView } from './task-evidence.js';
import { buildRunDurationBreakdown } from './timing.js';

export interface TaskRunEvidenceGap {
  type: string;
  severity: string;
  taskId?: string | null;
  field: string;
  message: string;
  recommendation: string;
}

export interface AgentExecutionRecordView {
  executionId: string;
  runId?: string;
  taskId: string;
  profile: string;
  status: string;
  artifacts: string[];
  toolPermission: { profile?: string } | null;
  routeId: string;
  routeDecision: { recommendedProfile?: string | null };
  createdAt: string;
  [key: string]: unknown;
}

export interface TeamSessionRecordView {
  teamId: string;
  runId?: string;
  taskId?: string | null;
  status: string;
  teamMode: { mode: string; activation: string; costClass: string; reason: string };
  chiefProfile: string;
  memberProfiles: string[];
  artifacts: string[];
  createdAt: string;
  [key: string]: unknown;
}

export interface ResidentWorkerRuntimeRecordView {
  runtimeId: string;
  runId?: string;
  taskId: string;
  agent: string;
  delegationId: string;
  status: string;
  leaseExpiresAt: string;
  updatedAt: string;
  [key: string]: unknown;
}

export interface TaskRunEvidenceContract {
  version: typeof TASK_RUN_EVIDENCE_CONTRACT_VERSION;
  runId: string;
  state: { status: RunStatus; phase: string | null; currentTask: string | null };
  events: Array<{ event: string; summary: string | null; task: string | null; agent: string | null; gate: string | null; validation: string | null; gap: string | null }>;
  artifacts: ArtifactIndexEntry[];
  validation: RunState['validation'];
  gaps: TaskRunEvidenceGap[];
  invocationLedger: InvocationLedgerEntry[];
  agentExecutions: AgentExecutionRecordView[];
  teamSessions: TeamSessionRecordView[];
  workerRuntimes: ResidentWorkerRuntimeRecordView[];
}

export interface RunInspection {
  summary: RunSummary;
  state: RunState;
  events: RuntimeEvent[];
  eventCount: number;
  recentEvents: RuntimeEvent[];
  artifacts: ArtifactIndexEntry[];
  artifactIngestions: RunStateArtifactIngestionRecord[];
  worktrees: RunStateWorktreeLifecycleRecord[];
  validation: RunState['validation'];
  tasks: Record<string, unknown>;
  taskRunEvidence: TaskRunEvidenceContract;
  taskEvidenceView: TaskEvidenceView | null;
  agentExecutions: AgentExecutionRecordView[];
  invocationLedger: InvocationLedgerEntry[];
  teamSessions: TeamSessionRecordView[];
  workerRuntimes: ResidentWorkerRuntimeRecordView[];
}

export async function inspectRun(projectRoot: string, runId: string): Promise<RunInspection> {
  const state = await readRunState(projectRoot, runId);
  const [events, agentExecutions, teamSessions, workerRuntimes, invocationLedger, testRuns, testSteps] = await Promise.all([
    readRunEvents(projectRoot, runId),
    listRuntimeBackedAgentExecutionRecords(projectRoot, runId),
    listRuntimeBackedTeamSessionRecords(projectRoot, runId),
    listRuntimeBackedResidentWorkerRuntimeRecords(projectRoot, runId),
    listInvocationLedgerEntries(projectRoot, runId),
    listRuntimeTestRuns(projectRoot, runId),
    listRuntimeTestSteps(projectRoot, { runId })
  ]);
  const agentExecutionViews = agentExecutions.map((record) => ({ ...record }) as AgentExecutionRecordView);
  const teamSessionViews = teamSessions.map((record) => ({ ...record }) as TeamSessionRecordView);
  const workerRuntimeViews = workerRuntimes.map((record) => ({ ...record }) as ResidentWorkerRuntimeRecordView);
  const taskEvidenceView = state.partition && state.taskId ? await readTaskEvidenceView(projectRoot, { branch: state.partition, taskId: state.taskId }) : null;
  return {
    summary: { ...summarizeRunState(state), durationBreakdown: buildRunDurationBreakdown(state, { events, testRuns, testSteps }) },
    state,
    events,
    eventCount: events.length,
    recentEvents: events.slice(-10),
    artifacts: state.artifacts,
    artifactIngestions: Object.values(state.artifactIngestions ?? {}),
    worktrees: Object.values(state.worktrees ?? {}),
    validation: state.validation,
    taskRunEvidence: buildTaskRunEvidence(state, events, agentExecutionViews, teamSessionViews, workerRuntimeViews, invocationLedger),
    taskEvidenceView,
    tasks: state.tasks,
    agentExecutions: agentExecutionViews,
    teamSessions: teamSessionViews,
    workerRuntimes: workerRuntimeViews,
    invocationLedger
  };
}


function buildTaskRunEvidence(state: RunState, events: RuntimeEvent[], agentExecutions: AgentExecutionRecordView[] = [], teamSessions: TeamSessionRecordView[] = [], workerRuntimes: ResidentWorkerRuntimeRecordView[] = [], invocationLedger: InvocationLedgerEntry[] = []): TaskRunEvidenceContract {
  return {
    version: TASK_RUN_EVIDENCE_CONTRACT_VERSION,
    runId: state.runId,
    state: { status: state.status, phase: state.phase, currentTask: state.currentTask },
    events: events.map((event) => ({
      event: event.event,
      summary: event.summary ?? null,
      task: stringData(event.data, 'task'),
      agent: stringData(event.data, 'agent'),
      gate: stringData(event.data, 'gate'),
      validation: stringData(event.data, 'status') ?? stringData(event.data, 'validation'),
      gap: stringData(event.data, 'gap')
    })),
    artifacts: state.artifacts,
    validation: state.validation,
    gaps: Object.values(state.tasks).flatMap(extractTaskGaps),
    agentExecutions,
    teamSessions,
    workerRuntimes,
    invocationLedger
  };
}

function stringData(data: Record<string, unknown> | undefined, key: string): string | null {
  const value = data?.[key];
  return typeof value === 'string' ? value : null;
}

function extractTaskGaps(taskState: unknown): TaskRunEvidenceGap[] {
  if (!taskState || typeof taskState !== 'object' || !('gaps' in taskState)) {
    return [];
  }
  const gaps = (taskState as { gaps?: unknown }).gaps;
  return Array.isArray(gaps) ? gaps.filter(isTaskRunEvidenceGap) : [];
}

function isTaskRunEvidenceGap(value: unknown): value is TaskRunEvidenceGap {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const gap = value as Partial<TaskRunEvidenceGap>;
  return typeof gap.type === 'string' && typeof gap.severity === 'string' && typeof gap.field === 'string' && typeof gap.message === 'string' && typeof gap.recommendation === 'string';
}

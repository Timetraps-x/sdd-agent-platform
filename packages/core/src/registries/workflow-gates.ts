import { readFile } from 'node:fs/promises';
import { WORKFLOW_GATE_CONTRACT_VERSION } from '../contracts.js';
import { parseProjectConfig } from '../config/project-config.js';
import { getProjectConfigPath } from '../runtime-paths.js';

export type WorkflowGateId = 'spec' | 'plan' | 'tasks' | 'execute' | 'ship' | 'doctor';

export interface WorkflowGateContract {
  version: typeof WORKFLOW_GATE_CONTRACT_VERSION;
  id: WorkflowGateId;
  command: string;
  requiredInputs: string[];
  allowedAgents: string[];
  requiredArtifacts: string[];
  gateConditions: string[];
  gapClosureBehavior: string;
  nextAction: string;
}

export interface WorkflowGateRegistry {
  version: typeof WORKFLOW_GATE_CONTRACT_VERSION;
  workflows: WorkflowGateContract[];
}

const BUILT_IN_WORKFLOW_GATES: WorkflowGateContract[] = [
  {
    version: WORKFLOW_GATE_CONTRACT_VERSION,
    id: 'spec',
    command: 'sdd instructions spec --json',
    requiredInputs: ['user intent or revision request', 'existing specs/<branch>/spec.md when present'],
    allowedAgents: ['scout', 'spec-reviewer'],
    requiredArtifacts: ['specs/<branch>/spec.md', 'spec checkpoint notes'],
    gateConditions: ['explicit scope', 'verifiable acceptance', 'open questions listed'],
    gapClosureBehavior: 'Stop at spec gaps; do not advance to plan until scope and acceptance are explicit.',
    nextAction: 'Run lifecycle gate when risk is unclear, then refine specs/<branch>/spec.md.'
  },
  {
    version: WORKFLOW_GATE_CONTRACT_VERSION,
    id: 'plan',
    command: 'sdd instructions plan --json',
    requiredInputs: ['approved spec', 'impact/risk context', 'architecture context', 'validation constraints'],
    allowedAgents: ['plan-manager', 'plan-scout', 'plan-review-agent'],
    requiredArtifacts: ['specs/<branch>/plan.md'],
    gateConditions: ['technical solution selected', 'current and target state described', 'risk-driven design sections completed', 'validation matrix defined', 'task breakdown rationale stated'],
    gapClosureBehavior: 'Return to spec or research when plan inputs, architecture context, risk controls, or validation evidence are ambiguous.',
    nextAction: 'Refine specs/<branch>/plan.md as the technical solution document and stop before task writing if plan gaps remain.'
  },
  {
    version: WORKFLOW_GATE_CONTRACT_VERSION,
    id: 'tasks',
    command: 'sdd instructions tasks --json',
    requiredInputs: ['approved spec', 'approved plan', 'task boundary candidates'],
    allowedAgents: ['tasks-manager', 'task-slicer', 'task-review-agent'],
    requiredArtifacts: ['specs/<branch>/tasks.md'],
    gateConditions: ['each task has boundary', 'affected files declared when knowable', 'validation declared'],
    gapClosureBehavior: 'Run sdd tasks gaps and fix blocking task metadata before implementation.',
    nextAction: 'Create executable sdd-task blocks, then run sdd tasks gaps --branch <branch>.'
  },
  {
    version: WORKFLOW_GATE_CONTRACT_VERSION,
    id: 'execute',
    command: 'sdd execute --branch <branch> --json',
    requiredInputs: ['accepted tasks ref/hash', 'TaskUnitProjection', 'ExecutionLaneProjection'],
    allowedAgents: ['implementer', 'reviewer', 'debugger', 'validator'],
    requiredArtifacts: ['optional execute side evidence under .sdd/runs/<branch>/execute/'],
    gateConditions: ['accepted task projections exist', 'implementation work units routed', 'test work units routed'],
    gapClosureBehavior: 'Block on missing accepted tasks projection, invalid task unit projection, or missing implementation/test work units.',
    nextAction: 'Coordinate implementation and validation work units, then run sdd execute close --branch <branch> --json.'
  },
  {
    version: WORKFLOW_GATE_CONTRACT_VERSION,
    id: 'ship',
    command: 'sdd ship --branch <branch> --dry-run',
    requiredInputs: ['completed execute stage', 'accepted implementation and validation evidence'],
    allowedAgents: ['reviewer'],
    requiredArtifacts: ['ship readiness report'],
    gateConditions: ['execute closed', 'blocking validation gaps absent', 'release risks explicit'],
    gapClosureBehavior: 'Block ship when execute evidence or release readiness is incomplete.',
    nextAction: 'Run sdd ship --branch <branch> --dry-run before final release action.'
  },
  {
    version: WORKFLOW_GATE_CONTRACT_VERSION,
    id: 'doctor',
    command: 'sdd doctor',
    requiredInputs: ['project config', 'managed AI entries', 'run evidence'],
    allowedAgents: ['scout'],
    requiredArtifacts: ['doctor report'],
    gateConditions: ['config readable', 'managed entries current', 'run evidence consistent'],
    gapClosureBehavior: 'Report maintenance action instead of mutating source files automatically.',
    nextAction: 'Run the recommended maintenance command or return to status when healthy.'
  }
];

export async function listWorkflowGates(projectRoot: string): Promise<WorkflowGateRegistry> {
  await assertProjectConfigReadable(projectRoot);
  return {
    version: WORKFLOW_GATE_CONTRACT_VERSION,
    workflows: [...BUILT_IN_WORKFLOW_GATES].sort((left, right) => left.id.localeCompare(right.id))
  };
}

export async function inspectWorkflowGate(projectRoot: string, workflowId: string): Promise<WorkflowGateContract | null> {
  const registry = await listWorkflowGates(projectRoot);
  return registry.workflows.find((workflow) => workflow.id === workflowId) ?? null;
}

async function assertProjectConfigReadable(projectRoot: string): Promise<void> {
  const configPath = getProjectConfigPath(projectRoot);
  const raw = await readFile(configPath, 'utf8');
  parseProjectConfig(raw, configPath);
}

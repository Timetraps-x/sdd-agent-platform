import { readFile } from 'node:fs/promises';
import { WORKFLOW_GATE_CONTRACT_VERSION } from '../contracts.js';
import { parseProjectConfig } from '../config/project-config.js';
import { getProjectConfigPath } from '../runtime-paths.js';

export type WorkflowGateId = 'spec' | 'plan' | 'tasks' | 'do' | 'test' | 'doctor';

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
    allowedAgents: ['scout', 'planner', 'spec-reviewer'],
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
    allowedAgents: ['planner', 'reviewer'],
    requiredArtifacts: ['specs/<branch>/tasks.md', '.sdd/runs/<branch>/tasks/*.md', 'specs/<branch>/verify.md', '.sdd/runs/<branch>/verifies/*.md'],
    gateConditions: ['each task has boundary', 'affected files declared when knowable', 'validation declared', 'verifies closes only after tasks handoff'],
    gapClosureBehavior: 'Run sdd tasks gaps and fix blocking task metadata before implementation.',
    nextAction: 'Close tasks, then close verifies through the /sdd:tasks bundle when runtime handoff targets verifies.'
  },
  {
    version: WORKFLOW_GATE_CONTRACT_VERSION,
    id: 'do',
    command: 'sdd do task <task_id>',
    requiredInputs: ['selected task', 'boundary', 'acceptance', 'declared validation'],
    allowedAgents: ['scout', 'implementer', 'reviewer', 'debugger', 'validator'],
    requiredArtifacts: ['.sdd/runs/<branch>/do/implementation-vN.md', '.sdd/runs/<branch>/do/code-review-vN.md', '.sdd/runs/<branch>/do/do-manager-vN.md'],
    gateConditions: ['single selected task', 'no blocking task gaps', 'reviewed implementation evidence', 'manager closure request'],
    gapClosureBehavior: 'Block on missing boundary, missing validation, invalid stage evidence, or expanded scope.',
    nextAction: 'Run inside the selected task boundary and record .sdd/runs/<branch>/do/*.md evidence before test.'
  },
  {
    version: WORKFLOW_GATE_CONTRACT_VERSION,
    id: 'test',
    command: 'sdd test <validation_unit_id-or-validation_text>',
    requiredInputs: ['verify.md validation unit boundary', 'validation command ledger', 'validation evidence'],
    allowedAgents: ['validator', 'reviewer'],
    requiredArtifacts: ['.sdd/runs/<branch>/test/*.md', '.sdd/runs/<branch>/goal-verify/*.md', 'truthAlignment projection when goal-verify closes'],
    gateConditions: ['acceptance mapped to evidence', 'validation gaps explicit', 'workflow gate policy known', 'goal-verify closes before ship'],
    gapClosureBehavior: 'Return PASS, FAIL, or BLOCKED when command execution or acceptance evidence is incomplete.',
    nextAction: 'Close test evidence, then close goal-verify before ship readiness.'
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

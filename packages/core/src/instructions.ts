import { SDD_VERSION } from './ai-tools.js';

export const SDD_INSTRUCTIONS_CONTRACT = 'sdd-instructions-v1';

export type InstructionAction = 'overview' | 'init' | 'doctor' | 'update' | 'spec' | 'plan' | 'tasks' | 'execute' | 'ship';

export interface SddInstructionPayload {
  contract: typeof SDD_INSTRUCTIONS_CONTRACT;
  version: string;
  action: InstructionAction;
  summary: string;
  requiredCommands: string[];
  allowedSideEffects: string[];
  forbiddenSideEffects: string[];
  nextSteps: string[];
}

const INSTRUCTION_PAYLOADS: Record<InstructionAction, Omit<SddInstructionPayload, 'contract' | 'version' | 'action'>> = {
  overview: {
    summary: 'Route natural-language SDD intent through the fixed public lifecycle spec -> plan -> tasks -> execute -> ship while keeping runtime projection, accepted evidence, checkpoint, and release readiness as CLI/core-owned truth.',
    requiredCommands: ['sdd status', 'sdd doctor', 'sdd instructions spec --json', 'sdd instructions plan --json', 'sdd instructions tasks --json', 'sdd instructions execute --json', 'sdd execute --branch <branch> --json', 'sdd ship close --branch <branch> --json'],
    allowedSideEffects: ['read .sdd state', 'read specs documents', 'read generated AI entries'],
    forbiddenSideEffects: ['background write', 'worktree creation', 'auto commit', 'force push', 'publish or push release artifacts without explicit human confirmation'],
    nextSteps: [
      'Treat /sdd as a natural-language intent router, then run sdd status first to see branch/source context and the recommended next command; report only workflow state, blocker/current task, and next action unless the user asks for full detail.',
      'Dynamic routing comes from CLI/core output; follow the recommended next command and do not infer dynamic state from generated markdown.',
      'Use the fixed public lifecycle: /sdd:spec -> /sdd:plan -> /sdd:tasks -> /sdd:execute -> /sdd:ship.',
      'Use /sdd:tasks to produce AI-ready implementation tickets with work-unit context, boundaries, rollback units, completion evidence, validation expected results, and failure routes; verification-design semantics belong in tasks, not a public verifies stage.',
      'Use /sdd:execute for implementation, review, validation, debug, checkpoint, and evidence-judgment lanes; do not expose do/test/verify/goal-verify as public lifecycle stages.',
      'If status reports generated entry drift, missing config, compatibility drift, or projection drift, run sdd doctor and follow its current-run repair or rebuild recommendation before normal execute/ship.',
      'If status recommends a pending task, run sdd tasks inspect <task_id> and execute only the approved task boundary; scout/implementer/reviewer/validator participation should be recorded as stage evidence rather than hidden in the main chat.'
    ]
  },
  init: {
    summary: 'Initialize .sdd project configuration and managed AI tool entries for the current repository; workflow partition documents are entered through the spec stage, not init.',
    requiredCommands: ['sdd init --ai claude-code', 'sdd status', 'sdd instructions spec --json', 'sdd doctor'],
    allowedSideEffects: ['write .sdd/project.yml', 'initialize runtime.sqlite state', 'write managed generated AI entries'],
    forbiddenSideEffects: ['create workflow partition documents unless explicitly using the spec stage', 'overwrite foreign AI entry files', 'background write', 'auto commit'],
    nextSteps: ['Run sdd init --ai claude-code.', 'Run sdd status to inspect current Git branch partition state and the recommended next command.', 'Use the spec stage to create or refine specs/<partition>/spec.md; omitted --branch uses the current Git branch, explicit --branch uses the requested partition.', 'Run sdd doctor after initialization.']
  },
  doctor: {
    summary: 'Check project config, scoped runtime evidence, generated AI entry drift, and deterministic recover/reconcile guidance.',
    requiredCommands: ['sdd doctor fast --branch <branch>', 'sdd doctor deep --branch <branch>', 'sdd doctor recover --branch <branch>', 'sdd run archive <run_id> --reason <text>'],
    allowedSideEffects: ['read .sdd state', 'read specs documents', 'read generated AI entries', 'archive failed exploratory run state when explicitly requested'],
    forbiddenSideEffects: ['delete run evidence', 'write project source files', 'background write', 'worktree creation', 'run deep historical scans unless explicitly requested'],
    nextSteps: ['Run sdd doctor fast for normal current-run health checks.', 'Use sdd doctor deep for explicit historical audit.', 'Use sdd doctor recover for deterministic rebuild/reinspect/reconcile guidance without automatic destructive cleanup.', 'Use sdd run archive <run_id> --reason <text> for failed exploratory runs instead of deleting evidence.', 'Run sdd update if generated entry drift is reported.']
  },
  update: {
    summary: 'Refresh missing or drifted managed AI tool entries.',
    requiredCommands: ['sdd update', 'sdd doctor'],
    allowedSideEffects: ['write managed generated AI entries'],
    forbiddenSideEffects: ['overwrite foreign AI entry files', 'modify user source code', 'auto commit'],
    nextSteps: ['Run sdd update.', 'Run sdd doctor to verify drift is resolved.']
  },
  spec: {
    summary: 'Enter the spec stage through projection-backed SpecStageWorkOrderHandoff, then let spec-manager produce or refine specs/<partition>/spec.md V3 as the only runtime primary spec artifact for plan/tasks.',
    requiredCommands: ['sdd status', 'sdd instructions spec --json', 'read specs/<partition>/spec.md', 'write specs/<partition>/spec.md', 'sdd spec close --branch <branch> --json'],
    allowedSideEffects: ['read project context', 'read the resolved specs/<partition> directory', 'write final spec.md V3 after spec-manager synthesis', 'optionally write spec-stage side logs under .sdd/runs/<branch>/spec/'],
    forbiddenSideEffects: ['implement code', 'design technical solution in spec.md', 'write spec-stage subagent output as runtime primary evidence', 'silently advance to plan', 'auto commit'],
    nextSteps: ['Resolve the workflow partition: omit --branch to use the current Git branch, or pass --branch <name> only when intentionally writing another partition.', 'Run sdd instructions spec --json and read specStageWorkOrderHandoff; if it is missing, stop on the runtime authority repair reason instead of writing spec.md directly.', 'Hand off to spec-manager with the user request, current spec.md when present, the spec.md V3 artifact-depth template, and the projection-backed handoff.', 'Spec-manager uses the content chain surface request -> reframed problem -> real intent -> scope boundary -> acceptance criterion -> evidence target; it resolves knowable or researchable uncertainty through scout evidence when useful and asks the user only for blocking user decisions.', 'Spec-reviewer pressure should identify changelog-only specs, hidden user decisions, weak acceptance evidence, and plan/task leakage as repairable content findings, not runtime primary evidence.', 'Final spec.md V3 should contain Problem Reframing / Intent Discovery, Change Delta, Scope, Requirements with reasoning, Acceptance Criteria / Evidence Targets, Definitions / Rules, Planning Constraints / Signals, Open Questions / Ambiguity Ledger, and Close Quality Evidence.', 'Treat scout output, review output, and manager trace as internal or side-log material; runtime spec close accepts final spec.md ref/hash plus boundary facts only.', 'Do not include legacy lifecycle metadata, runtime gate metadata, candidate/analyzer handoff wording, implementation plan, task list, validation plan, or subagent trace in spec.md.', 'If blocking user decisions remain before plan, spec-manager must ask the user before producing a close-ready final spec.md.', 'Run sdd spec close --branch <branch> --json after final spec.md V3 is ready; plan/tasks must consume only the runtime accepted spec ref/hash.']
  },
  plan: {
    summary: 'Enter the plan stage through projection-backed PlanStageWorkOrderHandoff, then let plan-manager produce specs/<partition>/plan.md V3 as an AI-ready technical design artifact for tasks.',
    requiredCommands: ['sdd status', 'sdd instructions plan --json', 'read planStageWorkOrderHandoff.acceptedSpecRef', 'read accepted specs/<partition>/spec.md by matching hash', 'write specs/<partition>/plan.md', 'sdd plan close --branch <branch> --json'],
    allowedSideEffects: ['read project context', 'read runtime-accepted spec document by ref/hash', 'write final plan.md V3 after plan-manager synthesis', 'optionally write plan-stage side logs under .sdd/runs/<branch>/plan/'],
    forbiddenSideEffects: ['runtime-authored Markdown artifacts', 'implement code', 'silently advance to tasks', 'bypass unresolved spec gaps', 'write plan-stage side logs as runtime primary evidence', 'put task topology or task decomposition in plan.md'],
    nextSteps: ['Run sdd instructions plan --json and read planStageWorkOrderHandoff; if it is missing, stop on the runtime authority repair reason instead of planning from latest spec.md.', 'Verify the opened specs/<partition>/spec.md content hash matches planStageWorkOrderHandoff.acceptedSpecRef before planning.', 'Hand off to plan-manager with the accepted spec, current plan.md when present, the plan.md V3 technical design depth template, and the projection-backed handoff.', 'Plan-manager uses the content chain code/data fact -> design implication -> technical decision -> risk control -> validation scenario, grounded in concrete project files, APIs, SQL, UI, config, or tests.', 'Use plan-scout as bounded evidence-to-plan input when code/data/domain facts are missing, and use plan-review-agent to detect dense-but-shallow plans, vague mappings, missing risk controls, weak validation hooks, and task-list leakage.', 'Do not consume spec-stage side logs, subagent payload, warnings, or spec-manager internal trace as plan input; do not expose plan-stage side logs to tasks-stage as primary input.', 'Final plan.md V3 should contain Upstream Spec Trace, Planning Problem / Strategy Framing, Current Implementation Map, Target Design Overview, Change Topology / Responsibility Boundaries, Interface / API / Schema Design, State / Data / Concurrency Design, Key Design Decisions, Alternatives Considered, Risk Controls, Validation Strategy, Rollout / Rollback / Compatibility, Task-stage Constraints, Open Questions / User Decisions, and Plan Close Quality Evidence.', 'If blocking design decisions or open questions remain before tasks, plan-manager must ask the user before producing a close-ready final plan.md.', 'Plan side logs and professional agent findings may exist as optional/internal audit material, but runtime plan close accepts final plan.md ref/hash plus boundary facts only.', 'Do not include task graph, task units, task decomposition, code diff, validation results, runtime gate metadata, candidate/analyzer wording, or subagent trace in plan.md.', 'Run sdd plan close --branch <branch> --json after final plan.md V3 is ready; tasks must consume only the runtime accepted spec and plan refs/hashes.']
  },
  tasks: {
    summary: 'Enter the tasks stage through projection-backed TasksStageWorkOrderHandoff, then let tasks-manager produce specs/<partition>/tasks.md V2 as a readable execute playbook, not a runtime metadata form.',
    requiredCommands: ['sdd status', 'sdd instructions tasks --json', 'read tasksStageWorkOrderHandoff.acceptedSpecRef', 'read tasksStageWorkOrderHandoff.acceptedPlanRef', 'read accepted specs/<partition>/spec.md and plan.md by matching hashes', 'sdd tasks format', 'write specs/<partition>/tasks.md', 'sdd tasks close --branch <branch> --json'],
    allowedSideEffects: ['read runtime-accepted spec and plan documents by ref/hash', 'write final tasks.md V2 after tasks-manager synthesis', 'optionally write tasks-stage side logs under .sdd/runs/<branch>/tasks/'],
    forbiddenSideEffects: ['runtime-authored Markdown artifacts', 'implement code', 'execute dependency waves', 'run validation commands', 'silently advance to execute', 'turn tasks.md into project-management backlog', 'write tasks-stage side logs as runtime primary evidence'],
    nextSteps: ['Run sdd instructions tasks --json and read tasksStageWorkOrderHandoff; if it is missing, stop on the runtime authority repair reason instead of slicing from latest docs.', 'Verify opened specs/<partition>/spec.md and plan.md content hashes match tasksStageWorkOrderHandoff accepted upstream refs before task slicing.', 'Hand off to tasks-manager with accepted spec, accepted plan, current tasks.md when present, the tasks.md V2 execution playbook rubric, and the projection-backed handoff.', 'Tasks-manager builds coverage across requirements, acceptance criteria, plan decisions, risks, and non-goals, then writes task units using the chain: plan decision -> work-unit boundary -> dependency / rollback rationale -> internal execution sequence -> completion evidence -> one-to-one validation task -> failure route.', 'Do not mechanically split by file type: if backend Java, SQL, XML/Dubbo wiring, UI/config, or other surfaces are one rollback unit, keep them in one implementation task and write ordered internal steps for execute.', 'Every implementation task must hand off to exactly one validation task, and every validation task must validate exactly one implementation task; split broad validation scenarios into per-task checks instead of many-to-one mappings.', 'Prefer readable execute context over schema-first metadata: each task should explain why it exists, where execute should start, what to change, what not to change, what proves completion, which validation task proves it, and where failure routes.', 'Implementation tasks do code review and basic code sanity only; validation closure belongs to validation task units and execute validation lanes.', 'Use task-slicer when rollback unit, dependency unlock, validation closure, shared writable ownership, or parallelism safety is unclear.', 'Use task-review-agent to detect TOO_THIN_FOR_EXECUTE, CHECKLIST_TASKS, SCHEMA_FIRST_TASKS, BOUNDARY_CONFLICT, VALIDATION_INSUFFICIENT, oversized-without-sequence, many-to-one validation, scope expansion, missing expected results, and missing failure routes.', 'Keep only minimal structured anchors needed for routing and parsing; do not add obligation matrices, runtime projection payloads, or metadata fields just to force quality.', 'Tasks side logs and review notes may exist as optional/internal audit material, but runtime tasks close accepts final tasks.md ref/hash plus boundary facts only.', 'Do not include code diff, validation execution results, long-term backlog state, runtime gate metadata, candidate/analyzer wording, subagent trace, or obligation/projection payloads in tasks.md.', 'Run sdd tasks close --branch <branch> --json after final tasks.md V2 is ready; execute must consume only the runtime accepted tasks ref/hash plus minimal task routing/read model.']
  },
  execute: {
    summary: 'Use /sdd:execute to consume accepted tasks.md ref/hash and the selected task brief, then implement or validate from readable task context without reinterpreting spec.md or plan.md.',
    requiredCommands: ['sdd status', 'sdd instructions execute --json', 'sdd tasks inspect <bound_task_id>', 'sdd execute --branch <branch> --json', 'sdd execute close --branch <branch> --json'],
    allowedSideEffects: ['modify files within selected task boundaries', 'run declared validation commands', 'write optional agent-authored execute side evidence under .sdd/runs/<branch>/execute/', 'update runtime.sqlite projections and run state through runtime commands'],
    forbiddenSideEffects: ['runtime-authored Markdown artifacts', 'background write', 'worktree creation', 'auto commit', 'expand beyond selected task boundary without checkpoint', 'treat command success alone as semantic PASS', 'publish or push'],
    nextSteps: ['Run sdd status and confirm the active public stage is execute or the recommended next command routes to execute.', 'Use the accepted tasks -> execute handoff and selected task brief as the primary input; read spec.md/plan.md only as shallow constraints for ambiguity, acceptance mapping, and goal validation.', 'If the current tasks.md hash differs from the accepted tasks ref/hash, stop and route back to tasks close/repair before implementation.', 'Use implementation board lanes for implementation/review/debug work and validation/checkpoint/evidence-judgment work; report them as execute lane state, not separate public stages.', 'Start from task context: why the task exists, where to start, allowed/forbidden boundary, completion evidence, validation handoff, and failure route. Do not repair tasks.md during execute unless runtime routes back to tasks.', 'Close the public stage through sdd execute close --branch <branch> --json; execute close validates accepted tasks ref/hash and projections, not fixed execute Markdown evidence files.', 'Stop and route back to tasks/plan/spec if the task brief still lacks boundary, validation, checkpoint, acceptance, or routing context after reading the accepted tasks artifact.']
  },
  ship: {
    summary: 'Close ship readiness through agent-authored .sdd/runs/<branch>/ship/*.md evidence; optional release.md is ship-agent authored, not runtime-authored.',
    requiredCommands: ['sdd status', 'sdd instructions ship --json', 'write .sdd/runs/<branch>/ship/ship-readiness-vN.md', 'write .sdd/runs/<branch>/ship/release-review-vN.md', 'write .sdd/runs/<branch>/ship/ship-manager-vN.md', 'write .sdd/runs/<branch>/ship/ship-collaboration-contract-vN.md', 'sdd ship close --branch <branch> --json', 'npm run build', 'npm pack --dry-run --json', 'git status'],
    allowedSideEffects: ['read project status', 'read SDD documents and run evidence', 'write agent-authored .sdd/runs/<branch>/ship/*.md evidence', 'write optional agent-authored specs/<branch>/release.md', 'run local validation commands', 'record runtime ship projections in .sdd/runtime.sqlite'],
    forbiddenSideEffects: ['runtime-authored Markdown artifacts', 'npm publish', 'git push', 'git tag', 'create GitHub release', 'force push', 'auto commit', 'skip failed gates', 'treat historical doctor debt as a release blocker unless it affects current run evidence'],
    nextSteps: ['Run sdd status and confirm execute has accepted implementation, validation, checkpoint, and evidence-judgment evidence for the branch.', 'Have ship-manager/release agent author .sdd/runs/<branch>/ship/*.md evidence including a StageCollaborationContract; write specs/<branch>/release.md only as an explicit ship-agent artifact if needed.', 'Run sdd ship close --branch <branch> --json; runtime validates readiness refs/contracts/truthAlignment and writes only .sdd/runtime.sqlite.', 'Run package/build dry-run gates when preparing a real release.', 'Report PASS/BLOCKED by runtime ship readiness and local package checks.', 'Stop before npm publish, git push, git tag, or external release creation unless the user explicitly approves that separate action.']
  },
  };


export function getSddInstructions(action: string): SddInstructionPayload {
  if (!isInstructionAction(action)) {
    throw new Error(`Unknown instruction action: ${action}`);
  }
  return {
    contract: SDD_INSTRUCTIONS_CONTRACT,
    version: SDD_VERSION,
    action,
    ...INSTRUCTION_PAYLOADS[action]
  };
}

export function renderSddInstructions(payload: SddInstructionPayload): string {
  return [
    `${payload.action}: ${payload.summary}`,
    '',
    'Required commands:',
    ...payload.requiredCommands.map((command) => `- ${command}`),
    '',
    'Forbidden side effects:',
    ...payload.forbiddenSideEffects.map((effect) => `- ${effect}`),
    '',
    'Next steps:',
    ...payload.nextSteps.map((step) => `- ${step}`)
  ].join('\n');
}

function isInstructionAction(action: string): action is InstructionAction {
  return action === 'overview' || action === 'init' || action === 'doctor' || action === 'update' || action === 'spec' || action === 'plan' || action === 'tasks' || action === 'execute' || action === 'ship';
}

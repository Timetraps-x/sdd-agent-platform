import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { evaluateLifecycleRiskDecisionForModel, inspectLifecycleRiskDecisionForModel, readLifecycleRiskDecisionProjection, recordLifecycleRiskDecisionProjection, type LifecycleRiskDecision } from '@sdd-agent-platform/core/risk';
import { getSddInstructions, renderSddInstructions, type SddInstructionPayload } from '@sdd-agent-platform/core/instructions';
import { readLifecycleActionAuthority, readLifecycleGraphAuthority, recordLifecycleGraphBundle, type LifecycleActionAuthority, type LifecycleGraphAuthority } from '@sdd-agent-platform/core/lifecycle-graph';
import { parseSddBranch, resolveSddContext, type ContextResolverContract } from '@sdd-agent-platform/core/sdd-docs';
import { resolveWorkflowState } from '@sdd-agent-platform/core/workflow-state';
import { inspectWorkflowStageHandoff } from '@sdd-agent-platform/core/stage-runtime';
type SddStage = 'spec' | 'plan' | 'tasks' | 'execute' | 'ship';
import {
  reconcileExecuteCollaborationClosure,
  reconcilePlanCollaborationClosure,
  reconcileShipCollaborationClosure,
  reconcileSpecCollaborationClosure,
  reconcileTasksCollaborationClosure
} from '@sdd-agent-platform/core/stage-collaboration';
import { readBranchContext, readResolvedBranch } from '../args.js';
import { hasHelpFlag, readOption } from '../options.js';
import { jsonOutput, renderTextOrJson, wantsJson } from '../renderers/json.js';

export interface CliResult {
  exitCode: number;
  output?: string;
  error?: string;
}

type CloseStage = SddStage;

type StageCloseResult = Awaited<ReturnType<typeof reconcileSpecCollaborationClosure>>
  | Awaited<ReturnType<typeof reconcilePlanCollaborationClosure>>
  | Awaited<ReturnType<typeof reconcileTasksCollaborationClosure>>
  | Awaited<ReturnType<typeof reconcileExecuteCollaborationClosure>>
  | Awaited<ReturnType<typeof reconcileShipCollaborationClosure>>;

const CLOSE_STAGES: CloseStage[] = ['spec', 'plan', 'tasks', 'execute', 'ship'];
const ENTRY_STAGES = ['spec', 'plan', 'tasks'] as const;
const LIFECYCLE_ENTRY_NEXT_ACTION = 'Run sdd spec --branch <branch> --json to create or refresh lifecycle authority before using later stage-local entries.';

export async function handleStageCloseCommand(projectRoot: string, command: string | undefined, subcommand: string | undefined, rest: string[]): Promise<CliResult | null> {
  if (isStageEntry(command) && (subcommand === undefined || subcommand.startsWith('--'))) {
    const entryArgs = [subcommand, ...rest].filter((item): item is string => Boolean(item));
    if (hasHelpFlag(entryArgs)) {
      return { exitCode: 0, output: stageEntryUsage(command) };
    }
    const context = await resolveSddContext(projectRoot, readBranchContext(entryArgs));
    const payload = await resolveStageEntryPayload(projectRoot, command, context);
    return {
      exitCode: 0,
      output: renderTextOrJson(entryArgs, payload, renderStageEntryInstructions)
    };
  }

  if (!isCloseStage(command)) {
    return null;
  }
  if (subcommand !== 'close') {
    return null;
  }
  if (hasHelpFlag(rest)) {
    return { exitCode: 0, output: stageCloseUsage(command) };
  }

  const branch = await readResolvedBranch(projectRoot, rest);
  const targetResolution = closeTargetStage(command, rest);
  if (!targetResolution.valid) {
    const payload = stageCloseBlockedPayload(command, branch, [targetResolution.reason]);
    return {
      exitCode: 1,
      output: wantsJson(rest) ? jsonOutput(payload, rest) : renderBlockedStageClosePayload(payload)
    };
  }
  const stage = targetResolution.stage;
  const decision = await lifecycleDecisionForClose(projectRoot, stage, branch);
  if (!decision.decision) {
    const payload = stageCloseBlockedPayload(stage, branch, decision.reasons);
    return {
      exitCode: 1,
      output: wantsJson(rest) ? jsonOutput(payload, rest) : renderBlockedStageClosePayload(payload)
    };
  }
  const authority = await ensureStageCloseLifecycleAuthority(projectRoot, stage, branch, decision.decision);
  if (authority.reasons.length > 0) {
    const payload = stageCloseBlockedPayload(stage, branch, authority.reasons);
    return {
      exitCode: 1,
      output: wantsJson(rest) ? jsonOutput(payload, rest) : renderBlockedStageClosePayload(payload)
    };
  }
  const runId = readOption(rest, '--run') ?? undefined;
  const result = await reconcileStageClose(projectRoot, stage, decision.decision, runId);
  await refreshLifecycleGraphAfterClose(projectRoot, decision.decision, result);
  const payload = stageClosePayload(stage, result);
  return {
    exitCode: payload.stageDecision.status === 'completed' ? 0 : 1,
    output: wantsJson(rest) ? jsonOutput(payload, rest) : renderStageClosePayload(payload)
  };
}

function isCloseStage(value: string | undefined): value is CloseStage {
  return CLOSE_STAGES.includes(value as CloseStage);
}

function isStageEntry(value: string | undefined): value is typeof ENTRY_STAGES[number] {
  return ENTRY_STAGES.includes(value as typeof ENTRY_STAGES[number]);
}

type StageEntryStage = typeof ENTRY_STAGES[number];

type StageWorkOrderHandoff = {
  contract: string;
  stage: StageEntryStage;
  branch: string;
  partition: string;
  handoffTo: string;
  targetRef: string | null;
  workOrderId: string;
  workOrderRef: { ref: string; hash?: string };
  requiredInputRefs: string[];
  requiredOutputKinds: string[];
  closureCommand: string;
  authority: {
    status: 'ready' | 'blocked' | 'repair';
    action: LifecycleActionAuthority['action'];
    canonicalCommand: string | null;
    reasons: string[];
  };
} & Record<string, unknown>;

export type StageEntryPayload = SddInstructionPayload & {
  context: Pick<ContextResolverContract, 'branch' | 'partition' | 'rawBranch' | 'branchSource' | 'currentGitBranch' | 'workingTreeMatched' | 'specDir'>;
  projectionRender: {
    source: 'runtime_kernel';
    branch: string;
    nextAction: {
      status: LifecycleActionAuthority['action'];
      targetStage: SddStage | null;
      command: string | null;
    };
    allowedCommands: string[];
  };
  runtimeAuthority: {
    status: LifecycleGraphAuthority['status'];
    action: LifecycleActionAuthority['action'];
    routeStatus: string | null;
    nextStage: string | null;
    canonicalCommand: string | null;
    workOrders: Array<{ stage: string; workOrderId: string; closureCommand: string }>;
    reasons: string[];
  };
  specStageWorkOrderHandoff?: StageWorkOrderHandoff | null;
  planStageWorkOrderHandoff?: StageWorkOrderHandoff | null;
  tasksStageWorkOrderHandoff?: StageWorkOrderHandoff | null;
};

export async function resolveStageEntryPayload(projectRoot: string, stage: StageEntryStage, context: ContextResolverContract): Promise<StageEntryPayload> {
  const authority = stage === 'spec'
    ? await refreshSpecEntryLifecycleAuthority(projectRoot, context.partition)
    : await readLifecycleGraphAuthority(projectRoot, { branch: context.partition });
  const actionAuthority = await readLifecycleActionAuthority(projectRoot, { branch: context.partition }, stage);
  const handoff = buildStageWorkOrderHandoff(stage, context, actionAuthority);
  return {
    ...getSddInstructions(stage),
    context: {
      branch: context.branch,
      partition: context.partition,
      rawBranch: context.rawBranch,
      branchSource: context.branchSource,
      currentGitBranch: context.currentGitBranch,
      workingTreeMatched: context.workingTreeMatched,
      specDir: context.specDir
    },
    projectionRender: {
      source: 'runtime_kernel',
      branch: context.partition,
      nextAction: {
        status: actionAuthority.action,
        targetStage: actionAuthority.nextStage,
        command: actionAuthority.canonicalCommand
      },
      allowedCommands: actionAuthority.canonicalCommand ? [actionAuthority.canonicalCommand] : []
    },
    runtimeAuthority: {
      status: authority.status,
      action: actionAuthority.action,
      routeStatus: authority.route?.payload.status ?? null,
      nextStage: authority.route?.payload.nextStage ?? null,
      canonicalCommand: actionAuthority.canonicalCommand,
      workOrders: authority.workOrders.map((workOrder) => ({
        stage: workOrder.payload.stage,
        workOrderId: workOrder.payload.workOrderId,
        closureCommand: workOrder.payload.closureCommand
      })),
      reasons: actionAuthority.reasons.length > 0 ? actionAuthority.reasons : authority.reasons
    },
    ...stageHandoffPayload(stage, handoff)
  };
}

function buildStageWorkOrderHandoff(stage: StageEntryStage, context: ContextResolverContract, actionAuthority: LifecycleActionAuthority): StageWorkOrderHandoff | null {
  if (actionAuthority.action !== 'proceed' || actionAuthority.workOrder?.payload.stage !== stage) {
    return null;
  }
  const workOrder = actionAuthority.workOrder;
  const targetRef = workOrder.payload.targetRef?.ref ?? null;
  return {
    contract: `sdd-${stage}-stage-work-order-handoff-v1`,
    stage,
    branch: context.branch,
    partition: context.partition,
    handoffTo: String(workOrder.payload.workOrder.stageManager),
    targetRef,
    workOrderId: workOrder.payload.workOrderId,
    workOrderRef: {
      ref: `${workOrder.projectionType}:${workOrder.scopeKey}`,
      hash: workOrder.inputHash
    },
    requiredInputRefs: workOrder.payload.requiredInputRefs.map(formatRuntimeRef),
    requiredOutputKinds: workOrder.payload.requiredOutputKinds,
    closureCommand: workOrder.payload.closureCommand,
    authority: {
      status: 'ready',
      action: actionAuthority.action,
      canonicalCommand: actionAuthority.canonicalCommand,
      reasons: actionAuthority.reasons
    },
    ...stageSpecificHandoffRefs(stage, context, targetRef)
  };
}

function stageHandoffPayload(stage: StageEntryStage, handoff: StageWorkOrderHandoff | null): Pick<StageEntryPayload, 'specStageWorkOrderHandoff' | 'planStageWorkOrderHandoff' | 'tasksStageWorkOrderHandoff'> {
  return {
    specStageWorkOrderHandoff: stage === 'spec' ? handoff : null,
    planStageWorkOrderHandoff: stage === 'plan' ? handoff : null,
    tasksStageWorkOrderHandoff: stage === 'tasks' ? handoff : null
  };
}

function stageSpecificHandoffRefs(stage: StageEntryStage, context: ContextResolverContract, targetRef: string | null): Record<string, string | null> {
  if (stage === 'spec') {
    return { targetSpecRef: targetRef };
  }
  if (stage === 'plan') {
    return {
      upstreamAcceptedSpecRef: `specs/${context.partition}/spec.md`,
      targetPlanRef: targetRef
    };
  }
  return {
    acceptedSpecRef: `specs/${context.partition}/spec.md`,
    acceptedPlanRef: `specs/${context.partition}/plan.md`,
    targetTasksRef: targetRef
  };
}

function formatRuntimeRef(ref: { kind: string; ref: string; hash?: string }): string {
  return ref.hash ? `${ref.kind}:${ref.ref}#${ref.hash}` : `${ref.kind}:${ref.ref}`;
}

async function refreshSpecEntryLifecycleAuthority(projectRoot: string, branch: string): Promise<LifecycleGraphAuthority> {
  const model = await parseSddBranch(projectRoot, branch);
  const decision = forceFullLifecycleEntryDecision(evaluateLifecycleRiskDecisionForModel(branch, model));
  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordLifecycleGraphBundle(projectRoot, decision, { activeStage: 'spec' });
  return readLifecycleGraphAuthority(projectRoot, { branch });
}

function forceFullLifecycleEntryDecision(decision: LifecycleRiskDecision): LifecycleRiskDecision {
  const requiredStages: SddStage[] = ['spec', 'plan', 'tasks', 'execute', 'ship'];
  return {
    ...decision,
    profile: 'full',
    requiredStages,
    skippedStages: [],
    blockedStages: [],
    approvalPolicy: decision.humanCheckpointRequired ? 'human-required' : 'review-required',
    reasons: uniqueStrings(['Spec entry initializes the full public SDD lifecycle authority.', ...decision.reasons])
  };
}

export function renderStageEntryInstructions(payload: StageEntryPayload): string {
  return [
    renderSddInstructions(payload),
    '',
    'Resolved partition:',
    `- branch=${payload.context.branch}`,
    `- raw_branch=${payload.context.rawBranch}`,
    `- source=${payload.context.branchSource}`,
    `- spec_dir=${payload.context.specDir}`,
    `- current_git_branch=${payload.context.currentGitBranch ?? 'none'}`,
    `- working_tree_matched=${payload.context.workingTreeMatched ?? 'unknown'}`,
    '',
    'Runtime authority:',
    `- status=${payload.runtimeAuthority.status}`,
    `- action=${payload.runtimeAuthority.action}`,
    `- route_status=${payload.runtimeAuthority.routeStatus ?? 'missing'}`,
    `- next_stage=${payload.runtimeAuthority.nextStage ?? 'none'}`,
    `- canonical_command=${payload.runtimeAuthority.canonicalCommand ?? 'none'}`,
    ...renderStageEntryHandoff(payload),
    ...payload.runtimeAuthority.workOrders.map((workOrder) => `- work_order=${workOrder.stage}:${workOrder.workOrderId}; closure=${workOrder.closureCommand}`),
    ...payload.runtimeAuthority.reasons.map((reason) => `- reason=${reason}`)
  ].join('\n');
}

function renderStageEntryHandoff(payload: StageEntryPayload): string[] {
  const handoff = payload.specStageWorkOrderHandoff ?? payload.planStageWorkOrderHandoff ?? payload.tasksStageWorkOrderHandoff ?? null;
  if (!handoff) {
    return ['- handoff=none'];
  }
  return [
    `- handoff=${handoff.contract}; to=${handoff.handoffTo}; target=${handoff.targetRef ?? 'none'}`,
    `- handoff_work_order=${handoff.workOrderRef.ref}`
  ];
}

function stageEntryUsage(stage: typeof ENTRY_STAGES[number]): string {
  return `Usage: sdd ${stage} [--branch <branch>] [--json|--compact-json]\n\nThis command prints the generated ${stage}-stage entry contract. Use sdd ${stage} close --branch <branch> after agent-authored Markdown evidence exists.`;
}

type CloseTargetResolution = { valid: true; stage: CloseStage } | { valid: false; reason: string };

function closeTargetStage(command: CloseStage, rest: string[]): CloseTargetResolution {
  if (!rest.includes('--target')) {
    return { valid: true, stage: command };
  }
  const target = readOption(rest, '--target');
  if (!target || target.startsWith('--')) {
    return { valid: false, reason: '--target requires an internal runtime stage.' };
  }
  if (target === command) {
    return { valid: true, stage: command };
  }
  if (command === 'tasks' && target === 'execute') {
    return { valid: true, stage: 'execute' };
  }
  return { valid: false, reason: `Unsupported --target ${target} for sdd ${command} close.` };
}

async function reconcileStageClose(projectRoot: string, stage: CloseStage, decision: LifecycleRiskDecision, runId: string | undefined): Promise<StageCloseResult> {
  if (stage === 'spec') return reconcileSpecCollaborationClosure(projectRoot, {
    decision,
    runId,
    outputCloseRequest: { sectionCloseDeclaration: 'present', reviewSignal: 'present', blockingBeforePlanCount: 0 }
  });
  if (stage === 'plan') return reconcilePlanCollaborationClosure(projectRoot, {
    decision,
    runId,
    outputCloseRequest: { planCloseQualityEvidence: 'present', reviewSignal: 'present', blockingBeforeTasksCount: 0 }
  });
  if (stage === 'tasks') return reconcileTasksCollaborationClosure(projectRoot, {
    decision,
    runId,
    outputCloseRequest: await buildTasksOutputCloseRequest(projectRoot, decision.scope.branch)
  });
  const input = { decision, runId };
  if (stage === 'execute') return reconcileExecuteCollaborationClosure(projectRoot, input);
  return reconcileShipCollaborationClosure(projectRoot, input);
}

async function buildTasksOutputCloseRequest(projectRoot: string, branch: string) {
  const content = await readOptionalText(path.join(projectRoot, 'specs', branch, 'tasks.md'));
  const closeEvidence = content ? extractMarkdownSection(content, ['Tasks Close Quality Evidence', 'Close Quality Evidence']) ?? '' : '';
  const reviewSignal = hasTaskReviewVerdict(closeEvidence) ? 'present' : 'missing';
  const blockingBeforeExecuteCount = hasTaskReviewReconciliation(closeEvidence) ? 0 : 1;
  return {
    dependencyGraphStatus: 'present',
    validationSignalsStatus: 'present',
    reviewSignal,
    blockingBeforeExecuteCount
  };
}

async function readOptionalText(filePath: string): Promise<string | null> {
  try {
    return await readFile(filePath, 'utf8');
  } catch {
    return null;
  }
}

function extractMarkdownSection(content: string, section: string | string[]): string | null {
  for (const sectionName of Array.isArray(section) ? section : [section]) {
    const escaped = sectionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    const match = new RegExp(`^##\\s+(?:\\d+(?:\\.\\d+)*\\.?\\s+)?${escaped}\\s*$`, 'im').exec(content);
    if (!match) continue;
    const start = match.index + match[0].length;
    const rest = content.slice(start);
    const next = /^##\s+/im.exec(rest);
    return (next ? rest.slice(0, next.index) : rest).trim();
  }
  return null;
}

function hasTaskReviewVerdict(section: string): boolean {
  return /task-review-agent\s+(?:verdict|review)|review(?:_|\s+)signal|reviewed by task-review-agent/i.test(section);
}

function hasTaskReviewReconciliation(section: string): boolean {
  return /review(?:_|\s+)reconciliation|tasks-manager\s+(?:review\s+)?reconciliation|tasks-manager\s+(?:resolved|adjudicated)|review findings? reconciled|blocking findings resolved|task-review-agent findings resolved/i.test(section);
}

async function refreshLifecycleGraphAfterClose(projectRoot: string, decision: LifecycleRiskDecision, result: StageCloseResult): Promise<void> {
  const adjudication = result.adjudication as StageCloseAdjudicationView;
  const handoff = adjudication.handoffPacket;
  if (!handoff || handoff.status !== 'proposed') {
    return;
  }
  await recordLifecycleGraphBundle(projectRoot, decision, { generatedAt: handoff.decidedAt ?? handoff.createdAt, activeStage: handoff.toStage as SddStage });
}

async function ensureStageCloseLifecycleAuthority(projectRoot: string, stage: CloseStage, branch: string, decision: LifecycleRiskDecision): Promise<{ authority: LifecycleGraphAuthority; reasons: string[] }> {
  let authority = await readLifecycleGraphAuthority(projectRoot, { branch });
  if (authority.decision && (!authority.graph || !authority.route)) {
    await recordLifecycleGraphBundle(projectRoot, authority.decision.payload);
    authority = await readLifecycleGraphAuthority(projectRoot, { branch });
  }
  const activeDecision = authority.decision?.payload ?? decision;
  const action = await readLifecycleActionAuthority(projectRoot, { branch }, stage);
  const reasons = [...authority.reasons];
  if (authority.status !== 'fresh') {
    reasons.push('Stage close requires fresh lifecycle graph authority.');
  }
  if (activeDecision.blockedStages.includes(stage) || authority.route?.payload.status === 'blocked') {
    reasons.push(`Stage ${stage} close is blocked by the active lifecycle graph.`);
  }
  if (!activeDecision.requiredStages.includes(stage)) {
    reasons.push(`Stage ${stage} is skipped by the active lifecycle graph; close is not a legal next action.`);
  }
  const redirectedForRepair = action.action === 'redirect' && action.nextStage
    ? await closeRedirectIsOwnerStageRepair(projectRoot, stage, branch, action.nextStage)
    : false;
  if (action.action === 'redirect' && action.nextStage && !redirectedForRepair) {
    reasons.push(`Stage ${stage} close is not the current legal lifecycle action; expected ${action.nextStage}. Run ${action.canonicalCommand ?? 'the active lifecycle command'} first.`);
  } else if (action.action === 'repair') {
    reasons.push(...action.reasons);
  } else if (action.action === 'blocked') {
    reasons.push(...action.reasons);
  }
  if (activeDecision.requiredStages.includes(stage) && !authority.workOrders.some((workOrder) => workOrder.payload.stage === stage)) {
    reasons.push(`Stage ${stage} close requires a StageWorkOrderProjection before reconciliation.`);
  }
  return { authority, reasons: uniqueStrings(reasons) };
}

async function closeRedirectIsOwnerStageRepair(projectRoot: string, stage: CloseStage, branch: string, nextStage: SddStage): Promise<boolean> {
  if (stage !== 'tasks' || nextStage !== 'execute') {
    return false;
  }
  const model = await parseSddBranch(projectRoot, branch);
  const currentHash = model.documents.tasksHash;
  const handoff = (await inspectWorkflowStageHandoff(projectRoot, branch)).latestHandoff;
  const expectedRef = `specs/${branch}/tasks.md`;
  const acceptedRef = handoff && [...handoff.requiredInputRefs, ...handoff.outputRefs].find((ref) => ref.kind === 'document' && ref.ref === expectedRef);
  return Boolean(handoff?.fromStage === 'tasks' && handoff.toStage === 'execute' && acceptedRef?.hash && currentHash && acceptedRef.hash !== currentHash);
}

async function lifecycleDecisionForClose(projectRoot: string, stage: CloseStage, branch: string): Promise<{ decision: LifecycleRiskDecision | null; reasons: string[] }> {
  const model = await parseSddBranch(projectRoot, branch);
  const evaluated = evaluateLifecycleRiskDecisionForModel(branch, model);
  const reconciliationReasons = await truthReconciliationCloseReasons(projectRoot, stage, branch);
  if (reconciliationReasons) {
    return { decision: truthReconciliationLifecycleDecision(evaluated, stage, reconciliationReasons), reasons: [] };
  }
  const authority = await readLifecycleGraphAuthority(projectRoot, { branch });
  if (authority.status === 'fresh' && authority.decision) {
    return { decision: authority.decision.payload, reasons: authority.route?.payload.routeReason ? [authority.route.payload.routeReason] : authority.reasons };
  }
  if (stage === 'spec') {
    return { decision: evaluated, reasons: [] };
  }
  const diagnostic = await inspectLifecycleRiskDecisionForModel(projectRoot, branch, model);
  const existing = await readLifecycleRiskDecisionProjection(projectRoot, { branch });
  if (existing && diagnostic.status === 'fresh') {
    return { decision: existing.payload, reasons: diagnostic.reasons };
  }
  const headline = diagnostic.status === 'missing'
    ? 'Stage-local close requires active lifecycle authority created by sdd spec.'
    : diagnostic.status === 'stale'
      ? 'Stage-local close requires refreshed lifecycle authority because the active projection is stale.'
      : diagnostic.status === 'blocked'
        ? 'Stage-local close is blocked by the active lifecycle decision.'
        : 'Stage-local close requires refreshed lifecycle authority because the active projection is incompatible.';
  return { decision: null, reasons: uniqueStrings([headline, ...diagnostic.reasons, LIFECYCLE_ENTRY_NEXT_ACTION]) };
}

async function truthReconciliationCloseReasons(projectRoot: string, stage: CloseStage, branch: string): Promise<string[] | null> {
  const workflow = await resolveWorkflowState(projectRoot, { branch, branchSource: 'cli_option' });
  const reconciliation = workflow.truthReconciliation;
  if (!reconciliation || reconciliation.nextIntent.intent !== 'reconcile_truth' || reconciliation.nextIntent.targetRuntimeStage !== stage) {
    return null;
  }
  return reconciliation.reasons;
}

function truthReconciliationLifecycleDecision(decision: LifecycleRiskDecision, stage: CloseStage, reasons: string[]): LifecycleRiskDecision {
  return {
    ...decision,
    profile: 'full',
    requiredStages: allSddStages(),
    skippedStages: [],
    blockedStages: [],
    humanCheckpointRequired: false,
    approvalPolicy: 'review-required',
    reasons: uniqueStrings([`Truth reconciliation routes to ${stage} close; stale truth must not block owner-stage reconciliation.`, ...reasons, ...decision.reasons])
  };
}

function allSddStages(): SddStage[] {
  return ['spec', 'plan', 'tasks', 'execute', 'ship'];
}

type RuntimeRefView = { kind: string; ref: string; hash?: string };
type StageCloseClosureRefsView = {
  artifactRefs?: RuntimeRefView[];
  collaborationContractRef?: RuntimeRefView | null;
  lifecycleRiskProjectionRef?: RuntimeRefView | null;
  adjudicationProjectionRef?: RuntimeRefView | null;
  stageRunProjectionRef?: RuntimeRefView | null;
  workflowHandoffProjectionRef?: RuntimeRefView | null;
  reasons?: string[];
};
type StageCloseAdjudicationView = {
  health: string;
  stageDecision?: { status: string; health: string } | null;
  handoffPacket?: { fromStage: string; toStage: string; status: string; requiredInputRefs?: RuntimeRefView[]; createdAt?: string; decidedAt?: string } | null;
  closureRefs?: StageCloseClosureRefsView;
};

function stageClosePayload(stage: CloseStage, result: StageCloseResult) {
  const adjudication = result.adjudication as StageCloseAdjudicationView;
  const stageDecision = adjudication.stageDecision ?? { status: 'rejected', health: adjudication.health };
  const closureRefs = adjudication.closureRefs ?? {};
  const acceptedRef = acceptedRefForStage(stage, result);
  return {
    contract: 'sdd-stage-close-cli-result-v1',
    stage,
    runId: result.runId,
    branch: result.branch,
    health: adjudication.health,
    stageDecision: {
      status: stageDecision.status,
      health: stageDecision.health
    },
    acceptedRef,
    acceptedHash: acceptedRef?.hash ?? null,
    registeredArtifactRefs: result.registeredArtifacts.map((artifact) => artifact.ref),
    registeredCollaborationContracts: result.registeredCollaborationContracts.map((contract) => ({
      ref: contract.ref,
      hash: contract.hash,
      status: contract.status,
      validationErrors: contract.validationErrors
    })),
    handoff: adjudication.handoffPacket ? {
      fromStage: adjudication.handoffPacket.fromStage,
      toStage: adjudication.handoffPacket.toStage,
      status: adjudication.handoffPacket.status,
      requiredInputRefs: adjudication.handoffPacket.requiredInputRefs ?? []
    } : null,
    closureRefs: {
      artifactRefs: closureRefs.artifactRefs ?? [],
      collaborationContractRef: closureRefs.collaborationContractRef ?? null,
      lifecycleRiskProjectionRef: closureRefs.lifecycleRiskProjectionRef ?? null,
      adjudicationProjectionRef: closureRefs.adjudicationProjectionRef ?? null,
      stageRunProjectionRef: closureRefs.stageRunProjectionRef ?? null,
      workflowHandoffProjectionRef: closureRefs.workflowHandoffProjectionRef ?? null,
      reasons: closureRefs.reasons ?? []
    }
  };
}

function acceptedRefForStage(stage: CloseStage, result: StageCloseResult): RuntimeRefView | null {
  if (stage === 'spec') return 'acceptedSpecRef' in result ? result.acceptedSpecRef : null;
  if (stage === 'plan') return 'acceptedPlanRef' in result ? result.acceptedPlanRef : null;
  if (stage === 'tasks') return 'acceptedTasksRef' in result ? result.acceptedTasksRef : null;
  if (stage === 'execute') return 'acceptedExecuteRef' in result ? result.acceptedExecuteRef : null;
  return 'acceptedShipReadinessRef' in result ? result.acceptedShipReadinessRef : null;
}

function stageCloseBlockedPayload(stage: CloseStage, branch: string, reasons: string[]) {
  return {
    contract: 'sdd-stage-close-cli-result-v1',
    stage,
    runId: null,
    branch,
    health: 'blocked',
    stageDecision: {
      status: 'rejected',
      health: 'blocked'
    },
    acceptedRef: null,
    acceptedHash: null,
    registeredArtifactRefs: [],
    registeredCollaborationContracts: [],
    handoff: null,
    closureRefs: {
      artifactRefs: [],
      collaborationContractRef: null,
      lifecycleRiskProjectionRef: null,
      adjudicationProjectionRef: null,
      stageRunProjectionRef: null,
      workflowHandoffProjectionRef: null,
      reasons
    }
  };
}

type StageCloseCliPayload = ReturnType<typeof stageClosePayload> | ReturnType<typeof stageCloseBlockedPayload>;

function renderStageClosePayload(payload: StageCloseCliPayload): string {
  const lines = [
    `SDD ${payload.stage} close`,
    `health=${payload.health}`,
    `stageDecision.status=${payload.stageDecision.status}`,
    `acceptedRef=${payload.acceptedRef?.ref ?? 'none'}`,
    `acceptedHash=${payload.acceptedHash ?? 'none'}`,
    `registeredArtifactRefs=${payload.registeredArtifactRefs.length}`,
    `registeredCollaborationContracts=${payload.registeredCollaborationContracts.length}`
  ];
  if (payload.handoff) {
    lines.push(`handoff=${payload.handoff.fromStage}->${payload.handoff.toStage}:${payload.handoff.status}`);
  }
  if (payload.closureRefs.reasons.length > 0) {
    lines.push('reasons:');
    lines.push(...payload.closureRefs.reasons.map((reason) => `- ${reason}`));
  }
  return lines.join('\n');
}

function renderBlockedStageClosePayload(payload: ReturnType<typeof stageCloseBlockedPayload>): string {
  return renderStageClosePayload(payload);
}

function uniqueStrings(values: string[]): string[] {
  return Array.from(new Set(values.filter((value) => value.length > 0)));
}

function stageCloseUsage(stage: CloseStage): string {
  return `Usage: sdd ${stage} close [--branch <branch>] [--run <run_id>] [--json|--compact-json]`;
}

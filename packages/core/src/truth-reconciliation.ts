import type { RuntimeProjectionEnvelope, RuntimeRef, SddStage } from './contracts.js';
import { TRUTH_RECONCILIATION_PROJECTION_TYPE, runtimeProjectionStableHash } from './runtime-projection-p0.js';
import { listRuntimeProjections, recordRuntimeProjectionEnvelope, type RuntimeProjectionEnvelopeWriteResult } from './storage/runtime-store.js';
import type { TruthAlignmentProjection } from './stage-collaboration.js';
import type { WorkflowNextIntent } from './workflow-state/resolve.js';

export const TRUTH_RECONCILIATION_CONTRACT = 'sdd-truth-reconciliation-v1' as const;
export const TRUTH_RECONCILIATION_PRODUCER_VERSION = 'phase9.21-truth-reconciliation-v1' as const;

export type TruthDriftClass = 'documentation_catchup' | 'clarification' | 'acceptance_change' | 'scope_change' | 'implementation_mismatch' | 'validation_mismatch' | 'gate_policy_mismatch';
export type SemanticImpact = 'none' | 'bounded' | 'material';
export type TruthReconciliationOwnerStage = SddStage;

export interface TruthReconciliationDecision {
  contract: typeof TRUTH_RECONCILIATION_CONTRACT;
  branch: string;
  ownerStage: TruthReconciliationOwnerStage;
  changedRef: RuntimeRef;
  oldHash: string;
  newHash: string;
  changeKind: TruthDriftClass;
  semanticImpact: SemanticImpact;
  preservesEvidenceRefs: RuntimeRef[];
  supersedesEvidenceRefs: RuntimeRef[];
  invalidatesStages: SddStage[];
  minimalFrontier: SddStage[];
  nextIntent: WorkflowNextIntent;
  reasons: string[];
}

export const TRUTH_DRIFT_OWNER_STAGE: Record<TruthDriftClass, SddStage> = {
  documentation_catchup: 'spec',
  clarification: 'spec',
  acceptance_change: 'tasks',
  scope_change: 'spec',
  implementation_mismatch: 'do',
  validation_mismatch: 'test',
  gate_policy_mismatch: 'goal-verify'
};

const STAGE_ORDER: readonly SddStage[] = ['spec', 'plan', 'tasks', 'verifies', 'do', 'test', 'goal-verify', 'ship'];
const DOCUMENT_OWNER_STAGES = new Set<SddStage>(['spec', 'plan', 'tasks', 'verifies']);

export function truthReconciliationScopeKey(input: Pick<TruthReconciliationDecision, 'branch' | 'changedRef'>): string {
  return [input.branch, input.changedRef.ref, 'truth-reconciliation'].join(':');
}

export function buildTruthReconciliationDecision(input: { truthAlignment: TruthAlignmentProjection; nextIntent: WorkflowNextIntent; changedRef?: RuntimeRef; oldHash?: string; newHash?: string; changeKind?: TruthDriftClass }): TruthReconciliationDecision {
  const changeKind = input.changeKind ?? truthDriftClassForAlignment(input.truthAlignment);
  const ownerStage = truthReconciliationOwnerStage(changeKind, input.truthAlignment.ownerStage);
  const changedRef = input.changedRef ?? firstRef(input.truthAlignment.staleRefs) ?? firstRef(input.truthAlignment.declaredTruthRefs) ?? { kind: 'projection', ref: `phase9_12_truth_alignment:${input.truthAlignment.branch}` };
  const oldHash = input.oldHash ?? changedRef.hash ?? 'unknown';
  const newHash = input.newHash ?? 'unknown';
  const invalidatesStages = uniqueStages(input.truthAlignment.invalidatesStages);
  const minimalFrontier = minimalReworkFrontier({ ownerStage, semanticImpact: input.truthAlignment.semanticImpact, invalidatesStages });
  const preservesEvidenceRefs = input.truthAlignment.semanticImpact === 'material' ? [] : uniqueRuntimeRefs(input.truthAlignment.acceptedRealityRefs);
  const supersedesEvidenceRefs = input.truthAlignment.semanticImpact === 'material' ? uniqueRuntimeRefs(input.truthAlignment.acceptedRealityRefs) : [];
  return {
    contract: TRUTH_RECONCILIATION_CONTRACT,
    branch: input.truthAlignment.branch,
    ownerStage,
    changedRef,
    oldHash,
    newHash,
    changeKind,
    semanticImpact: input.truthAlignment.semanticImpact,
    preservesEvidenceRefs,
    supersedesEvidenceRefs,
    invalidatesStages,
    minimalFrontier,
    nextIntent: input.nextIntent,
    reasons: reconciliationReasons(input.truthAlignment, changeKind, ownerStage, minimalFrontier, preservesEvidenceRefs, supersedesEvidenceRefs)
  };
}

export async function recordTruthReconciliationDecision(projectRoot: string, decision: TruthReconciliationDecision, generatedAt?: string): Promise<RuntimeProjectionEnvelopeWriteResult<TruthReconciliationDecision>> {
  return recordRuntimeProjectionEnvelope(projectRoot, {
    projectionType: TRUTH_RECONCILIATION_PROJECTION_TYPE,
    scopeKey: truthReconciliationScopeKey(decision),
    inputHash: runtimeProjectionStableHash(decision),
    producer: 'phase9.21-truth-reconciliation-runtime',
    producerVersion: TRUTH_RECONCILIATION_PRODUCER_VERSION,
    generatedAt,
    payload: decision
  });
}

export async function readTruthReconciliationProjection(projectRoot: string, branch: string): Promise<RuntimeProjectionEnvelope<TruthReconciliationDecision> | null> {
  const projections = await listRuntimeProjections(projectRoot, [TRUTH_RECONCILIATION_PROJECTION_TYPE]);
  return projections
    .map((projection) => projection.payload as RuntimeProjectionEnvelope<TruthReconciliationDecision>)
    .filter((envelope) => envelope?.projectionType === TRUTH_RECONCILIATION_PROJECTION_TYPE && envelope.payload?.branch === branch)
    .sort((left, right) => right.generatedAt.localeCompare(left.generatedAt))[0] ?? null;
}

export function truthDriftClassForAlignment(alignment: Pick<TruthAlignmentProjection, 'status' | 'ownerStage' | 'semanticImpact' | 'invalidatesStages'>): TruthDriftClass {
  if (alignment.ownerStage === 'do' || alignment.invalidatesStages.includes('do')) {
    return 'implementation_mismatch';
  }
  if (alignment.ownerStage === 'test' || alignment.invalidatesStages.includes('test')) {
    return 'validation_mismatch';
  }
  if (alignment.ownerStage === 'goal-verify' || alignment.ownerStage === 'ship' || alignment.invalidatesStages.includes('goal-verify') || alignment.invalidatesStages.includes('ship')) {
    return 'gate_policy_mismatch';
  }
  if (alignment.ownerStage === 'tasks' || alignment.ownerStage === 'verifies') {
    return alignment.semanticImpact === 'none' ? 'documentation_catchup' : 'acceptance_change';
  }
  if (alignment.semanticImpact === 'none') {
    return 'documentation_catchup';
  }
  if (alignment.semanticImpact === 'bounded') {
    return 'clarification';
  }
  return 'scope_change';
}

export function truthReconciliationOwnerStage(changeKind: TruthDriftClass, alignmentOwnerStage: SddStage | null): SddStage {
  if (changeKind === 'documentation_catchup' && alignmentOwnerStage && DOCUMENT_OWNER_STAGES.has(alignmentOwnerStage)) {
    return alignmentOwnerStage;
  }
  if (changeKind === 'clarification' && alignmentOwnerStage && DOCUMENT_OWNER_STAGES.has(alignmentOwnerStage)) {
    return alignmentOwnerStage;
  }
  return TRUTH_DRIFT_OWNER_STAGE[changeKind];
}

export function minimalReworkFrontier(input: { ownerStage: SddStage; semanticImpact: SemanticImpact; invalidatesStages: SddStage[] }): SddStage[] {
  if (input.semanticImpact === 'none') {
    return [input.ownerStage];
  }
  if (input.semanticImpact === 'bounded') {
    return orderedUniqueStages([input.ownerStage, ...input.invalidatesStages]);
  }
  return orderedUniqueStages([input.ownerStage, ...input.invalidatesStages, ...downstreamStages(input.ownerStage)]);
}

function reconciliationReasons(alignment: TruthAlignmentProjection, changeKind: TruthDriftClass, ownerStage: SddStage, minimalFrontier: SddStage[], preservesEvidenceRefs: RuntimeRef[], supersedesEvidenceRefs: RuntimeRef[]): string[] {
  return [
    ...alignment.reasons,
    `Truth drift ${changeKind} routes to ${ownerStage}-manager; stage remains the lifecycle boundary, not an actor.`,
    `Minimal rework frontier: ${minimalFrontier.join(' -> ')}.`,
    preservesEvidenceRefs.length > 0 ? `Preserves ${preservesEvidenceRefs.length} accepted evidence ref(s).` : 'No accepted evidence refs are preserved by this reconciliation decision.',
    supersedesEvidenceRefs.length > 0 ? `Supersedes ${supersedesEvidenceRefs.length} accepted reality ref(s); new do/test evidence must be append-only.` : 'No accepted reality refs are superseded.'
  ];
}

function downstreamStages(stage: SddStage): SddStage[] {
  const index = STAGE_ORDER.indexOf(stage);
  return index < 0 ? [] : [...STAGE_ORDER.slice(index + 1)];
}

function orderedUniqueStages(stages: SddStage[]): SddStage[] {
  const set = new Set(stages);
  return STAGE_ORDER.filter((stage) => set.has(stage));
}

function uniqueStages(stages: SddStage[]): SddStage[] {
  return orderedUniqueStages(stages);
}

function uniqueRuntimeRefs(refs: RuntimeRef[]): RuntimeRef[] {
  const seen = new Set<string>();
  const result: RuntimeRef[] = [];
  for (const ref of refs) {
    const key = `${ref.kind}:${ref.ref}:${ref.hash ?? ''}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(ref);
    }
  }
  return result;
}

function firstRef(refs: RuntimeRef[]): RuntimeRef | null {
  return refs[0] ?? null;
}

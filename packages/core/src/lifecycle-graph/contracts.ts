import type { RuntimeProjectionEnvelope, RuntimeRef, RuntimeScope, SddStage } from '../contracts.js';
import type { LifecycleRiskDecision, LifecycleRiskProfile, RequiredEvidence } from '../risk/contracts.js';
import type {
  DoStageWorkOrder,
  GoalVerifyStageWorkOrder,
  PlanStageWorkOrder,
  ShipStageWorkOrder,
  SpecStageWorkOrder,
  TasksStageWorkOrder,
  TestStageWorkOrder,
  VerifiesStageWorkOrder
} from '../stage-collaboration.js';

export const LIFECYCLE_GRAPH_POLICY_VERSION = 'phase9.32-lifecycle-graph-v1';
export const LIFECYCLE_GRAPH_INSTANCE_PROJECTION_TYPE = 'phase9_lifecycle_graph_instance';
export const LIFECYCLE_ROUTE_PROJECTION_TYPE = 'phase9_lifecycle_route_projection';
export const STAGE_WORK_ORDER_PROJECTION_TYPE = 'phase9_stage_work_order_projection';
export const EVIDENCE_SELECTION_PROJECTION_TYPE = 'phase9_evidence_selection_projection';
export const DIAGNOSTIC_PROJECTION_TYPE = 'phase9_diagnostic_projection';

export type LifecycleGraphTemplateId = LifecycleRiskProfile;
export type LifecycleGraphNodeState = 'required' | 'skipped' | 'blocked';
export type LifecycleRouteStatus = 'ready' | 'blocked' | 'complete' | 'stale';
export type DiagnosticSeverity = 'info' | 'warning' | 'blocking';
export type DiagnosticKind = 'lifecycle_blocked' | 'missing_graph' | 'missing_work_order' | 'missing_evidence' | 'stale_projection' | 'dependency_blocked' | 'route_binding_failed' | 'workflow_gap';
export type StageWorkOrder = SpecStageWorkOrder | PlanStageWorkOrder | TasksStageWorkOrder | VerifiesStageWorkOrder | DoStageWorkOrder | TestStageWorkOrder | GoalVerifyStageWorkOrder | ShipStageWorkOrder;

export interface LifecycleGraphNode {
  stage: SddStage;
  state: LifecycleGraphNodeState;
  requiredBefore: SddStage | null;
  blockerRefs: RuntimeRef[];
  workOrderRef: RuntimeRef | null;
  evidenceSelectionRef: RuntimeRef | null;
}

export interface LifecycleGraphEdge {
  fromStage: SddStage;
  toStage: SddStage;
  kind: 'requires_handoff';
}

export interface LifecycleGraphInstance {
  contract: 'sdd-lifecycle-graph-instance-v1';
  scope: RuntimeScope;
  templateId: LifecycleGraphTemplateId;
  graphId: string;
  decisionRef: RuntimeRef;
  decisionInputHash: string;
  policyVersion: typeof LIFECYCLE_GRAPH_POLICY_VERSION;
  profile: LifecycleRiskProfile;
  nodes: LifecycleGraphNode[];
  edges: LifecycleGraphEdge[];
  requiredStages: SddStage[];
  skippedStages: SddStage[];
  blockedStages: SddStage[];
  activeStage: SddStage | null;
  nextStage: SddStage | null;
  terminalState: 'pending' | 'blocked' | 'complete';
  inputRefs: RuntimeRef[];
  inputHash: string;
  generatedAt: string;
  reasons: string[];
}

export interface LifecycleRouteProjection {
  contract: 'sdd-lifecycle-route-projection-v1';
  scope: RuntimeScope;
  graphRef: RuntimeRef;
  decisionRef: RuntimeRef;
  status: LifecycleRouteStatus;
  currentStage: SddStage | null;
  nextStage: SddStage | null;
  canonicalCommand: string | null;
  displayCommand: string | null;
  targetRuntimeStage: SddStage | null;
  routeReason: string;
  blockerRefs: RuntimeRef[];
  requiredInputRefs: RuntimeRef[];
  evidenceSurface: string[];
  authority: 'lifecycle_graph';
  fallbackUsed: false;
  inputHash: string;
  generatedAt: string;
}

export interface ArtifactSchemaProjection {
  kind: string;
  requiredFields: string[];
}

export interface StageWorkOrderProjection {
  contract: 'sdd-stage-work-order-projection-v1';
  scope: RuntimeScope;
  stage: SddStage;
  graphRef: RuntimeRef;
  decisionRef: RuntimeRef;
  workOrderId: string;
  workOrder: StageWorkOrder;
  targetRef: RuntimeRef | null;
  targetHash: string | null;
  closureCommand: string;
  requiredInputRefs: RuntimeRef[];
  requiredOutputKinds: string[];
  artifactSchemas: ArtifactSchemaProjection[];
  inputHash: string;
  generatedAt: string;
}

export interface EvidenceSelectionProjection {
  contract: 'sdd-evidence-selection-projection-v1';
  scope: RuntimeScope;
  stage: SddStage;
  graphRef: RuntimeRef;
  decisionRef: RuntimeRef;
  requiredEvidence: RequiredEvidence[];
  requiredOutputKinds: string[];
  requiredInputRefs: RuntimeRef[];
  acceptedEvidenceRefs: RuntimeRef[];
  missingEvidence: string[];
  evidenceSurface: string[];
  status: 'ready' | 'missing' | 'blocked' | 'not_required';
  inputHash: string;
  generatedAt: string;
}

export interface DiagnosticProjection {
  contract: 'sdd-diagnostic-projection-v1';
  scope: RuntimeScope;
  graphRef: RuntimeRef | null;
  stage: SddStage | null;
  diagnosticId: string;
  severity: DiagnosticSeverity;
  kind: DiagnosticKind;
  message: string;
  ownerStage: SddStage | 'lifecycle' | null;
  expected: string;
  actual: string;
  reasonRefs: RuntimeRef[];
  blockerRefs: RuntimeRef[];
  recommendedCommand: string;
  recoveryCommands: string[];
  authority: 'lifecycle_graph';
  inputHash: string;
  generatedAt: string;
}

export type LifecycleActionKind = 'proceed' | 'redirect' | 'repair' | 'blocked' | 'complete';

export interface LifecycleActionAuthority {
  action: LifecycleActionKind;
  scope: RuntimeScope;
  requestedStage: SddStage | null;
  status: LifecycleGraphAuthority['status'];
  decision: RuntimeProjectionEnvelope<LifecycleRiskDecision> | null;
  route: RuntimeProjectionEnvelope<LifecycleRouteProjection> | null;
  workOrder: RuntimeProjectionEnvelope<StageWorkOrderProjection> | null;
  nextStage: SddStage | null;
  canonicalCommand: string | null;
  reasons: string[];
  safeToWriteRuntimeArtifacts: boolean;
}

export interface LifecycleGraphBundleWriteResult {
  graph: RuntimeProjectionEnvelope<LifecycleGraphInstance>;
  route: RuntimeProjectionEnvelope<LifecycleRouteProjection>;
  workOrders: RuntimeProjectionEnvelope<StageWorkOrderProjection>[];
  evidenceSelections: RuntimeProjectionEnvelope<EvidenceSelectionProjection>[];
  diagnostics: RuntimeProjectionEnvelope<DiagnosticProjection>[];
}

export interface LifecycleGraphAuthority {
  scope: RuntimeScope;
  decision: RuntimeProjectionEnvelope<LifecycleRiskDecision> | null;
  graph: RuntimeProjectionEnvelope<LifecycleGraphInstance> | null;
  route: RuntimeProjectionEnvelope<LifecycleRouteProjection> | null;
  workOrders: RuntimeProjectionEnvelope<StageWorkOrderProjection>[];
  evidenceSelections: RuntimeProjectionEnvelope<EvidenceSelectionProjection>[];
  diagnostics: RuntimeProjectionEnvelope<DiagnosticProjection>[];
  status: 'fresh' | 'missing' | 'incomplete';
  reasons: string[];
}

import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import type { RuntimeProjectionEnvelope, RuntimeRef, RuntimeScope, SddStage } from './contracts.js';
import { LIFECYCLE_DECISION_CONTRACT, LIFECYCLE_DECISION_VERSION, STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION, STAGE_RUN_CONTRACT_VERSION, WORKFLOW_HANDOFF_CONTRACT_VERSION } from './contracts.js';
import type { LifecycleRiskDecision } from './risk/contracts.js';
import { LIFECYCLE_RISK_DECISION_PROJECTION_TYPE, lifecycleRiskDecisionScopeKey, recordLifecycleRiskDecisionProjection } from './risk/kernel.js';
import { createRun } from './run-state/run-state.js';
import type { RunStateLifecycleDecisionRecord } from './run-state/model.js';
import { normalizePortablePath } from './path-safety.js';
import { getBranchStageEvidenceDir, normalizeBranchStageEvidenceRef, toBranchStageEvidenceRef } from './runtime-paths.js';
import { resolveSddContext } from './sdd-docs/context.js';
import { hashDocumentContent, hashSemanticDocument, hashTasksContract } from './sdd-docs/document-hashes.js';
import { parseSddTasksMarkdown } from './sdd-docs/task-parser.js';
import type { StageRun, WorkflowHandoff } from './stage-runtime/contracts.js';
import { readWorkflowHandoffProjection, recordStageRunProjection, recordWorkflowHandoffProjection, STAGE_RUN_PROJECTION_TYPE, stageRunScopeKey, WORKFLOW_HANDOFF_PROJECTION_TYPE, workflowHandoffScopeKey } from './stage-runtime/runtime.js';
import { listRuntimeProjections, recordRuntimeArtifactPayload, recordRuntimeProjectionEnvelope, recordRuntimeStageArtifact, recordRuntimeStageCollaborationContract, runtimeScopedId, type RuntimeProjectionEnvelopeWriteResult } from './storage/runtime-store.js';
import type { RegisteredStageArtifact } from './stage-artifacts.js';
import { readMarkdownArtifact, validateStageArtifactFrontmatter } from './stage-artifacts.js';
import type { RegisteredStageCollaborationContract, StageCollaborationContractWorkOrderInput } from './stage-collaboration-contracts.js';
import { readStageCollaborationContract, validateStageCollaborationContractFrontmatter } from './stage-collaboration-contracts.js';
import { inspectVerifyContract } from './verification/verify-contract.js';

export type StageCollaborationIntensity = 'noop' | 'lightweight' | 'team-required' | 'scout-first' | 'blocked';
export type StageCollaborationHealth = 'no-op' | 'needs_clarification' | 'ready_for_plan' | 'ready_for_tasks' | 'ready_for_verifies' | 'ready_for_do' | 'ready_for_test' | 'ready_for_goal_verify' | 'ready_for_ship' | 'ship_ready' | 'rejected' | 'blocked';
export type SpecProposalItemKind = 'advisory_finding' | 'blocking_ambiguity' | 'capability_suggestion' | 'handoff_proposal';
export type SpecStageWorkOrderOutputKind = 'scout_context' | 'spec_review' | 'manager_closure_request';
export type SpecProposalAuthorityAttempt = 'stage_pass' | 'risk_decision' | 'gate_pass' | 'ship_ready' | 'truth_alignment_approved';
export type RuntimeProposalRejectionReason = 'missing_refs' | 'missing_required_review' | 'unsupported_stage' | 'authority_violation' | 'blocked_lifecycle' | 'invalid_proposal';
export type RuntimeNextActionReasonCode = 'authority_violation' | 'graph_illegal' | 'scope_unresolved' | 'ambiguous_target' | 'missing_canonical_artifact' | 'stale_upstream' | 'missing_handoff' | 'missing_required_review' | 'unresolved_conflict' | 'unresolved_ambiguity' | 'insufficient_evidence' | 'manager_rework_required' | 'human_required' | 'stage_ready' | 'handoff_ready' | 'report_only';
export type RuntimeNextActionKind = 'reject_proposal' | 'refresh_upstream_stage' | 'collect_required_review' | 'resolve_ambiguity' | 'request_manager_rework' | 'ask_user_clarification' | 'commit_stage_closure' | 'create_handoff' | 'report_status';
export type RuntimeNextActionScope = 'global' | 'stage' | 'human' | 'runtime';
export type RuntimeNextActionOwner = 'orchestrator' | 'stage-manager' | 'user' | 'runtime';
export type SpecStageManagerId = 'spec-manager';
export type SpecStageAgentId = 'spec-drafter' | 'spec-reviewer' | 'scout';
export type SpecStageCapabilityDomain = 'norm_discovery' | 'uncertainty_resolution' | 'context_curation' | 'solution-design' | 'frontend-engineering' | 'security-engineering' | 'ui-ux-product-design';
export type SpecStageParticipantKind = 'agent' | 'subagent' | 'skill' | 'material-pack';
export type SpecStageCollaborationTopology = 'none' | 'single-agent' | 'team-lite' | 'parallel-research' | 'team-required';

export interface RuntimeNextActionPriority {
  reasonRank: number;
  upstreamDistance: number;
  actionRank: number;
  stableOrder: number;
}

export interface RuntimeNextAction {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  actionId: string;
  stage: SddStage;
  scope: RuntimeScope;
  kind: RuntimeNextActionKind;
  owner: RuntimeNextActionOwner;
  actionScope: RuntimeNextActionScope;
  reasonCode: RuntimeNextActionReasonCode;
  priority: RuntimeNextActionPriority;
  requiredInputs: string[];
  blockedBy: RuntimeRef[];
  createdAt: string;
}

export const SPEC_STAGE_MANAGER = 'spec-manager';
export const SPEC_STAGE_DRAFTER_AGENT = 'spec-drafter';
export const SPEC_STAGE_REVIEW_AGENT = 'spec-reviewer';
export const SPEC_STAGE_SCOUT_AGENT = 'scout';
export const SPEC_STAGE_AGENT_TEAM: SpecStageAgentId[] = [SPEC_STAGE_DRAFTER_AGENT, SPEC_STAGE_REVIEW_AGENT, SPEC_STAGE_SCOUT_AGENT];
export const SPEC_STAGE_REQUIRED_CAPABILITIES: SpecStageCapabilityDomain[] = ['norm_discovery', 'uncertainty_resolution'];
export const SPEC_STAGE_OPTIONAL_CAPABILITIES: SpecStageCapabilityDomain[] = ['context_curation', 'solution-design', 'frontend-engineering', 'security-engineering', 'ui-ux-product-design'];
export const SPEC_STAGE_MATERIAL_PACKS = ['project-norms', 'uncertainty-map', 'baseline-solution-design', 'baseline-frontend-engineering', 'baseline-security-engineering', 'baseline-ui-ux-product-design'] as const;

export const STAGE_COLLABORATION_RUNTIME_PRODUCER_VERSION = 'phase9.1-stage-collaboration-runtime-v1';
export const SPEC_COLLABORATION_ADJUDICATION_PROJECTION_TYPE = 'phase9_1_spec_collaboration_adjudication';

export const PLAN_COLLABORATION_ADJUDICATION_PROJECTION_TYPE = 'phase9_2_plan_collaboration_adjudication';
export const PLAN_STAGE_MANAGER = 'plan-manager';
export const PLAN_STAGE_DRAFTER_AGENT = 'plan-drafter';
export const PLAN_STAGE_REVIEW_AGENT = 'plan-reviewer';
export const TASKS_COLLABORATION_ADJUDICATION_PROJECTION_TYPE = 'phase9_3_tasks_collaboration_adjudication';
export const TASKS_STAGE_MANAGER = 'tasks-manager';
export const TASKS_STAGE_DRAFTER_AGENT = 'tasks-drafter';
export const TASKS_STAGE_REVIEW_AGENT = 'tasks-reviewer';
export const TASKS_STAGE_SLICER_AGENT = 'task-slicer';
export const VERIFIES_COLLABORATION_ADJUDICATION_PROJECTION_TYPE = 'phase9_4_verifies_collaboration_adjudication';
export const VERIFIES_STAGE_MANAGER = 'verifies-manager';
export const VERIFIES_STAGE_DRAFTER_AGENT = 'verifies-drafter';
export const VERIFIES_STAGE_REVIEW_AGENT = 'verifies-reviewer';
export const VERIFIES_STAGE_VERIFICATION_AGENT = 'verification-agent';
export const DO_COLLABORATION_ADJUDICATION_PROJECTION_TYPE = 'phase9_5_do_collaboration_adjudication';
export const DO_STAGE_MANAGER = 'do-manager';
export const DO_STAGE_IMPLEMENTER_AGENT = 'implementer';
export const DO_STAGE_CODE_REVIEW_AGENT = 'code-reviewer';
export const DO_STAGE_DEBUGGER_AGENT = 'debugger';
export const TEST_COLLABORATION_ADJUDICATION_PROJECTION_TYPE = 'phase9_6_test_collaboration_adjudication';
export const TEST_STAGE_MANAGER = 'test-manager';
export const TEST_STAGE_RUNNER_AGENT = 'test-runner';
export const TEST_STAGE_VALIDATOR_AGENT = 'validator';
export const TEST_STAGE_REVIEW_AGENT = 'test-reviewer';
export const GOAL_VERIFY_COLLABORATION_ADJUDICATION_PROJECTION_TYPE = 'phase9_7_goal_verify_collaboration_adjudication';
export const GOAL_VERIFY_STAGE_MANAGER = 'goal-verify-manager';
export const GOAL_VERIFY_STAGE_VALIDATOR_AGENT = 'goal-validator';
export const GOAL_VERIFY_STAGE_REVIEW_AGENT = 'goal-reviewer';
export const TRUTH_ALIGNMENT_PROJECTION_TYPE = 'phase9_12_truth_alignment';
export const TRUTH_ALIGNMENT_CONTRACT = 'sdd-truth-alignment-v1';
export const SHIP_COLLABORATION_ADJUDICATION_PROJECTION_TYPE = 'phase9_9_ship_collaboration_adjudication';
export const SHIP_STAGE_MANAGER = 'ship-manager';
export const SHIP_STAGE_VALIDATOR_AGENT = 'ship-validator';
export const SHIP_STAGE_REVIEW_AGENT = 'release-reviewer';
export interface SpecStageCollaborationParticipant {
  id: string;
  kind: SpecStageParticipantKind;
  role: string;
  required: boolean;
  capabilityDomain?: SpecStageCapabilityDomain;
  parallelGroup: string | null;
}

export interface SpecStageCollaborationPlan {
  topology: SpecStageCollaborationTopology;
  participants: SpecStageCollaborationParticipant[];
  maxParallelism: number;
  fanIn: 'runtime_adjudication';
}

export interface StageCollaborationProfile {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  stage: SddStage;
  scope: RuntimeScope;
  lifecycleProfile: LifecycleRiskDecision['profile'];
  intensity: StageCollaborationIntensity;
  required: boolean;
  requiresStageClosure: boolean;
  allowedProposalKinds: SpecProposalItemKind[];
  stageManager: SpecStageManagerId | null;
  agentTeam: SpecStageAgentId[];
  requiredCapabilities: SpecStageCapabilityDomain[];
  optionalCapabilities: SpecStageCapabilityDomain[];
  materialPackIds: string[];
  collaborationPlan: SpecStageCollaborationPlan;
  inputRefs: RuntimeRef[];
  reasons: string[];
  generatedAt: string;
}

export interface SpecStageWorkOrder {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  workOrderId: string;
  stage: 'spec';
  scope: RuntimeScope;
  profileRef: RuntimeRef;
  authorityCeiling: 'proposal_input';
  requiredOutputKinds: SpecStageWorkOrderOutputKind[];
  forbiddenActions: SpecProposalAuthorityAttempt[];
  inputRefs: RuntimeRef[];
  stageManager: SpecStageManagerId;
  agentTeam: SpecStageAgentId[];
  requiredCapabilities: SpecStageCapabilityDomain[];
  optionalCapabilities: SpecStageCapabilityDomain[];
  materialPackIds: string[];
  collaborationPlan: SpecStageCollaborationPlan;
  generatedAt: string;
}

export interface SpecDocumentCandidate {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  candidateId: string;
  stage: 'spec';
  scope: RuntimeScope;
  producedBy: SpecStageAgentId | 'fixture' | 'host-adapter';
  inputRefs: RuntimeRef[];
  evidenceRefs: RuntimeRef[];
  acceptedItems: Array<{ id: string; kind: SpecProposalItemKind; summary: string; refs: RuntimeRef[] }>;
  generatedAt: string;
}

export interface SpecReviewResult {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  reviewId: string;
  stage: 'spec';
  scope: RuntimeScope;
  reviewer: typeof SPEC_STAGE_REVIEW_AGENT;
  candidateRef: RuntimeRef;
  verdict: 'approved' | 'changes_requested' | 'blocked';
  findings: string[];
  evidenceRefs: RuntimeRef[];
  generatedAt: string;
}

export interface CapabilityFinding {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  findingId: string;
  stage: 'spec';
  scope: RuntimeScope;
  capabilityDomain: SpecStageCapabilityDomain;
  summary: string;
  refs: RuntimeRef[];
  generatedAt: string;
}

export interface SpecManagerCoordinationRecord {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  coordinationId: string;
  stage: 'spec';
  scope: RuntimeScope;
  stageManager: typeof SPEC_STAGE_MANAGER;
  workOrderRef: RuntimeRef;
  agentTeamRefs: RuntimeRef[];
  recommendation: 'close_stage' | 'request_clarification' | 'reject' | 'blocked';
  generatedAt: string;
}

export interface StageClosureRequest {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  closureRequestId: string;
  stage: 'spec';
  scope: RuntimeScope;
  submittedBy: typeof SPEC_STAGE_MANAGER | 'fixture' | 'host-adapter';
  workOrderRef: RuntimeRef;
  coordinationRef: RuntimeRef | null;
  candidateRef: RuntimeRef | null;
  reviewRefs: RuntimeRef[];
  capabilityFindingRefs: RuntimeRef[];
  evidenceRefs: RuntimeRef[];
  candidate: SpecDocumentCandidate | null;
  reviewResults: SpecReviewResult[];
  capabilityFindings: CapabilityFinding[];
  unresolvedAmbiguityIds: string[];
  authorityAttempts: SpecProposalAuthorityAttempt[];
  managerRecommendation: 'close_stage' | 'request_clarification' | 'reject' | 'blocked';
  generatedAt: string;
}

export interface ClarificationGate {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  gateId: string;
  stage: 'spec';
  scope: RuntimeScope;
  status: 'needs_clarification' | 'answered';
  questions: string[];
  blockingItemIds: string[];
  requiredResponder: 'user' | 'project-owner';
  createdAt: string;
  answeredAt?: string;
  answerRefs: RuntimeRef[];
}

export interface SpecDecisionRecord {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  decisionId: string;
  stage: 'spec';
  scope: RuntimeScope;
  source: 'stage-closure-request' | 'clarification-answer' | 'runtime-noop';
  acceptedItemIds: string[];
  answerRefs: RuntimeRef[];
  decisionRefs: RuntimeRef[];
  mustNotAssume: string[];
  createdAt: string;
}

export interface RuntimeProposalRejection {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  rejectionId: string;
  stage: SddStage;
  scope: RuntimeScope;
  closureRequestId: string | null;
  reasonCode: RuntimeProposalRejectionReason;
  explanation: string;
  requiredNextAction: string;
  retryAllowed: boolean;
  retryBudgetRemaining: number;
  fallbackRoute: 'ask-user' | 'revise-proposal' | 'runtime-blocked' | 'skip-spec';
  createdAt: string;
}

export interface StageRuntimeDecision {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  decisionId: string;
  stage: SddStage;
  scope: RuntimeScope;
  status: 'skipped' | 'completed' | 'blocked' | 'rejected';
  health: StageCollaborationHealth;
  acceptedDecisionRefs: RuntimeRef[];
  advisoryRefs: RuntimeRef[];
  capabilityRefs: RuntimeRef[];
  blockingReasons: string[];
  createdAt: string;
}

export interface StageHandoffPacket {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  handoffId: string;
  scope: RuntimeScope;
  fromStage: SddStage;
  toStage: SddStage;
  status: 'proposed' | 'blocked';
  acceptedSpecDecisionRefs: RuntimeRef[];
  advisoryRefs: RuntimeRef[];
  capabilityRefs: RuntimeRef[];
  unresolvedRisks: string[];
  mustNotAssume: string[];
  recommendedNextStageRoles: string[];
  createdAt: string;
}

export interface RuntimeAdjudicationResult {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  adjudicationId: string;
  stage: 'spec';
  scope: RuntimeScope;
  health: StageCollaborationHealth;
  acceptedItemIds: string[];
  clarificationGate: ClarificationGate | null;
  specDecisionRecord: SpecDecisionRecord | null;
  stageDecision: StageRuntimeDecision | null;
  handoffPacket: StageHandoffPacket | null;
  rejection: RuntimeProposalRejection | null;
  nextActions: RuntimeNextAction[];
  closureRefs?: SpecCollaborationClosureRefs;
  createdAt: string;
}

export type SpecArtifactAcceptanceStatus =
  | 'accepted'
  | 'not_required_noop'
  | 'not_accepted_needs_clarification'
  | 'not_accepted_rejected'
  | 'not_accepted_blocked'
  | 'not_accepted_missing_spec'
  | 'not_accepted_starter_spec'
  | 'not_accepted_hash_mismatch'
  | 'not_accepted_wrong_ref';

export interface SpecCollaborationClosureRefs {
  runRef: RuntimeRef;
  acceptedSpecRef: RuntimeRef | null;
  specAcceptanceStatus: SpecArtifactAcceptanceStatus;
  specHash: string | null;
  specContractHash: string | null;
  artifactRefs: RuntimeRef[];
  collaborationContractRef: RuntimeRef | null;
  lifecycleRiskProjectionRef: RuntimeRef;
  adjudicationProjectionRef: RuntimeRef;
  stageRunProjectionRef?: RuntimeRef;
  workflowHandoffProjectionRef?: RuntimeRef;
  reasons: string[];
}

export interface SpecCollaborationClosureInput {
  decision: LifecycleRiskDecision;
  coordination?: SpecManagerCoordinationRecord | null;
  closureRequest?: StageClosureRequest | null;
  answerRefs?: RuntimeRef[];
  artifactRefs?: string[];
  collaborationContractRefs?: string[];
  generatedAt?: string;
  runId?: string;
}

export interface SpecCollaborationClosureResult {
  runId: string;
  branch: string;
  profile: StageCollaborationProfile;
  workOrder: SpecStageWorkOrder | null;
  coordination: SpecManagerCoordinationRecord | null;
  candidate: SpecDocumentCandidate | null;
  reviews: SpecReviewResult[];
  capabilityFindings: CapabilityFinding[];
  closureRequest: StageClosureRequest | null;
  adjudication: RuntimeAdjudicationResult;
  projectionRef: RuntimeRef;
  artifactRefs: RuntimeRef[];
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedSpecRef: RuntimeRef | null;
}

export type PlanArtifactAcceptanceStatus =
  | 'accepted'
  | 'not_required_noop'
  | 'not_accepted_rejected'
  | 'not_accepted_blocked'
  | 'not_accepted_missing_plan'
  | 'not_accepted_starter_plan'
  | 'not_accepted_hash_mismatch'
  | 'not_accepted_wrong_ref'
  | 'not_accepted_missing_review'
  | 'not_accepted_missing_upstream';

export interface PlanStageWorkOrder {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  workOrderId: string;
  stage: 'plan';
  scope: RuntimeScope;
  profileRef: RuntimeRef;
  authorityCeiling: 'proposal_input';
  requiredOutputKinds: Array<'plan_context' | 'plan_review' | 'manager_closure_request'>;
  forbiddenActions: SpecProposalAuthorityAttempt[];
  inputRefs: RuntimeRef[];
  stageManager: typeof PLAN_STAGE_MANAGER;
  agentTeam: Array<typeof PLAN_STAGE_DRAFTER_AGENT | typeof PLAN_STAGE_REVIEW_AGENT | 'plan-scout'>;
  requiredCapabilities: string[];
  optionalCapabilities: string[];
  materialPackIds: string[];
  generatedAt: string;
}

export interface PlanCollaborationClosureRefs {
  runRef: RuntimeRef;
  acceptedPlanRef: RuntimeRef | null;
  planAcceptanceStatus: PlanArtifactAcceptanceStatus;
  planHash: string | null;
  planContractHash: string | null;
  acceptedSpecHandoffRef: RuntimeRef | null;
  artifactRefs: RuntimeRef[];
  collaborationContractRef: RuntimeRef | null;
  lifecycleRiskProjectionRef: RuntimeRef;
  adjudicationProjectionRef: RuntimeRef;
  stageRunProjectionRef: RuntimeRef;
  workflowHandoffProjectionRef?: RuntimeRef;
  reasons: string[];
}

export interface PlanCollaborationAdjudicationResult {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  adjudicationId: string;
  stage: 'plan';
  scope: RuntimeScope;
  health: StageCollaborationHealth;
  stageDecision: StageRuntimeDecision;
  handoffPacket: WorkflowHandoff | null;
  rejection: RuntimeProposalRejection | null;
  nextActions: RuntimeNextAction[];
  closureRefs: PlanCollaborationClosureRefs;
  createdAt: string;
}

export interface PlanCollaborationClosureInput {
  decision: LifecycleRiskDecision;
  artifactRefs?: string[];
  collaborationContractRefs?: string[];
  generatedAt?: string;
  runId?: string;
}

export interface PlanCollaborationClosureResult {
  runId: string;
  branch: string;
  workOrder: PlanStageWorkOrder | null;
  adjudication: PlanCollaborationAdjudicationResult;
  projectionRef: RuntimeRef;
  artifactRefs: RuntimeRef[];
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedPlanRef: RuntimeRef | null;
}

export type TasksArtifactAcceptanceStatus =
  | 'accepted'
  | 'not_required_noop'
  | 'not_accepted_rejected'
  | 'not_accepted_blocked'
  | 'not_accepted_missing_tasks'
  | 'not_accepted_starter_tasks'
  | 'not_accepted_hash_mismatch'
  | 'not_accepted_wrong_ref'
  | 'not_accepted_missing_review'
  | 'not_accepted_invalid_task_ids'
  | 'not_accepted_duplicate_task_ids'
  | 'not_accepted_missing_upstream';

export interface TasksStageWorkOrder {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  workOrderId: string;
  stage: 'tasks';
  scope: RuntimeScope;
  profileRef: RuntimeRef;
  authorityCeiling: 'proposal_input';
  requiredOutputKinds: Array<'tasks_context' | 'tasks_review' | 'manager_closure_request'>;
  forbiddenActions: SpecProposalAuthorityAttempt[];
  inputRefs: RuntimeRef[];
  stageManager: typeof TASKS_STAGE_MANAGER;
  agentTeam: Array<typeof TASKS_STAGE_DRAFTER_AGENT | typeof TASKS_STAGE_REVIEW_AGENT | typeof TASKS_STAGE_SLICER_AGENT | 'tasks-capability'>;
  requiredCapabilities: string[];
  optionalCapabilities: string[];
  materialPackIds: string[];
  generatedAt: string;
}

export interface TasksCollaborationClosureRefs {
  runRef: RuntimeRef;
  acceptedTasksRef: RuntimeRef | null;
  tasksAcceptanceStatus: TasksArtifactAcceptanceStatus;
  tasksHash: string | null;
  tasksContractHash: string | null;
  acceptedPlanHandoffRef: RuntimeRef | null;
  artifactRefs: RuntimeRef[];
  collaborationContractRef: RuntimeRef | null;
  lifecycleRiskProjectionRef: RuntimeRef;
  adjudicationProjectionRef: RuntimeRef;
  stageRunProjectionRef: RuntimeRef;
  workflowHandoffProjectionRef?: RuntimeRef;
  reasons: string[];
}

export interface TasksCollaborationAdjudicationResult {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  adjudicationId: string;
  stage: 'tasks';
  scope: RuntimeScope;
  health: StageCollaborationHealth;
  stageDecision: StageRuntimeDecision;
  handoffPacket: WorkflowHandoff | null;
  rejection: RuntimeProposalRejection | null;
  nextActions: RuntimeNextAction[];
  closureRefs: TasksCollaborationClosureRefs;
  createdAt: string;
}

export interface TasksCollaborationClosureInput {
  decision: LifecycleRiskDecision;
  artifactRefs?: string[];
  collaborationContractRefs?: string[];
  generatedAt?: string;
  runId?: string;
}

export interface TasksCollaborationClosureResult {
  runId: string;
  branch: string;
  workOrder: TasksStageWorkOrder | null;
  adjudication: TasksCollaborationAdjudicationResult;
  projectionRef: RuntimeRef;
  artifactRefs: RuntimeRef[];
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedTasksRef: RuntimeRef | null;
}

export type VerifiesArtifactAcceptanceStatus =
  | 'accepted'
  | 'not_required_noop'
  | 'not_accepted_rejected'
  | 'not_accepted_blocked'
  | 'not_accepted_missing_verify'
  | 'not_accepted_starter_verify'
  | 'not_accepted_hash_mismatch'
  | 'not_accepted_wrong_ref'
  | 'not_accepted_missing_review'
  | 'not_accepted_incomplete_coverage'
  | 'not_accepted_missing_upstream';

export interface VerifiesStageWorkOrder {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  workOrderId: string;
  stage: 'verifies';
  scope: RuntimeScope;
  profileRef: RuntimeRef;
  authorityCeiling: 'proposal_input';
  requiredOutputKinds: Array<'verifies_context' | 'verifies_review' | 'manager_closure_request'>;
  forbiddenActions: SpecProposalAuthorityAttempt[];
  inputRefs: RuntimeRef[];
  stageManager: typeof VERIFIES_STAGE_MANAGER;
  agentTeam: Array<typeof VERIFIES_STAGE_DRAFTER_AGENT | typeof VERIFIES_STAGE_REVIEW_AGENT | typeof VERIFIES_STAGE_VERIFICATION_AGENT | 'verifies-capability'>;
  requiredCapabilities: string[];
  optionalCapabilities: string[];
  materialPackIds: string[];
  generatedAt: string;
}

export interface VerifiesCollaborationClosureRefs {
  runRef: RuntimeRef;
  acceptedVerifyRef: RuntimeRef | null;
  verifyAcceptanceStatus: VerifiesArtifactAcceptanceStatus;
  verifyHash: string | null;
  verifyContractHash: string | null;
  acceptedTasksHandoffRef: RuntimeRef | null;
  artifactRefs: RuntimeRef[];
  collaborationContractRef: RuntimeRef | null;
  lifecycleRiskProjectionRef: RuntimeRef;
  adjudicationProjectionRef: RuntimeRef;
  stageRunProjectionRef: RuntimeRef;
  workflowHandoffProjectionRef?: RuntimeRef;
  reasons: string[];
}

export interface VerifiesCollaborationAdjudicationResult {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  adjudicationId: string;
  stage: 'verifies';
  scope: RuntimeScope;
  health: StageCollaborationHealth;
  stageDecision: StageRuntimeDecision;
  handoffPacket: WorkflowHandoff | null;
  rejection: RuntimeProposalRejection | null;
  nextActions: RuntimeNextAction[];
  closureRefs: VerifiesCollaborationClosureRefs;
  createdAt: string;
}

export interface VerifiesCollaborationClosureInput {
  decision: LifecycleRiskDecision;
  artifactRefs?: string[];
  collaborationContractRefs?: string[];
  generatedAt?: string;
  runId?: string;
}

export interface VerifiesCollaborationClosureResult {
  runId: string;
  branch: string;
  workOrder: VerifiesStageWorkOrder | null;
  adjudication: VerifiesCollaborationAdjudicationResult;
  projectionRef: RuntimeRef;
  artifactRefs: RuntimeRef[];
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedVerifyRef: RuntimeRef | null;
}

export type DoArtifactAcceptanceStatus =
  | 'accepted'
  | 'not_required_noop'
  | 'not_accepted_rejected'
  | 'not_accepted_blocked'
  | 'not_accepted_missing_implementation'
  | 'not_accepted_hash_mismatch'
  | 'not_accepted_wrong_ref'
  | 'not_accepted_missing_review'
  | 'not_accepted_boundary_violation'
  | 'not_accepted_missing_upstream';

export interface DoStageWorkOrder {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  workOrderId: string;
  stage: 'do';
  scope: RuntimeScope;
  profileRef: RuntimeRef;
  authorityCeiling: 'proposal_input';
  requiredOutputKinds: Array<'implementation_evidence' | 'code_review' | 'manager_closure_request'>;
  forbiddenActions: SpecProposalAuthorityAttempt[];
  inputRefs: RuntimeRef[];
  stageManager: typeof DO_STAGE_MANAGER;
  agentTeam: Array<typeof DO_STAGE_IMPLEMENTER_AGENT | typeof DO_STAGE_CODE_REVIEW_AGENT | typeof DO_STAGE_DEBUGGER_AGENT>;
  requiredCapabilities: string[];
  optionalCapabilities: string[];
  materialPackIds: string[];
  generatedAt: string;
}

export interface DoCollaborationClosureRefs {
  runRef: RuntimeRef;
  acceptedImplementationRef: RuntimeRef | null;
  implementationAcceptanceStatus: DoArtifactAcceptanceStatus;
  implementationHash: string | null;
  changedFileRefs: RuntimeRef[];
  acceptedVerifyHandoffRef: RuntimeRef | null;
  artifactRefs: RuntimeRef[];
  collaborationContractRef: RuntimeRef | null;
  lifecycleRiskProjectionRef: RuntimeRef;
  adjudicationProjectionRef: RuntimeRef;
  stageRunProjectionRef: RuntimeRef;
  workflowHandoffProjectionRef?: RuntimeRef;
  reasons: string[];
}

export interface DoCollaborationAdjudicationResult {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  adjudicationId: string;
  stage: 'do';
  scope: RuntimeScope;
  health: StageCollaborationHealth;
  stageDecision: StageRuntimeDecision;
  handoffPacket: WorkflowHandoff | null;
  rejection: RuntimeProposalRejection | null;
  nextActions: RuntimeNextAction[];
  closureRefs: DoCollaborationClosureRefs;
  createdAt: string;
}

export interface DoCollaborationClosureInput {
  decision: LifecycleRiskDecision;
  artifactRefs?: string[];
  collaborationContractRefs?: string[];
  allowedChangedFileRefs?: string[];
  generatedAt?: string;
  runId?: string;
}

export interface DoCollaborationClosureResult {
  runId: string;
  branch: string;
  workOrder: DoStageWorkOrder | null;
  adjudication: DoCollaborationAdjudicationResult;
  projectionRef: RuntimeRef;
  artifactRefs: RuntimeRef[];
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedImplementationRef: RuntimeRef | null;
  changedFileRefs: RuntimeRef[];
}

export type TestArtifactAcceptanceStatus =
  | 'accepted'
  | 'not_required_noop'
  | 'not_accepted_rejected'
  | 'not_accepted_blocked'
  | 'not_accepted_missing_execution'
  | 'not_accepted_missing_validation'
  | 'not_accepted_hash_mismatch'
  | 'not_accepted_wrong_ref'
  | 'not_accepted_missing_review'
  | 'not_accepted_failed_tests'
  | 'not_accepted_unmapped_acceptance'
  | 'not_accepted_missing_upstream';

export interface TestStageWorkOrder {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  workOrderId: string;
  stage: 'test';
  scope: RuntimeScope;
  profileRef: RuntimeRef;
  authorityCeiling: 'proposal_input';
  requiredOutputKinds: Array<'test_execution' | 'validation_evidence' | 'test_review' | 'manager_closure_request'>;
  forbiddenActions: SpecProposalAuthorityAttempt[];
  inputRefs: RuntimeRef[];
  stageManager: typeof TEST_STAGE_MANAGER;
  agentTeam: Array<typeof TEST_STAGE_RUNNER_AGENT | typeof TEST_STAGE_VALIDATOR_AGENT | typeof TEST_STAGE_REVIEW_AGENT>;
  requiredCapabilities: string[];
  optionalCapabilities: string[];
  materialPackIds: string[];
  generatedAt: string;
}

export interface TestCollaborationClosureRefs {
  runRef: RuntimeRef;
  acceptedTestEvidenceRef: RuntimeRef | null;
  testAcceptanceStatus: TestArtifactAcceptanceStatus;
  testEvidenceHash: string | null;
  acceptedDoHandoffRef: RuntimeRef | null;
  artifactRefs: RuntimeRef[];
  collaborationContractRef: RuntimeRef | null;
  lifecycleRiskProjectionRef: RuntimeRef;
  adjudicationProjectionRef: RuntimeRef;
  stageRunProjectionRef: RuntimeRef;
  workflowHandoffProjectionRef?: RuntimeRef;
  reasons: string[];
}

export interface TestCollaborationAdjudicationResult {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  adjudicationId: string;
  stage: 'test';
  scope: RuntimeScope;
  health: StageCollaborationHealth;
  stageDecision: StageRuntimeDecision;
  handoffPacket: WorkflowHandoff | null;
  rejection: RuntimeProposalRejection | null;
  nextActions: RuntimeNextAction[];
  closureRefs: TestCollaborationClosureRefs;
  createdAt: string;
}

export interface TestCollaborationClosureInput {
  decision: LifecycleRiskDecision;
  artifactRefs?: string[];
  collaborationContractRefs?: string[];
  generatedAt?: string;
  runId?: string;
}

export interface TestCollaborationClosureResult {
  runId: string;
  branch: string;
  workOrder: TestStageWorkOrder | null;
  adjudication: TestCollaborationAdjudicationResult;
  projectionRef: RuntimeRef;
  artifactRefs: RuntimeRef[];
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedTestEvidenceRef: RuntimeRef | null;
}

export type GoalVerifyArtifactAcceptanceStatus =
  | 'accepted'
  | 'not_required_noop'
  | 'not_accepted_rejected'
  | 'not_accepted_blocked'
  | 'not_accepted_missing_verification'
  | 'not_accepted_hash_mismatch'
  | 'not_accepted_wrong_ref'
  | 'not_accepted_missing_review'
  | 'not_accepted_failed_verification'
  | 'not_accepted_incomplete_coverage'
  | 'not_accepted_open_gap'
  | 'not_accepted_missing_upstream';

export interface GoalVerifyStageWorkOrder {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  workOrderId: string;
  stage: 'goal-verify';
  scope: RuntimeScope;
  profileRef: RuntimeRef;
  authorityCeiling: 'proposal_input';
  requiredOutputKinds: Array<'goal_verification' | 'goal_review' | 'manager_closure_request'>;
  forbiddenActions: SpecProposalAuthorityAttempt[];
  inputRefs: RuntimeRef[];
  stageManager: typeof GOAL_VERIFY_STAGE_MANAGER;
  agentTeam: Array<typeof GOAL_VERIFY_STAGE_VALIDATOR_AGENT | typeof GOAL_VERIFY_STAGE_REVIEW_AGENT>;
  requiredCapabilities: string[];
  optionalCapabilities: string[];
  materialPackIds: string[];
  generatedAt: string;
}

export type TruthAlignmentStatus = 'aligned' | 'drift_detected' | 'update_required' | 'blocked';
export type TruthAlignmentSemanticImpact = 'none' | 'bounded' | 'material';
export type TruthAlignmentOwnerStage = SddStage;

const TRUTH_ALIGNMENT_STATUSES: readonly TruthAlignmentStatus[] = ['aligned', 'drift_detected', 'update_required', 'blocked'];
const TRUTH_ALIGNMENT_SEMANTIC_IMPACTS: readonly TruthAlignmentSemanticImpact[] = ['none', 'bounded', 'material'];
const TRUTH_ALIGNMENT_OWNER_STAGES: readonly TruthAlignmentOwnerStage[] = ['spec', 'plan', 'tasks', 'verifies', 'do', 'test', 'goal-verify', 'ship'];

export interface TruthAlignmentProjection {
  contract: typeof TRUTH_ALIGNMENT_CONTRACT;
  branch: string;
  sourceStage: 'goal-verify';
  declaredTruthRefs: RuntimeRef[];
  acceptedRealityRefs: RuntimeRef[];
  status: TruthAlignmentStatus;
  ownerStage: TruthAlignmentOwnerStage | null;
  semanticImpact: TruthAlignmentSemanticImpact;
  staleRefs: RuntimeRef[];
  invalidatesStages: SddStage[];
  reasons: string[];
  createdAt: string;
}

export interface GoalVerifyCollaborationClosureRefs {
  runRef: RuntimeRef;
  acceptedGoalVerificationRef: RuntimeRef | null;
  goalVerifyAcceptanceStatus: GoalVerifyArtifactAcceptanceStatus;
  goalVerificationHash: string | null;
  acceptedTestHandoffRef: RuntimeRef | null;
  artifactRefs: RuntimeRef[];
  collaborationContractRef: RuntimeRef | null;
  lifecycleRiskProjectionRef: RuntimeRef;
  adjudicationProjectionRef: RuntimeRef;
  stageRunProjectionRef: RuntimeRef;
  workflowHandoffProjectionRef?: RuntimeRef;
  truthAlignmentProjectionRef?: RuntimeRef;
  reasons: string[];
}

export interface GoalVerifyCollaborationAdjudicationResult {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  adjudicationId: string;
  stage: 'goal-verify';
  scope: RuntimeScope;
  health: StageCollaborationHealth;
  stageDecision: StageRuntimeDecision;
  handoffPacket: WorkflowHandoff | null;
  rejection: RuntimeProposalRejection | null;
  nextActions: RuntimeNextAction[];
  closureRefs: GoalVerifyCollaborationClosureRefs;
  createdAt: string;
}

export interface GoalVerifyCollaborationClosureInput {
  decision: LifecycleRiskDecision;
  artifactRefs?: string[];
  collaborationContractRefs?: string[];
  generatedAt?: string;
  runId?: string;
}

export interface GoalVerifyCollaborationClosureResult {
  runId: string;
  branch: string;
  workOrder: GoalVerifyStageWorkOrder | null;
  adjudication: GoalVerifyCollaborationAdjudicationResult;
  projectionRef: RuntimeRef;
  artifactRefs: RuntimeRef[];
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedGoalVerificationRef: RuntimeRef | null;
}


export type ShipReadinessAcceptanceStatus =
  | 'accepted'
  | 'not_required_noop'
  | 'not_accepted_rejected'
  | 'not_accepted_blocked'
  | 'not_accepted_missing_readiness'
  | 'not_accepted_hash_mismatch'
  | 'not_accepted_wrong_ref'
  | 'not_accepted_missing_review'
  | 'not_accepted_open_blocker'
  | 'not_accepted_release_drift'
  | 'not_accepted_missing_upstream'
  | 'not_accepted_authority_violation';

export interface ShipStageWorkOrder {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  workOrderId: string;
  stage: 'ship';
  scope: RuntimeScope;
  profileRef: RuntimeRef;
  authorityCeiling: 'proposal_input';
  requiredOutputKinds: Array<'ship_readiness' | 'release_review' | 'manager_closure_request'>;
  forbiddenActions: SpecProposalAuthorityAttempt[];
  inputRefs: RuntimeRef[];
  stageManager: typeof SHIP_STAGE_MANAGER;
  agentTeam: Array<typeof SHIP_STAGE_VALIDATOR_AGENT | typeof SHIP_STAGE_REVIEW_AGENT>;
  requiredCapabilities: string[];
  optionalCapabilities: string[];
  materialPackIds: string[];
  generatedAt: string;
}

export interface ShipCollaborationClosureRefs {
  runRef: RuntimeRef;
  acceptedShipReadinessRef: RuntimeRef | null;
  shipReadinessStatus: ShipReadinessAcceptanceStatus;
  shipReadinessHash: string | null;
  releaseDocumentRef: RuntimeRef | null;
  truthAlignmentProjectionRef: RuntimeRef | null;
  artifactRefs: RuntimeRef[];
  collaborationContractRef: RuntimeRef | null;
  lifecycleRiskProjectionRef: RuntimeRef;
  adjudicationProjectionRef: RuntimeRef;
  stageRunProjectionRef: RuntimeRef;
  reasons: string[];
}

export interface ShipCollaborationAdjudicationResult {
  contract: typeof STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION;
  adjudicationId: string;
  stage: 'ship';
  scope: RuntimeScope;
  health: StageCollaborationHealth;
  stageDecision: StageRuntimeDecision;
  handoffPacket: WorkflowHandoff | null;
  rejection: RuntimeProposalRejection | null;
  nextActions: RuntimeNextAction[];
  closureRefs: ShipCollaborationClosureRefs;
  createdAt: string;
}

export interface ShipCollaborationClosureInput {
  decision: LifecycleRiskDecision;
  artifactRefs?: string[];
  collaborationContractRefs?: string[];
  generatedAt?: string;
  runId?: string;
}

export interface ShipCollaborationClosureResult {
  runId: string;
  branch: string;
  workOrder: ShipStageWorkOrder | null;
  adjudication: ShipCollaborationAdjudicationResult;
  projectionRef: RuntimeRef;
  artifactRefs: RuntimeRef[];
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedShipReadinessRef: RuntimeRef | null;
  releaseDocumentRef: RuntimeRef | null;
}

export interface StageClosureAdjudicationInput {
  profile: StageCollaborationProfile;
  closureRequest?: StageClosureRequest | null;
  answerRefs?: RuntimeRef[];
  generatedAt?: string;
  retryBudgetRemaining?: number;
}

export type SpecCollaborationDiagnosticStatus = 'missing' | 'incompatible' | StageCollaborationHealth;

export interface SpecCollaborationHealthDiagnostic {
  status: SpecCollaborationDiagnosticStatus;
  branch: string;
  latest: RuntimeAdjudicationResult | null;
  projectionCount: number;
  latestClarificationGateId: string | null;
  latestHandoffId: string | null;
  latestRejectionReason: RuntimeProposalRejectionReason | null;
  reasons: string[];
}

export type FullStageChainDiagnosticStatus = 'missing' | 'partial' | 'ready' | 'blocked' | 'rejected';

export interface FullStageChainStageDiagnostic {
  stage: SddStage;
  expectedHealth: StageCollaborationHealth;
  projectionType: string;
  projectionRef: RuntimeRef | null;
  health: StageCollaborationHealth | null;
  status: StageRuntimeDecision['status'] | null;
  acceptedRef: RuntimeRef | null;
  acceptedHash: string | null;
  collaborationContractRef: RuntimeRef | null;
  collaborationContractStatus: 'validated' | 'missing';
  handoff: { fromStage: SddStage; toStage: SddStage; status: string } | null;
  handoffProjectionRef: RuntimeRef | null;
  reasons: string[];
}

export interface FullStageChainDiagnostic {
  contract: 'sdd-full-stage-chain-diagnostic-v1';
  branch: string;
  status: FullStageChainDiagnosticStatus;
  stages: FullStageChainStageDiagnostic[];
  projectionCounts: {
    adjudications: number;
    completedStages: number;
    validatedCollaborationContracts: number;
    handoffs: number;
  };
  finalHealth: StageCollaborationHealth | null;
  reasons: string[];
}

export function deriveSpecCollaborationProfile(decision: LifecycleRiskDecision, generatedAt = new Date().toISOString()): StageCollaborationProfile {
  const required = decision.requiredStages.includes('spec');
  const intensity = specIntensity(decision, required);
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    stage: 'spec',
    scope: decision.scope,
    lifecycleProfile: decision.profile,
    intensity,
    required,
    requiresStageClosure: intensity !== 'noop' && intensity !== 'blocked',
    allowedProposalKinds: intensity === 'noop' ? [] : ['advisory_finding', 'blocking_ambiguity', 'capability_suggestion', 'handoff_proposal'],
    stageManager: intensity === 'noop' || intensity === 'blocked' ? null : SPEC_STAGE_MANAGER,
    agentTeam: specMemberAgents(intensity),
    requiredCapabilities: specRequiredCapabilities(intensity),
    optionalCapabilities: specOptionalCapabilities(intensity),
    materialPackIds: specMaterialPackIds(intensity),
    collaborationPlan: specCollaborationPlan(intensity),
    inputRefs: decision.inputRefs,
    reasons: specProfileReasons(decision, required, intensity),
    generatedAt
  };
}

export function buildSpecStageWorkOrder(profile: StageCollaborationProfile, profileRef: RuntimeRef, generatedAt = new Date().toISOString()): SpecStageWorkOrder {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    workOrderId: stableId('spec-work-order', profile.scope),
    stage: 'spec',
    scope: profile.scope,
    profileRef,
    authorityCeiling: 'proposal_input',
    requiredOutputKinds: profile.agentTeam.includes(SPEC_STAGE_SCOUT_AGENT)
      ? ['scout_context', 'spec_review', 'manager_closure_request']
      : ['spec_review', 'manager_closure_request'],
    forbiddenActions: ['stage_pass', 'risk_decision', 'gate_pass', 'ship_ready', 'truth_alignment_approved'],
    stageManager: SPEC_STAGE_MANAGER,
    agentTeam: profile.agentTeam,
    requiredCapabilities: profile.requiredCapabilities,
    optionalCapabilities: profile.optionalCapabilities,
    materialPackIds: profile.materialPackIds,
    collaborationPlan: profile.collaborationPlan,
    inputRefs: profile.inputRefs,
    generatedAt
  };
}

export function planCollaborationScopeKey(scope: RuntimeScope): string {
  return [scope.branch, scope.taskId ?? 'all', scope.runId ?? 'none', scope.changeRef ?? 'none', 'plan'].join(':');
}

export function buildPlanStageWorkOrder(scope: RuntimeScope, profileRef: RuntimeRef, inputRefs: RuntimeRef[], generatedAt = new Date().toISOString()): PlanStageWorkOrder {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    workOrderId: stableId('plan-work-order', scope),
    stage: 'plan',
    scope,
    profileRef,
    authorityCeiling: 'proposal_input',
    requiredOutputKinds: ['plan_context', 'plan_review', 'manager_closure_request'],
    forbiddenActions: ['stage_pass', 'risk_decision', 'gate_pass', 'ship_ready', 'truth_alignment_approved'],
    inputRefs,
    stageManager: PLAN_STAGE_MANAGER,
    agentTeam: ['plan-scout', PLAN_STAGE_DRAFTER_AGENT, PLAN_STAGE_REVIEW_AGENT],
    requiredCapabilities: ['solution-design', 'verification-design'],
    optionalCapabilities: ['performance-planning', 'security-engineering', 'frontend-engineering'],
    materialPackIds: ['project-norms', 'baseline-solution-design', 'baseline-verification-design'],
    generatedAt
  };
}

export function tasksCollaborationScopeKey(scope: RuntimeScope): string {
  return [scope.branch, scope.taskId ?? 'all', scope.runId ?? 'none', scope.changeRef ?? 'none', 'tasks'].join(':');
}

export function buildTasksStageWorkOrder(scope: RuntimeScope, profileRef: RuntimeRef, inputRefs: RuntimeRef[], generatedAt = new Date().toISOString()): TasksStageWorkOrder {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    workOrderId: stableId('tasks-work-order', scope),
    stage: 'tasks',
    scope,
    profileRef,
    authorityCeiling: 'proposal_input',
    requiredOutputKinds: ['tasks_context', 'tasks_review', 'manager_closure_request'],
    forbiddenActions: ['stage_pass', 'risk_decision', 'gate_pass', 'ship_ready', 'truth_alignment_approved'],
    inputRefs,
    stageManager: TASKS_STAGE_MANAGER,
    agentTeam: [TASKS_STAGE_SLICER_AGENT, TASKS_STAGE_DRAFTER_AGENT, TASKS_STAGE_REVIEW_AGENT],
    requiredCapabilities: ['task-decomposition', 'acceptance-mapping'],
    optionalCapabilities: ['dependency-analysis', 'parallelization-planning'],
    materialPackIds: ['project-norms', 'baseline-task-slicing', 'baseline-acceptance-mapping'],
    generatedAt
  };
}

export function verifiesCollaborationScopeKey(scope: RuntimeScope): string {
  return [scope.branch, scope.taskId ?? 'all', scope.runId ?? 'none', scope.changeRef ?? 'none', 'verifies'].join(':');
}

export function buildVerifiesStageWorkOrder(scope: RuntimeScope, profileRef: RuntimeRef, inputRefs: RuntimeRef[], generatedAt = new Date().toISOString()): VerifiesStageWorkOrder {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    workOrderId: stableId('verifies-work-order', scope),
    stage: 'verifies',
    scope,
    profileRef,
    authorityCeiling: 'proposal_input',
    requiredOutputKinds: ['verifies_context', 'verifies_review', 'manager_closure_request'],
    forbiddenActions: ['stage_pass', 'risk_decision', 'gate_pass', 'ship_ready', 'truth_alignment_approved'],
    inputRefs,
    stageManager: VERIFIES_STAGE_MANAGER,
    agentTeam: [VERIFIES_STAGE_VERIFICATION_AGENT, VERIFIES_STAGE_DRAFTER_AGENT, VERIFIES_STAGE_REVIEW_AGENT],
    requiredCapabilities: ['verification-design', 'acceptance-coverage'],
    optionalCapabilities: ['security-testing', 'performance-testing', 'frontend-validation'],
    materialPackIds: ['project-norms', 'baseline-verification-design', 'baseline-acceptance-coverage'],
    generatedAt
  };
}

export function doCollaborationScopeKey(scope: RuntimeScope): string {
  return [scope.branch, scope.taskId ?? 'all', scope.runId ?? 'none', scope.changeRef ?? 'none', 'do'].join(':');
}

export function buildDoStageWorkOrder(scope: RuntimeScope, profileRef: RuntimeRef, inputRefs: RuntimeRef[], generatedAt = new Date().toISOString()): DoStageWorkOrder {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    workOrderId: stableId('do-work-order', scope),
    stage: 'do',
    scope,
    profileRef,
    authorityCeiling: 'proposal_input',
    requiredOutputKinds: ['implementation_evidence', 'code_review', 'manager_closure_request'],
    forbiddenActions: ['stage_pass', 'risk_decision', 'gate_pass', 'ship_ready', 'truth_alignment_approved'],
    inputRefs,
    stageManager: DO_STAGE_MANAGER,
    agentTeam: [DO_STAGE_IMPLEMENTER_AGENT, DO_STAGE_CODE_REVIEW_AGENT, DO_STAGE_DEBUGGER_AGENT],
    requiredCapabilities: ['implementation', 'code-review'],
    optionalCapabilities: ['debugging', 'security-engineering', 'frontend-engineering'],
    materialPackIds: ['project-norms', 'baseline-implementation', 'baseline-code-review'],
    generatedAt
  };
}

export function testCollaborationScopeKey(scope: RuntimeScope): string {
  return [scope.branch, scope.taskId ?? 'all', scope.runId ?? 'none', scope.changeRef ?? 'none', 'test'].join(':');
}

export function buildTestStageWorkOrder(scope: RuntimeScope, profileRef: RuntimeRef, inputRefs: RuntimeRef[], generatedAt = new Date().toISOString()): TestStageWorkOrder {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    workOrderId: stableId('test-work-order', scope),
    stage: 'test',
    scope,
    profileRef,
    authorityCeiling: 'proposal_input',
    requiredOutputKinds: ['test_execution', 'validation_evidence', 'test_review', 'manager_closure_request'],
    forbiddenActions: ['stage_pass', 'risk_decision', 'gate_pass', 'ship_ready', 'truth_alignment_approved'],
    inputRefs,
    stageManager: TEST_STAGE_MANAGER,
    agentTeam: [TEST_STAGE_RUNNER_AGENT, TEST_STAGE_VALIDATOR_AGENT, TEST_STAGE_REVIEW_AGENT],
    requiredCapabilities: ['test-execution', 'validation-evidence'],
    optionalCapabilities: ['flaky-test-analysis', 'frontend-validation', 'security-testing'],
    materialPackIds: ['project-norms', 'baseline-test-execution', 'baseline-validation-evidence'],
    generatedAt
  };
}

export function goalVerifyCollaborationScopeKey(scope: RuntimeScope): string {
  return [scope.branch, scope.taskId ?? 'all', scope.runId ?? 'none', scope.changeRef ?? 'none', 'goal-verify'].join(':');
}

export function buildGoalVerifyStageWorkOrder(scope: RuntimeScope, profileRef: RuntimeRef, inputRefs: RuntimeRef[], generatedAt = new Date().toISOString()): GoalVerifyStageWorkOrder {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    workOrderId: stableId('goal-verify-work-order', scope),
    stage: 'goal-verify',
    scope,
    profileRef,
    authorityCeiling: 'proposal_input',
    requiredOutputKinds: ['goal_verification', 'goal_review', 'manager_closure_request'],
    forbiddenActions: ['stage_pass', 'risk_decision', 'gate_pass', 'ship_ready', 'truth_alignment_approved'],
    inputRefs,
    stageManager: GOAL_VERIFY_STAGE_MANAGER,
    agentTeam: [GOAL_VERIFY_STAGE_VALIDATOR_AGENT, GOAL_VERIFY_STAGE_REVIEW_AGENT],
    requiredCapabilities: ['goal-verification', 'acceptance-coverage'],
    optionalCapabilities: ['gap-analysis', 'regression-risk-review'],
    materialPackIds: ['project-norms', 'baseline-goal-verification', 'baseline-acceptance-coverage'],
    generatedAt
  };
}

export function truthAlignmentScopeKey(scope: RuntimeScope): string {
  return [scope.branch, scope.taskId ?? 'all', scope.runId ?? 'none', scope.changeRef ?? 'none', 'truth-alignment'].join(':');
}

function buildTruthAlignmentProjection(scope: RuntimeScope, input: { acceptedGoalVerificationRef: RuntimeRef | null; declaredTruthRefs: RuntimeRef[]; artifactRefs: RuntimeRef[]; status: TruthAlignmentStatus; ownerStage: TruthAlignmentOwnerStage | null; semanticImpact: TruthAlignmentSemanticImpact; staleRefs: RuntimeRef[]; invalidatesStages: SddStage[]; reasons: string[]; generatedAt: string }): TruthAlignmentProjection {
  const acceptedRealityRefs = uniqueRuntimeRefs([input.acceptedGoalVerificationRef, ...input.artifactRefs].filter((ref): ref is RuntimeRef => ref !== null));
  return {
    contract: TRUTH_ALIGNMENT_CONTRACT,
    branch: scope.branch,
    sourceStage: 'goal-verify',
    declaredTruthRefs: uniqueRuntimeRefs(input.declaredTruthRefs),
    acceptedRealityRefs,
    status: input.status,
    ownerStage: input.ownerStage,
    semanticImpact: input.semanticImpact,
    staleRefs: uniqueRuntimeRefs(input.staleRefs),
    invalidatesStages: [...new Set(input.invalidatesStages)],
    reasons: input.reasons,
    createdAt: input.generatedAt
  };
}



export function shipCollaborationScopeKey(scope: RuntimeScope): string {
  return [scope.branch, scope.taskId ?? 'all', scope.runId ?? 'none', scope.changeRef ?? 'none', 'ship'].join(':');
}

export function buildShipStageWorkOrder(scope: RuntimeScope, profileRef: RuntimeRef, inputRefs: RuntimeRef[], generatedAt = new Date().toISOString()): ShipStageWorkOrder {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    workOrderId: stableId('ship-work-order', scope),
    stage: 'ship',
    scope,
    profileRef,
    authorityCeiling: 'proposal_input',
    requiredOutputKinds: ['ship_readiness', 'release_review', 'manager_closure_request'],
    forbiddenActions: ['stage_pass', 'risk_decision', 'gate_pass', 'ship_ready', 'truth_alignment_approved'],
    inputRefs,
    stageManager: SHIP_STAGE_MANAGER,
    agentTeam: [SHIP_STAGE_VALIDATOR_AGENT, SHIP_STAGE_REVIEW_AGENT],
    requiredCapabilities: ['ship-readiness', 'release-readiness'],
    optionalCapabilities: ['release-note-review', 'migration-readiness', 'operational-readiness'],
    materialPackIds: ['project-norms', 'baseline-ship-readiness', 'baseline-release-review'],
    generatedAt
  };
}


export function specCollaborationScopeKey(scope: RuntimeScope): string {
  return [scope.branch, scope.taskId ?? 'all', scope.runId ?? 'none', scope.changeRef ?? 'none', 'spec'].join(':');
}

export async function recordSpecCollaborationAdjudicationProjection(projectRoot: string, result: RuntimeAdjudicationResult): Promise<RuntimeProjectionEnvelopeWriteResult<RuntimeAdjudicationResult>> {
  return recordRuntimeProjectionEnvelope(projectRoot, {
    projectionType: SPEC_COLLABORATION_ADJUDICATION_PROJECTION_TYPE,
    scopeKey: specCollaborationScopeKey(result.scope),
    inputHash: stableHash(JSON.stringify(result)),
    producer: 'phase9.1-stage-collaboration-runtime',
    producerVersion: STAGE_COLLABORATION_RUNTIME_PRODUCER_VERSION,
    generatedAt: result.createdAt,
    payload: result
  });
}

export async function recordPlanCollaborationAdjudicationProjection(projectRoot: string, result: PlanCollaborationAdjudicationResult): Promise<RuntimeProjectionEnvelopeWriteResult<PlanCollaborationAdjudicationResult>> {
  return recordRuntimeProjectionEnvelope(projectRoot, {
    projectionType: PLAN_COLLABORATION_ADJUDICATION_PROJECTION_TYPE,
    scopeKey: planCollaborationScopeKey(result.scope),
    inputHash: stableHash(JSON.stringify(result)),
    producer: 'phase9.2-plan-stage-collaboration-runtime',
    producerVersion: 'phase9.2-plan-stage-collaboration-runtime-v1',
    generatedAt: result.createdAt,
    payload: result
  });
}

export async function recordTasksCollaborationAdjudicationProjection(projectRoot: string, result: TasksCollaborationAdjudicationResult): Promise<RuntimeProjectionEnvelopeWriteResult<TasksCollaborationAdjudicationResult>> {
  return recordRuntimeProjectionEnvelope(projectRoot, {
    projectionType: TASKS_COLLABORATION_ADJUDICATION_PROJECTION_TYPE,
    scopeKey: tasksCollaborationScopeKey(result.scope),
    inputHash: stableHash(JSON.stringify(result)),
    producer: 'phase9.3-tasks-stage-collaboration-runtime',
    producerVersion: 'phase9.3-tasks-stage-collaboration-runtime-v1',
    generatedAt: result.createdAt,
    payload: result
  });
}

export async function recordVerifiesCollaborationAdjudicationProjection(projectRoot: string, result: VerifiesCollaborationAdjudicationResult): Promise<RuntimeProjectionEnvelopeWriteResult<VerifiesCollaborationAdjudicationResult>> {
  return recordRuntimeProjectionEnvelope(projectRoot, {
    projectionType: VERIFIES_COLLABORATION_ADJUDICATION_PROJECTION_TYPE,
    scopeKey: verifiesCollaborationScopeKey(result.scope),
    inputHash: stableHash(JSON.stringify(result)),
    producer: 'phase9.4-verifies-stage-collaboration-runtime',
    producerVersion: 'phase9.4-verifies-stage-collaboration-runtime-v1',
    generatedAt: result.createdAt,
    payload: result
  });
}

export async function recordDoCollaborationAdjudicationProjection(projectRoot: string, result: DoCollaborationAdjudicationResult): Promise<RuntimeProjectionEnvelopeWriteResult<DoCollaborationAdjudicationResult>> {
  return recordRuntimeProjectionEnvelope(projectRoot, {
    projectionType: DO_COLLABORATION_ADJUDICATION_PROJECTION_TYPE,
    scopeKey: doCollaborationScopeKey(result.scope),
    inputHash: stableHash(JSON.stringify(result)),
    producer: 'phase9.5-do-stage-collaboration-runtime',
    producerVersion: 'phase9.5-do-stage-collaboration-runtime-v1',
    generatedAt: result.createdAt,
    payload: result
  });
}

export async function recordTestCollaborationAdjudicationProjection(projectRoot: string, result: TestCollaborationAdjudicationResult): Promise<RuntimeProjectionEnvelopeWriteResult<TestCollaborationAdjudicationResult>> {
  return recordRuntimeProjectionEnvelope(projectRoot, {
    projectionType: TEST_COLLABORATION_ADJUDICATION_PROJECTION_TYPE,
    scopeKey: testCollaborationScopeKey(result.scope),
    inputHash: stableHash(JSON.stringify(result)),
    producer: 'phase9.6-test-stage-collaboration-runtime',
    producerVersion: 'phase9.6-test-stage-collaboration-runtime-v1',
    generatedAt: result.createdAt,
    payload: result
  });
}

export async function recordGoalVerifyCollaborationAdjudicationProjection(projectRoot: string, result: GoalVerifyCollaborationAdjudicationResult): Promise<RuntimeProjectionEnvelopeWriteResult<GoalVerifyCollaborationAdjudicationResult>> {
  return recordRuntimeProjectionEnvelope(projectRoot, {
    projectionType: GOAL_VERIFY_COLLABORATION_ADJUDICATION_PROJECTION_TYPE,
    scopeKey: goalVerifyCollaborationScopeKey(result.scope),
    inputHash: stableHash(JSON.stringify(result)),
    producer: 'phase9.7-goal-verify-stage-collaboration-runtime',
    producerVersion: 'phase9.7-goal-verify-stage-collaboration-runtime-v1',
    generatedAt: result.createdAt,
    payload: result
  });
}

export async function recordTruthAlignmentProjection(projectRoot: string, result: TruthAlignmentProjection): Promise<RuntimeProjectionEnvelopeWriteResult<TruthAlignmentProjection>> {
  return recordRuntimeProjectionEnvelope(projectRoot, {
    projectionType: TRUTH_ALIGNMENT_PROJECTION_TYPE,
    scopeKey: truthAlignmentScopeKey({ branch: result.branch }),
    inputHash: stableHash(JSON.stringify(result)),
    producer: 'phase9.12-truth-alignment-runtime-projection',
    producerVersion: 'phase9.12-truth-alignment-runtime-projection-v1',
    generatedAt: result.createdAt,
    payload: result
  });
}

export async function readTruthAlignmentProjection(projectRoot: string, scope: RuntimeScope): Promise<RuntimeProjectionEnvelope<TruthAlignmentProjection> | null> {
  const scopeKey = truthAlignmentScopeKey({ branch: scope.branch });
  const projections = await listRuntimeProjections(projectRoot, [TRUTH_ALIGNMENT_PROJECTION_TYPE]);
  return projections
    .map((projection) => projection.payload as RuntimeProjectionEnvelope<TruthAlignmentProjection>)
    .filter((envelope) => envelope?.projectionType === TRUTH_ALIGNMENT_PROJECTION_TYPE && (envelope.scopeKey === scopeKey || envelope.payload?.branch === scope.branch))
    .sort((left, right) => right.generatedAt.localeCompare(left.generatedAt))[0] ?? null;
}


export async function recordShipCollaborationAdjudicationProjection(projectRoot: string, result: ShipCollaborationAdjudicationResult): Promise<RuntimeProjectionEnvelopeWriteResult<ShipCollaborationAdjudicationResult>> {
  return recordRuntimeProjectionEnvelope(projectRoot, {
    projectionType: SHIP_COLLABORATION_ADJUDICATION_PROJECTION_TYPE,
    scopeKey: shipCollaborationScopeKey(result.scope),
    inputHash: stableHash(JSON.stringify(result)),
    producer: 'phase9.9-ship-stage-collaboration-runtime',
    producerVersion: 'phase9.9-ship-stage-collaboration-runtime-v1',
    generatedAt: result.createdAt,
    payload: result
  });
}

export async function reconcileSpecCollaborationClosure(projectRoot: string, input: SpecCollaborationClosureInput): Promise<SpecCollaborationClosureResult> {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const context = await resolveSddContext(projectRoot, { branch: input.decision.scope.branch, branchSource: 'cli_option' });
  const decision: LifecycleRiskDecision = {
    ...input.decision,
    scope: { ...input.decision.scope, branch: context.rawBranch }
  };
  const run = await createRun(projectRoot, {
    runId: input.runId,
    branch: context.rawBranch,
    lifecycleDecision: runLifecycleDecisionRecord(decision)
  });
  const runRef: RuntimeRef = { kind: 'run', ref: run.runId };
  const profile = deriveSpecCollaborationProfile(decision, generatedAt);
  const profileRef: RuntimeRef = { kind: 'projection', ref: `${SPEC_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${specCollaborationScopeKey(profile.scope)}:profile` };
  const workOrder = profile.stageManager ? buildSpecStageWorkOrder(profile, profileRef, generatedAt) : null;
  const registeredCollaborationContracts = await registerStageCollaborationContracts(projectRoot, context.rawBranch, 'spec', workOrder, input.collaborationContractRefs, generatedAt);
  const validatedCollaborationContract = latestValidatedStageCollaborationContract(registeredCollaborationContracts);
  const collaborationContractRef = validatedCollaborationContract ? runtimeRefForStageCollaborationContract(validatedCollaborationContract) : null;
  const registeredArtifacts = await registerSpecStageArtifacts(projectRoot, context.rawBranch, profile, input.artifactRefs, run.runId, generatedAt);
  const artifactRefs = registeredArtifacts.map(runtimeRefForStageArtifact);
  const derivedClosure = deriveRegisteredStageClosureRequest(profile, workOrder, registeredArtifacts, context.partition, generatedAt);
  const closureRequest = input.closureRequest ?? derivedClosure;
  const coordination = input.coordination ?? deriveRegisteredSpecManagerCoordination(profile, workOrder, registeredArtifacts, generatedAt);
  const candidate = closureRequest?.candidate ?? null;
  const reviews = closureRequest?.reviewResults ?? [];
  const capabilityFindings = closureRequest?.capabilityFindings ?? [];
  let adjudication = adjudicateSpecStageClosureRequest({
    profile,
    closureRequest,
    answerRefs: input.answerRefs,
    generatedAt
  });
  const specAcceptance = await validateAcceptedSpecArtifact(projectRoot, {
    partition: context.partition,
    adjudication,
    closureRequest,
    registeredArtifacts,
    validatedCollaborationContract
  });
  if (specAcceptance.rejectionIssue) {
    adjudication = rejected(
      { profile, closureRequest, answerRefs: input.answerRefs },
      specAcceptance.rejectionIssue.reasonCode,
      specAcceptance.rejectionIssue.explanation,
      specAcceptance.rejectionIssue.requiredNextAction,
      specAcceptance.rejectionIssue.fallbackRoute,
      generatedAt,
      true
    );
  }
  const adjudicationProjectionRef = specAdjudicationProjectionRef(adjudication.scope);
  const lifecycleRiskProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${LIFECYCLE_RISK_DECISION_PROJECTION_TYPE}:${lifecycleRiskDecisionScopeKey(decision.scope)}`
  };

  const outputRefs = [specAcceptance.acceptedSpecRef, adjudicationProjectionRef, collaborationContractRef, ...artifactRefs].filter((ref): ref is RuntimeRef => ref !== null);
  const stageRun = buildClosureStageRun(profile, adjudication, {
    runId: run.runId,
    outputRefs,
    decisionRefs: [lifecycleRiskProjectionRef, adjudicationProjectionRef],
    generatedAt
  });
  const stageRunProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${STAGE_RUN_PROJECTION_TYPE}:${stageRunScopeKey(stageRun.scope, stageRun.stage)}`
  };
  const handoff = specAcceptance.specAcceptanceStatus === 'accepted' && adjudication.health === 'ready_for_plan'
    ? buildClosureWorkflowHandoff(profile, decision, adjudication, {
      outputRefs,
      requiredInputRefs: specAcceptance.acceptedSpecRef ? [specAcceptance.acceptedSpecRef] : [],
      evidenceRefs: artifactRefs,
      riskDecisionRef: lifecycleRiskProjectionRef,
      generatedAt
    })
    : null;
  const workflowHandoffProjectionRef: RuntimeRef | undefined = handoff
    ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(handoff.scope, handoff.fromStage, handoff.toStage)}` }
    : undefined;
  const closureRefs: SpecCollaborationClosureRefs = {
    runRef,
    acceptedSpecRef: specAcceptance.acceptedSpecRef,
    specAcceptanceStatus: specAcceptance.specAcceptanceStatus,
    specHash: specAcceptance.specHash,
    specContractHash: specAcceptance.specContractHash,
    artifactRefs,
    collaborationContractRef,
    lifecycleRiskProjectionRef,
    adjudicationProjectionRef,
    stageRunProjectionRef,
    workflowHandoffProjectionRef,
    reasons: specAcceptance.reasons
  };
  const enrichedAdjudication: RuntimeAdjudicationResult = { ...adjudication, closureRefs };

  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordStageRunProjection(projectRoot, stageRun);
  if (handoff) {
    await recordWorkflowHandoffProjection(projectRoot, handoff);
  }
  const projection = await recordSpecCollaborationAdjudicationProjection(projectRoot, enrichedAdjudication);

  return {
    runId: run.runId,
    branch: context.rawBranch,
    profile,
    workOrder,
    coordination,
    candidate,
    reviews,
    capabilityFindings,
    closureRequest,
    adjudication: enrichedAdjudication,
    projectionRef: { kind: 'projection', ref: `${projection.envelope.projectionType}:${projection.envelope.scopeKey}` },
    artifactRefs,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedSpecRef: specAcceptance.acceptedSpecRef
  };
}

export async function reconcilePlanCollaborationClosure(projectRoot: string, input: PlanCollaborationClosureInput): Promise<PlanCollaborationClosureResult> {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const context = await resolveSddContext(projectRoot, { branch: input.decision.scope.branch, branchSource: 'cli_option' });
  const decision: LifecycleRiskDecision = {
    ...input.decision,
    scope: { ...input.decision.scope, branch: context.rawBranch }
  };
  const run = await createRun(projectRoot, {
    runId: input.runId,
    branch: context.rawBranch,
    lifecycleDecision: runLifecycleDecisionRecord(decision)
  });
  const runRef: RuntimeRef = { kind: 'run', ref: run.runId };
  const planRequired = decision.requiredStages.includes('plan');
  const blocked = decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' || decision.blockedStages.includes('plan');
  const acceptedSpecHandoffEnvelope = await readWorkflowHandoffProjection(projectRoot, decision.scope, 'spec', 'plan');
  const workOrderInputRefs = acceptedSpecHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs;
  const profileRef: RuntimeRef = { kind: 'projection', ref: `${PLAN_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${planCollaborationScopeKey(decision.scope)}:profile` };
  const workOrder = planRequired && !blocked ? buildPlanStageWorkOrder(decision.scope, profileRef, workOrderInputRefs, generatedAt) : null;
  const registeredCollaborationContracts = await registerStageCollaborationContracts(projectRoot, context.rawBranch, 'plan', workOrder, input.collaborationContractRefs, generatedAt);
  const validatedCollaborationContract = latestValidatedStageCollaborationContract(registeredCollaborationContracts);
  const collaborationContractRef = validatedCollaborationContract ? runtimeRefForStageCollaborationContract(validatedCollaborationContract) : null;
  const registeredArtifacts = await registerBranchStageArtifacts(projectRoot, context.rawBranch, 'plan', input.artifactRefs, Boolean(workOrder), run.runId, generatedAt);
  const artifactRefs = registeredArtifacts.map(runtimeRefForStageArtifact);
  const lifecycleRiskProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${LIFECYCLE_RISK_DECISION_PROJECTION_TYPE}:${lifecycleRiskDecisionScopeKey(decision.scope)}`
  };
  const adjudicationProjectionRef = planAdjudicationProjectionRef(decision.scope);
  const planAcceptance = await validateAcceptedPlanArtifact(projectRoot, {
    partition: context.partition,
    required: planRequired,
    blocked,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedSpecHandoff: acceptedSpecHandoffEnvelope?.payload ?? null
  });
  const health: StageCollaborationHealth = planAcceptance.planAcceptanceStatus === 'accepted'
    ? 'ready_for_tasks'
    : !planRequired
      ? 'no-op'
      : blocked
        ? 'blocked'
        : 'rejected';
  const outputRefs = [planAcceptance.acceptedPlanRef, adjudicationProjectionRef, collaborationContractRef, ...artifactRefs].filter((ref): ref is RuntimeRef => ref !== null);
  const stageRun = buildPlanClosureStageRun(decision.scope, run.runId, workOrder, health, {
    outputRefs,
    decisionRefs: [lifecycleRiskProjectionRef, adjudicationProjectionRef],
    inputRefs: acceptedSpecHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs,
    generatedAt,
    rejectionReason: planAcceptance.rejectionIssue?.explanation ?? null
  });
  const stageRunProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${STAGE_RUN_PROJECTION_TYPE}:${stageRunScopeKey(stageRun.scope, stageRun.stage)}`
  };
  const handoff = planAcceptance.planAcceptanceStatus === 'accepted'
    ? buildPlanWorkflowHandoff(decision.scope, decision, {
      outputRefs,
      requiredInputRefs: planAcceptance.acceptedPlanRef ? [planAcceptance.acceptedPlanRef] : [],
      evidenceRefs: artifactRefs,
      riskDecisionRef: lifecycleRiskProjectionRef,
      generatedAt
    })
    : null;
  const workflowHandoffProjectionRef: RuntimeRef | undefined = handoff
    ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(handoff.scope, handoff.fromStage, handoff.toStage)}` }
    : undefined;
  const rejection = planAcceptance.rejectionIssue
    ? buildStageRejection('plan', decision.scope, null, planAcceptance.rejectionIssue.reasonCode, planAcceptance.rejectionIssue.explanation, planAcceptance.rejectionIssue.requiredNextAction, planAcceptance.rejectionIssue.fallbackRoute, generatedAt, true)
    : null;
  const closureRefs: PlanCollaborationClosureRefs = {
    runRef,
    acceptedPlanRef: planAcceptance.acceptedPlanRef,
    planAcceptanceStatus: planAcceptance.planAcceptanceStatus,
    planHash: planAcceptance.planHash,
    planContractHash: planAcceptance.planContractHash,
    acceptedSpecHandoffRef: acceptedSpecHandoffEnvelope ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(decision.scope, 'spec', 'plan')}` } : null,
    artifactRefs,
    collaborationContractRef,
    lifecycleRiskProjectionRef,
    adjudicationProjectionRef,
    stageRunProjectionRef,
    workflowHandoffProjectionRef,
    reasons: planAcceptance.reasons
  };
  const adjudication: PlanCollaborationAdjudicationResult = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    adjudicationId: stableId('plan-adjudication', decision.scope, health, generatedAt),
    stage: 'plan',
    scope: decision.scope,
    health,
    stageDecision: {
      contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
      decisionId: stableId('plan-stage-decision', decision.scope, run.runId, generatedAt),
      stage: 'plan',
      scope: decision.scope,
      status: health === 'ready_for_tasks' ? 'completed' : health === 'no-op' ? 'skipped' : health === 'blocked' ? 'blocked' : 'rejected',
      health,
      acceptedDecisionRefs: outputRefs,
      advisoryRefs: [],
      capabilityRefs: artifactRefs.filter((ref) => ref.ref.includes('context') || ref.ref.includes('capability')),
      blockingReasons: health === 'ready_for_tasks' || health === 'no-op' ? [] : planAcceptance.reasons,
      createdAt: generatedAt
    },
    handoffPacket: handoff,
    rejection,
    nextActions: buildStageRuntimeNextActions('plan', decision.scope, generatedAt, health === 'ready_for_tasks' ? ['stage_ready', 'handoff_ready'] : rejection ? [rejectionReasonToNextActionReason(rejection.reasonCode)] : ['report_only']),
    closureRefs,
    createdAt: generatedAt
  };

  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordStageRunProjection(projectRoot, stageRun);
  if (handoff) {
    await recordWorkflowHandoffProjection(projectRoot, handoff);
  }
  const projection = await recordPlanCollaborationAdjudicationProjection(projectRoot, adjudication);

  return {
    runId: run.runId,
    branch: context.rawBranch,
    workOrder,
    adjudication,
    projectionRef: { kind: 'projection', ref: `${projection.envelope.projectionType}:${projection.envelope.scopeKey}` },
    artifactRefs,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedPlanRef: planAcceptance.acceptedPlanRef
  };
}

export async function reconcileTasksCollaborationClosure(projectRoot: string, input: TasksCollaborationClosureInput): Promise<TasksCollaborationClosureResult> {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const context = await resolveSddContext(projectRoot, { branch: input.decision.scope.branch, branchSource: 'cli_option' });
  const decision: LifecycleRiskDecision = {
    ...input.decision,
    scope: { ...input.decision.scope, branch: context.rawBranch }
  };
  const run = await createRun(projectRoot, {
    runId: input.runId,
    branch: context.rawBranch,
    lifecycleDecision: runLifecycleDecisionRecord(decision)
  });
  const runRef: RuntimeRef = { kind: 'run', ref: run.runId };
  const tasksRequired = decision.requiredStages.includes('tasks');
  const blocked = decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' || decision.blockedStages.includes('tasks');
  const acceptedPlanHandoffEnvelope = await readWorkflowHandoffProjection(projectRoot, decision.scope, 'plan', 'tasks');
  const workOrderInputRefs = acceptedPlanHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs;
  const profileRef: RuntimeRef = { kind: 'projection', ref: `${TASKS_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${tasksCollaborationScopeKey(decision.scope)}:profile` };
  const workOrder = tasksRequired && !blocked ? buildTasksStageWorkOrder(decision.scope, profileRef, workOrderInputRefs, generatedAt) : null;
  const registeredCollaborationContracts = await registerStageCollaborationContracts(projectRoot, context.rawBranch, 'tasks', workOrder, input.collaborationContractRefs, generatedAt);
  const validatedCollaborationContract = latestValidatedStageCollaborationContract(registeredCollaborationContracts);
  const collaborationContractRef = validatedCollaborationContract ? runtimeRefForStageCollaborationContract(validatedCollaborationContract) : null;
  const registeredArtifacts = await registerBranchStageArtifacts(projectRoot, context.rawBranch, 'tasks', input.artifactRefs, Boolean(workOrder), run.runId, generatedAt);
  const artifactRefs = registeredArtifacts.map(runtimeRefForStageArtifact);
  const lifecycleRiskProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${LIFECYCLE_RISK_DECISION_PROJECTION_TYPE}:${lifecycleRiskDecisionScopeKey(decision.scope)}`
  };
  const adjudicationProjectionRef = tasksAdjudicationProjectionRef(decision.scope);
  const tasksAcceptance = await validateAcceptedTasksArtifact(projectRoot, {
    partition: context.partition,
    required: tasksRequired,
    blocked,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedPlanHandoff: acceptedPlanHandoffEnvelope?.payload ?? null
  });
  const health: StageCollaborationHealth = tasksAcceptance.tasksAcceptanceStatus === 'accepted'
    ? 'ready_for_verifies'
    : !tasksRequired
      ? 'no-op'
      : blocked
        ? 'blocked'
        : 'rejected';
  const outputRefs = [tasksAcceptance.acceptedTasksRef, adjudicationProjectionRef, collaborationContractRef, ...artifactRefs].filter((ref): ref is RuntimeRef => ref !== null);
  const stageRun = buildTasksClosureStageRun(decision.scope, run.runId, workOrder, health, {
    outputRefs,
    decisionRefs: [lifecycleRiskProjectionRef, adjudicationProjectionRef],
    inputRefs: acceptedPlanHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs,
    generatedAt,
    rejectionReason: tasksAcceptance.rejectionIssue?.explanation ?? null
  });
  const stageRunProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${STAGE_RUN_PROJECTION_TYPE}:${stageRunScopeKey(stageRun.scope, stageRun.stage)}`
  };
  const handoff = tasksAcceptance.tasksAcceptanceStatus === 'accepted'
    ? buildTasksWorkflowHandoff(decision.scope, decision, {
      outputRefs,
      requiredInputRefs: tasksAcceptance.acceptedTasksRef ? [tasksAcceptance.acceptedTasksRef] : [],
      evidenceRefs: artifactRefs,
      riskDecisionRef: lifecycleRiskProjectionRef,
      generatedAt
    })
    : null;
  const workflowHandoffProjectionRef: RuntimeRef | undefined = handoff
    ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(handoff.scope, handoff.fromStage, handoff.toStage)}` }
    : undefined;
  const rejection = tasksAcceptance.rejectionIssue
    ? buildStageRejection('tasks', decision.scope, null, tasksAcceptance.rejectionIssue.reasonCode, tasksAcceptance.rejectionIssue.explanation, tasksAcceptance.rejectionIssue.requiredNextAction, tasksAcceptance.rejectionIssue.fallbackRoute, generatedAt, true)
    : null;
  const closureRefs: TasksCollaborationClosureRefs = {
    runRef,
    acceptedTasksRef: tasksAcceptance.acceptedTasksRef,
    tasksAcceptanceStatus: tasksAcceptance.tasksAcceptanceStatus,
    tasksHash: tasksAcceptance.tasksHash,
    tasksContractHash: tasksAcceptance.tasksContractHash,
    acceptedPlanHandoffRef: acceptedPlanHandoffEnvelope ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(decision.scope, 'plan', 'tasks')}` } : null,
    artifactRefs,
    collaborationContractRef,
    lifecycleRiskProjectionRef,
    adjudicationProjectionRef,
    stageRunProjectionRef,
    workflowHandoffProjectionRef,
    reasons: tasksAcceptance.reasons
  };
  const adjudication: TasksCollaborationAdjudicationResult = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    adjudicationId: stableId('tasks-adjudication', decision.scope, health, generatedAt),
    stage: 'tasks',
    scope: decision.scope,
    health,
    stageDecision: {
      contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
      decisionId: stableId('tasks-stage-decision', decision.scope, run.runId, generatedAt),
      stage: 'tasks',
      scope: decision.scope,
      status: health === 'ready_for_verifies' ? 'completed' : health === 'no-op' ? 'skipped' : health === 'blocked' ? 'blocked' : 'rejected',
      health,
      acceptedDecisionRefs: outputRefs,
      advisoryRefs: [],
      capabilityRefs: artifactRefs.filter((ref) => ref.ref.includes('context') || ref.ref.includes('capability')),
      blockingReasons: health === 'ready_for_verifies' || health === 'no-op' ? [] : tasksAcceptance.reasons,
      createdAt: generatedAt
    },
    handoffPacket: handoff,
    rejection,
    nextActions: buildStageRuntimeNextActions('tasks', decision.scope, generatedAt, health === 'ready_for_verifies' ? ['stage_ready', 'handoff_ready'] : rejection ? [rejectionReasonToNextActionReason(rejection.reasonCode)] : ['report_only']),
    closureRefs,
    createdAt: generatedAt
  };

  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordStageRunProjection(projectRoot, stageRun);
  if (handoff) {
    await recordWorkflowHandoffProjection(projectRoot, handoff);
  }
  const projection = await recordTasksCollaborationAdjudicationProjection(projectRoot, adjudication);

  return {
    runId: run.runId,
    branch: context.rawBranch,
    workOrder,
    adjudication,
    projectionRef: { kind: 'projection', ref: `${projection.envelope.projectionType}:${projection.envelope.scopeKey}` },
    artifactRefs,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedTasksRef: tasksAcceptance.acceptedTasksRef
  };
}

export async function reconcileVerifiesCollaborationClosure(projectRoot: string, input: VerifiesCollaborationClosureInput): Promise<VerifiesCollaborationClosureResult> {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const context = await resolveSddContext(projectRoot, { branch: input.decision.scope.branch, branchSource: 'cli_option' });
  const decision: LifecycleRiskDecision = {
    ...input.decision,
    scope: { ...input.decision.scope, branch: context.rawBranch }
  };
  const run = await createRun(projectRoot, {
    runId: input.runId,
    branch: context.rawBranch,
    lifecycleDecision: runLifecycleDecisionRecord(decision)
  });
  const runRef: RuntimeRef = { kind: 'run', ref: run.runId };
  const verifiesRequired = decision.requiredStages.includes('verifies');
  const blocked = decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' || decision.blockedStages.includes('verifies');
  const acceptedTasksHandoffEnvelope = await readWorkflowHandoffProjection(projectRoot, decision.scope, 'tasks', 'verifies');
  const workOrderInputRefs = acceptedTasksHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs;
  const profileRef: RuntimeRef = { kind: 'projection', ref: `${VERIFIES_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${verifiesCollaborationScopeKey(decision.scope)}:profile` };
  const workOrder = verifiesRequired && !blocked ? buildVerifiesStageWorkOrder(decision.scope, profileRef, workOrderInputRefs, generatedAt) : null;
  const registeredCollaborationContracts = await registerStageCollaborationContracts(projectRoot, context.rawBranch, 'verifies', workOrder, input.collaborationContractRefs, generatedAt);
  const validatedCollaborationContract = latestValidatedStageCollaborationContract(registeredCollaborationContracts);
  const collaborationContractRef = validatedCollaborationContract ? runtimeRefForStageCollaborationContract(validatedCollaborationContract) : null;
  const registeredArtifacts = await registerBranchStageArtifacts(projectRoot, context.rawBranch, 'verifies', input.artifactRefs, Boolean(workOrder), run.runId, generatedAt);
  const artifactRefs = registeredArtifacts.map(runtimeRefForStageArtifact);
  const lifecycleRiskProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${LIFECYCLE_RISK_DECISION_PROJECTION_TYPE}:${lifecycleRiskDecisionScopeKey(decision.scope)}`
  };
  const adjudicationProjectionRef = verifiesAdjudicationProjectionRef(decision.scope);
  const verifyAcceptance = await validateAcceptedVerifyArtifact(projectRoot, {
    partition: context.partition,
    required: verifiesRequired,
    blocked,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedTasksHandoff: acceptedTasksHandoffEnvelope?.payload ?? null
  });
  const health: StageCollaborationHealth = verifyAcceptance.verifyAcceptanceStatus === 'accepted'
    ? 'ready_for_do'
    : !verifiesRequired
      ? 'no-op'
      : blocked
        ? 'blocked'
        : 'rejected';
  const outputRefs = [verifyAcceptance.acceptedVerifyRef, adjudicationProjectionRef, collaborationContractRef, ...artifactRefs].filter((ref): ref is RuntimeRef => ref !== null);
  const stageRun = buildVerifiesClosureStageRun(decision.scope, run.runId, workOrder, health, {
    outputRefs,
    decisionRefs: [lifecycleRiskProjectionRef, adjudicationProjectionRef],
    inputRefs: acceptedTasksHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs,
    generatedAt,
    rejectionReason: verifyAcceptance.rejectionIssue?.explanation ?? null
  });
  const stageRunProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${STAGE_RUN_PROJECTION_TYPE}:${stageRunScopeKey(stageRun.scope, stageRun.stage)}`
  };
  const handoff = verifyAcceptance.verifyAcceptanceStatus === 'accepted'
    ? buildVerifiesWorkflowHandoff(decision.scope, decision, {
      outputRefs,
      requiredInputRefs: verifyAcceptance.acceptedVerifyRef ? [verifyAcceptance.acceptedVerifyRef] : [],
      evidenceRefs: artifactRefs,
      riskDecisionRef: lifecycleRiskProjectionRef,
      generatedAt
    })
    : null;
  const workflowHandoffProjectionRef: RuntimeRef | undefined = handoff
    ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(handoff.scope, handoff.fromStage, handoff.toStage)}` }
    : undefined;
  const rejection = verifyAcceptance.rejectionIssue
    ? buildStageRejection('verifies', decision.scope, null, verifyAcceptance.rejectionIssue.reasonCode, verifyAcceptance.rejectionIssue.explanation, verifyAcceptance.rejectionIssue.requiredNextAction, verifyAcceptance.rejectionIssue.fallbackRoute, generatedAt, true)
    : null;
  const closureRefs: VerifiesCollaborationClosureRefs = {
    runRef,
    acceptedVerifyRef: verifyAcceptance.acceptedVerifyRef,
    verifyAcceptanceStatus: verifyAcceptance.verifyAcceptanceStatus,
    verifyHash: verifyAcceptance.verifyHash,
    verifyContractHash: verifyAcceptance.verifyContractHash,
    acceptedTasksHandoffRef: acceptedTasksHandoffEnvelope ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(decision.scope, 'tasks', 'verifies')}` } : null,
    artifactRefs,
    collaborationContractRef,
    lifecycleRiskProjectionRef,
    adjudicationProjectionRef,
    stageRunProjectionRef,
    workflowHandoffProjectionRef,
    reasons: verifyAcceptance.reasons
  };
  const adjudication: VerifiesCollaborationAdjudicationResult = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    adjudicationId: stableId('verifies-adjudication', decision.scope, health, generatedAt),
    stage: 'verifies',
    scope: decision.scope,
    health,
    stageDecision: {
      contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
      decisionId: stableId('verifies-stage-decision', decision.scope, run.runId, generatedAt),
      stage: 'verifies',
      scope: decision.scope,
      status: health === 'ready_for_do' ? 'completed' : health === 'no-op' ? 'skipped' : health === 'blocked' ? 'blocked' : 'rejected',
      health,
      acceptedDecisionRefs: outputRefs,
      advisoryRefs: [],
      capabilityRefs: artifactRefs.filter((ref) => ref.ref.includes('context') || ref.ref.includes('capability')),
      blockingReasons: health === 'ready_for_do' || health === 'no-op' ? [] : verifyAcceptance.reasons,
      createdAt: generatedAt
    },
    handoffPacket: handoff,
    rejection,
    nextActions: buildStageRuntimeNextActions('verifies', decision.scope, generatedAt, health === 'ready_for_do' ? ['stage_ready', 'handoff_ready'] : rejection ? [rejectionReasonToNextActionReason(rejection.reasonCode)] : ['report_only']),
    closureRefs,
    createdAt: generatedAt
  };

  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordStageRunProjection(projectRoot, stageRun);
  if (handoff) {
    await recordWorkflowHandoffProjection(projectRoot, handoff);
  }
  const projection = await recordVerifiesCollaborationAdjudicationProjection(projectRoot, adjudication);

  return {
    runId: run.runId,
    branch: context.rawBranch,
    workOrder,
    adjudication,
    projectionRef: { kind: 'projection', ref: `${projection.envelope.projectionType}:${projection.envelope.scopeKey}` },
    artifactRefs,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedVerifyRef: verifyAcceptance.acceptedVerifyRef
  };
}

export async function reconcileDoCollaborationClosure(projectRoot: string, input: DoCollaborationClosureInput): Promise<DoCollaborationClosureResult> {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const context = await resolveSddContext(projectRoot, { branch: input.decision.scope.branch, branchSource: 'cli_option' });
  const decision: LifecycleRiskDecision = {
    ...input.decision,
    scope: { ...input.decision.scope, branch: context.rawBranch }
  };
  const run = await createRun(projectRoot, {
    runId: input.runId,
    branch: context.rawBranch,
    lifecycleDecision: runLifecycleDecisionRecord(decision)
  });
  const runRef: RuntimeRef = { kind: 'run', ref: run.runId };
  const doRequired = decision.requiredStages.includes('do');
  const blocked = decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' || decision.blockedStages.includes('do');
  const acceptedVerifyHandoffEnvelope = await readWorkflowHandoffProjection(projectRoot, decision.scope, 'verifies', 'do');
  const workOrderInputRefs = acceptedVerifyHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs;
  const profileRef: RuntimeRef = { kind: 'projection', ref: `${DO_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${doCollaborationScopeKey(decision.scope)}:profile` };
  const workOrder = doRequired && !blocked ? buildDoStageWorkOrder(decision.scope, profileRef, workOrderInputRefs, generatedAt) : null;
  const registeredCollaborationContracts = await registerStageCollaborationContracts(projectRoot, context.rawBranch, 'do', workOrder, input.collaborationContractRefs, generatedAt);
  const validatedCollaborationContract = latestValidatedStageCollaborationContract(registeredCollaborationContracts);
  const collaborationContractRef = validatedCollaborationContract ? runtimeRefForStageCollaborationContract(validatedCollaborationContract) : null;
  const registeredArtifacts = await registerBranchStageArtifacts(projectRoot, context.rawBranch, 'do', input.artifactRefs, Boolean(workOrder), run.runId, generatedAt);
  const artifactRefs = registeredArtifacts.map(runtimeRefForStageArtifact);
  const lifecycleRiskProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${LIFECYCLE_RISK_DECISION_PROJECTION_TYPE}:${lifecycleRiskDecisionScopeKey(decision.scope)}`
  };
  const adjudicationProjectionRef = doAdjudicationProjectionRef(decision.scope);
  const implementationAcceptance = await validateAcceptedDoArtifact(projectRoot, {
    partition: context.partition,
    required: doRequired,
    blocked,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedVerifyHandoff: acceptedVerifyHandoffEnvelope?.payload ?? null,
    allowedChangedFileRefs: input.allowedChangedFileRefs
  });
  const health: StageCollaborationHealth = implementationAcceptance.implementationAcceptanceStatus === 'accepted'
    ? 'ready_for_test'
    : !doRequired
      ? 'no-op'
      : blocked
        ? 'blocked'
        : 'rejected';
  const outputRefs = [implementationAcceptance.acceptedImplementationRef, adjudicationProjectionRef, collaborationContractRef, ...implementationAcceptance.changedFileRefs, ...artifactRefs].filter((ref): ref is RuntimeRef => ref !== null);
  const stageRun = buildDoClosureStageRun(decision.scope, run.runId, workOrder, health, {
    outputRefs,
    decisionRefs: [lifecycleRiskProjectionRef, adjudicationProjectionRef],
    inputRefs: acceptedVerifyHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs,
    generatedAt,
    rejectionReason: implementationAcceptance.rejectionIssue?.explanation ?? null
  });
  const stageRunProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${STAGE_RUN_PROJECTION_TYPE}:${stageRunScopeKey(stageRun.scope, stageRun.stage)}`
  };
  const handoff = implementationAcceptance.implementationAcceptanceStatus === 'accepted'
    ? buildDoWorkflowHandoff(decision.scope, decision, {
      outputRefs,
      requiredInputRefs: [implementationAcceptance.acceptedImplementationRef, ...implementationAcceptance.changedFileRefs].filter((ref): ref is RuntimeRef => ref !== null),
      evidenceRefs: artifactRefs,
      riskDecisionRef: lifecycleRiskProjectionRef,
      generatedAt
    })
    : null;
  const workflowHandoffProjectionRef: RuntimeRef | undefined = handoff
    ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(handoff.scope, handoff.fromStage, handoff.toStage)}` }
    : undefined;
  const rejection = implementationAcceptance.rejectionIssue
    ? buildStageRejection('do', decision.scope, null, implementationAcceptance.rejectionIssue.reasonCode, implementationAcceptance.rejectionIssue.explanation, implementationAcceptance.rejectionIssue.requiredNextAction, implementationAcceptance.rejectionIssue.fallbackRoute, generatedAt, true)
    : null;
  const closureRefs: DoCollaborationClosureRefs = {
    runRef,
    acceptedImplementationRef: implementationAcceptance.acceptedImplementationRef,
    implementationAcceptanceStatus: implementationAcceptance.implementationAcceptanceStatus,
    implementationHash: implementationAcceptance.implementationHash,
    changedFileRefs: implementationAcceptance.changedFileRefs,
    acceptedVerifyHandoffRef: acceptedVerifyHandoffEnvelope ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(decision.scope, 'verifies', 'do')}` } : null,
    artifactRefs,
    collaborationContractRef,
    lifecycleRiskProjectionRef,
    adjudicationProjectionRef,
    stageRunProjectionRef,
    workflowHandoffProjectionRef,
    reasons: implementationAcceptance.reasons
  };
  const adjudication: DoCollaborationAdjudicationResult = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    adjudicationId: stableId('do-adjudication', decision.scope, health, generatedAt),
    stage: 'do',
    scope: decision.scope,
    health,
    stageDecision: {
      contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
      decisionId: stableId('do-stage-decision', decision.scope, run.runId, generatedAt),
      stage: 'do',
      scope: decision.scope,
      status: health === 'ready_for_test' ? 'completed' : health === 'no-op' ? 'skipped' : health === 'blocked' ? 'blocked' : 'rejected',
      health,
      acceptedDecisionRefs: outputRefs,
      advisoryRefs: [],
      capabilityRefs: artifactRefs.filter((ref) => ref.ref.includes('debug') || ref.ref.includes('capability')),
      blockingReasons: health === 'ready_for_test' || health === 'no-op' ? [] : implementationAcceptance.reasons,
      createdAt: generatedAt
    },
    handoffPacket: handoff,
    rejection,
    nextActions: buildStageRuntimeNextActions('do', decision.scope, generatedAt, health === 'ready_for_test' ? ['stage_ready', 'handoff_ready'] : rejection ? [rejectionReasonToNextActionReason(rejection.reasonCode)] : ['report_only']),
    closureRefs,
    createdAt: generatedAt
  };

  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordStageRunProjection(projectRoot, stageRun);
  if (handoff) {
    await recordWorkflowHandoffProjection(projectRoot, handoff);
  }
  const projection = await recordDoCollaborationAdjudicationProjection(projectRoot, adjudication);

  return {
    runId: run.runId,
    branch: context.rawBranch,
    workOrder,
    adjudication,
    projectionRef: { kind: 'projection', ref: `${projection.envelope.projectionType}:${projection.envelope.scopeKey}` },
    artifactRefs,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedImplementationRef: implementationAcceptance.acceptedImplementationRef,
    changedFileRefs: implementationAcceptance.changedFileRefs
  };
}

export async function reconcileTestCollaborationClosure(projectRoot: string, input: TestCollaborationClosureInput): Promise<TestCollaborationClosureResult> {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const context = await resolveSddContext(projectRoot, { branch: input.decision.scope.branch, branchSource: 'cli_option' });
  const decision: LifecycleRiskDecision = {
    ...input.decision,
    scope: { ...input.decision.scope, branch: context.rawBranch }
  };
  const run = await createRun(projectRoot, {
    runId: input.runId,
    branch: context.rawBranch,
    lifecycleDecision: runLifecycleDecisionRecord(decision)
  });
  const runRef: RuntimeRef = { kind: 'run', ref: run.runId };
  const testRequired = decision.requiredStages.includes('test');
  const blocked = decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' || decision.blockedStages.includes('test');
  const acceptedDoHandoffEnvelope = await readWorkflowHandoffProjection(projectRoot, decision.scope, 'do', 'test');
  const workOrderInputRefs = acceptedDoHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs;
  const profileRef: RuntimeRef = { kind: 'projection', ref: `${TEST_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${testCollaborationScopeKey(decision.scope)}:profile` };
  const workOrder = testRequired && !blocked ? buildTestStageWorkOrder(decision.scope, profileRef, workOrderInputRefs, generatedAt) : null;
  const registeredCollaborationContracts = await registerStageCollaborationContracts(projectRoot, context.rawBranch, 'test', workOrder, input.collaborationContractRefs, generatedAt);
  const validatedCollaborationContract = latestValidatedStageCollaborationContract(registeredCollaborationContracts);
  const collaborationContractRef = validatedCollaborationContract ? runtimeRefForStageCollaborationContract(validatedCollaborationContract) : null;
  const registeredArtifacts = await registerBranchStageArtifacts(projectRoot, context.rawBranch, 'test', input.artifactRefs, Boolean(workOrder), run.runId, generatedAt);
  const artifactRefs = registeredArtifacts.map(runtimeRefForStageArtifact);
  const lifecycleRiskProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${LIFECYCLE_RISK_DECISION_PROJECTION_TYPE}:${lifecycleRiskDecisionScopeKey(decision.scope)}`
  };
  const adjudicationProjectionRef = testAdjudicationProjectionRef(decision.scope);
  const testAcceptance = await validateAcceptedTestArtifact(projectRoot, {
    partition: context.partition,
    required: testRequired,
    blocked,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedDoHandoff: acceptedDoHandoffEnvelope?.payload ?? null
  });
  const health: StageCollaborationHealth = testAcceptance.testAcceptanceStatus === 'accepted'
    ? 'ready_for_goal_verify'
    : !testRequired
      ? 'no-op'
      : blocked
        ? 'blocked'
        : 'rejected';
  const outputRefs = [testAcceptance.acceptedTestEvidenceRef, adjudicationProjectionRef, collaborationContractRef, ...artifactRefs].filter((ref): ref is RuntimeRef => ref !== null);
  const stageRun = buildTestClosureStageRun(decision.scope, run.runId, workOrder, health, {
    outputRefs,
    decisionRefs: [lifecycleRiskProjectionRef, adjudicationProjectionRef],
    inputRefs: acceptedDoHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs,
    generatedAt,
    rejectionReason: testAcceptance.rejectionIssue?.explanation ?? null
  });
  const stageRunProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${STAGE_RUN_PROJECTION_TYPE}:${stageRunScopeKey(stageRun.scope, stageRun.stage)}`
  };
  const handoff = testAcceptance.testAcceptanceStatus === 'accepted'
    ? buildTestWorkflowHandoff(decision.scope, decision, {
      outputRefs,
      requiredInputRefs: testAcceptance.acceptedTestEvidenceRef ? [testAcceptance.acceptedTestEvidenceRef] : [],
      evidenceRefs: artifactRefs,
      riskDecisionRef: lifecycleRiskProjectionRef,
      generatedAt
    })
    : null;
  const workflowHandoffProjectionRef: RuntimeRef | undefined = handoff
    ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(handoff.scope, handoff.fromStage, handoff.toStage)}` }
    : undefined;
  const rejection = testAcceptance.rejectionIssue
    ? buildStageRejection('test', decision.scope, null, testAcceptance.rejectionIssue.reasonCode, testAcceptance.rejectionIssue.explanation, testAcceptance.rejectionIssue.requiredNextAction, testAcceptance.rejectionIssue.fallbackRoute, generatedAt, true)
    : null;
  const closureRefs: TestCollaborationClosureRefs = {
    runRef,
    acceptedTestEvidenceRef: testAcceptance.acceptedTestEvidenceRef,
    testAcceptanceStatus: testAcceptance.testAcceptanceStatus,
    testEvidenceHash: testAcceptance.testEvidenceHash,
    acceptedDoHandoffRef: acceptedDoHandoffEnvelope ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(decision.scope, 'do', 'test')}` } : null,
    artifactRefs,
    collaborationContractRef,
    lifecycleRiskProjectionRef,
    adjudicationProjectionRef,
    stageRunProjectionRef,
    workflowHandoffProjectionRef,
    reasons: testAcceptance.reasons
  };
  const adjudication: TestCollaborationAdjudicationResult = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    adjudicationId: stableId('test-adjudication', decision.scope, health, generatedAt),
    stage: 'test',
    scope: decision.scope,
    health,
    stageDecision: {
      contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
      decisionId: stableId('test-stage-decision', decision.scope, run.runId, generatedAt),
      stage: 'test',
      scope: decision.scope,
      status: health === 'ready_for_goal_verify' ? 'completed' : health === 'no-op' ? 'skipped' : health === 'blocked' ? 'blocked' : 'rejected',
      health,
      acceptedDecisionRefs: outputRefs,
      advisoryRefs: [],
      capabilityRefs: artifactRefs.filter((ref) => ref.ref.includes('validation') || ref.ref.includes('capability')),
      blockingReasons: health === 'ready_for_goal_verify' || health === 'no-op' ? [] : testAcceptance.reasons,
      createdAt: generatedAt
    },
    handoffPacket: handoff,
    rejection,
    nextActions: buildStageRuntimeNextActions('test', decision.scope, generatedAt, health === 'ready_for_goal_verify' ? ['stage_ready', 'handoff_ready'] : rejection ? [rejectionReasonToNextActionReason(rejection.reasonCode)] : ['report_only']),
    closureRefs,
    createdAt: generatedAt
  };

  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordStageRunProjection(projectRoot, stageRun);
  if (handoff) {
    await recordWorkflowHandoffProjection(projectRoot, handoff);
  }
  const projection = await recordTestCollaborationAdjudicationProjection(projectRoot, adjudication);

  return {
    runId: run.runId,
    branch: context.rawBranch,
    workOrder,
    adjudication,
    projectionRef: { kind: 'projection', ref: `${projection.envelope.projectionType}:${projection.envelope.scopeKey}` },
    artifactRefs,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedTestEvidenceRef: testAcceptance.acceptedTestEvidenceRef
  };
}

export async function reconcileGoalVerifyCollaborationClosure(projectRoot: string, input: GoalVerifyCollaborationClosureInput): Promise<GoalVerifyCollaborationClosureResult> {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const context = await resolveSddContext(projectRoot, { branch: input.decision.scope.branch, branchSource: 'cli_option' });
  const decision: LifecycleRiskDecision = {
    ...input.decision,
    scope: { ...input.decision.scope, branch: context.rawBranch }
  };
  const run = await createRun(projectRoot, {
    runId: input.runId,
    branch: context.rawBranch,
    lifecycleDecision: runLifecycleDecisionRecord(decision)
  });
  const runRef: RuntimeRef = { kind: 'run', ref: run.runId };
  const goalVerifyRequired = decision.requiredStages.includes('goal-verify');
  const blocked = decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' || decision.blockedStages.includes('goal-verify');
  const acceptedTestHandoffEnvelope = await readWorkflowHandoffProjection(projectRoot, decision.scope, 'test', 'goal-verify');
  const workOrderInputRefs = acceptedTestHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs;
  const profileRef: RuntimeRef = { kind: 'projection', ref: `${GOAL_VERIFY_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${goalVerifyCollaborationScopeKey(decision.scope)}:profile` };
  const workOrder = goalVerifyRequired && !blocked ? buildGoalVerifyStageWorkOrder(decision.scope, profileRef, workOrderInputRefs, generatedAt) : null;
  const registeredCollaborationContracts = await registerStageCollaborationContracts(projectRoot, context.rawBranch, 'goal-verify', workOrder, input.collaborationContractRefs, generatedAt);
  const validatedCollaborationContract = latestValidatedStageCollaborationContract(registeredCollaborationContracts);
  const collaborationContractRef = validatedCollaborationContract ? runtimeRefForStageCollaborationContract(validatedCollaborationContract) : null;
  const registeredArtifacts = await registerBranchStageArtifacts(projectRoot, context.rawBranch, 'goal-verify', input.artifactRefs, Boolean(workOrder), run.runId, generatedAt);
  const artifactRefs = registeredArtifacts.map(runtimeRefForStageArtifact);
  const lifecycleRiskProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${LIFECYCLE_RISK_DECISION_PROJECTION_TYPE}:${lifecycleRiskDecisionScopeKey(decision.scope)}`
  };
  const adjudicationProjectionRef = goalVerifyAdjudicationProjectionRef(decision.scope);
  const goalVerifyAcceptance = await validateAcceptedGoalVerifyArtifact(projectRoot, {
    partition: context.partition,
    required: goalVerifyRequired,
    blocked,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedTestHandoff: acceptedTestHandoffEnvelope?.payload ?? null
  });
  const truthAlignmentObservation = goalVerifyAcceptance.truthAlignment;
  const truthAlignmentStatus = goalVerifyAcceptance.goalVerifyAcceptanceStatus === 'accepted'
    ? truthAlignmentObservation?.status ?? 'aligned'
    : 'blocked';
  const declaredTruthRefs = await collectTruthAlignmentDeclaredTruthRefs(projectRoot, context.rawBranch, acceptedTestHandoffEnvelope?.payload ?? null);
  const truthAlignmentProjection: TruthAlignmentProjection | null = goalVerifyRequired
    ? buildTruthAlignmentProjection(decision.scope, {
      acceptedGoalVerificationRef: goalVerifyAcceptance.acceptedGoalVerificationRef,
      declaredTruthRefs,
      artifactRefs,
      status: truthAlignmentStatus,
      ownerStage: truthAlignmentObservation?.ownerStage ?? null,
      semanticImpact: truthAlignmentObservation?.semanticImpact ?? (truthAlignmentStatus === 'aligned' ? 'none' : 'material'),
      staleRefs: truthAlignmentObservation?.staleRefs ?? [],
      invalidatesStages: truthAlignmentObservation?.invalidatesStages ?? (truthAlignmentStatus === 'aligned' ? [] : ['ship']),
      reasons: truthAlignmentObservation?.reasons.length ? truthAlignmentObservation.reasons : goalVerifyAcceptance.goalVerifyAcceptanceStatus === 'accepted'
        ? ['Accepted goal verification is structurally aligned with declared upstream truth refs.']
        : goalVerifyAcceptance.reasons,
      generatedAt
    })
    : null;
  const goalVerifyClosureReasons = truthAlignmentProjection?.status !== 'aligned' && truthAlignmentProjection?.reasons.length ? truthAlignmentProjection.reasons : goalVerifyAcceptance.reasons;
  const truthAlignmentProjectionRef: RuntimeRef | undefined = truthAlignmentProjection
    ? { kind: 'projection', ref: `${TRUTH_ALIGNMENT_PROJECTION_TYPE}:${truthAlignmentScopeKey({ branch: decision.scope.branch })}` }
    : undefined;
  const health: StageCollaborationHealth = goalVerifyAcceptance.goalVerifyAcceptanceStatus === 'accepted'
    ? truthAlignmentStatus === 'aligned' ? 'ready_for_ship' : 'blocked'
    : !goalVerifyRequired
      ? 'no-op'
      : blocked
        ? 'blocked'
        : 'rejected';
  const outputRefs = [goalVerifyAcceptance.acceptedGoalVerificationRef, truthAlignmentProjectionRef, adjudicationProjectionRef, collaborationContractRef, ...artifactRefs].filter((ref): ref is RuntimeRef => ref !== null && ref !== undefined);
  const stageRun = buildGoalVerifyClosureStageRun(decision.scope, run.runId, workOrder, health, {
    outputRefs,
    decisionRefs: [lifecycleRiskProjectionRef, adjudicationProjectionRef],
    inputRefs: acceptedTestHandoffEnvelope?.payload.requiredInputRefs ?? decision.inputRefs,
    generatedAt,
    rejectionReason: goalVerifyAcceptance.rejectionIssue?.explanation ?? null
  });
  const stageRunProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${STAGE_RUN_PROJECTION_TYPE}:${stageRunScopeKey(stageRun.scope, stageRun.stage)}`
  };
  const handoff: WorkflowHandoff | null = null;
  const workflowHandoffProjectionRef: RuntimeRef | undefined = undefined;
  const rejection = goalVerifyAcceptance.rejectionIssue
    ? buildStageRejection('goal-verify', decision.scope, null, goalVerifyAcceptance.rejectionIssue.reasonCode, goalVerifyAcceptance.rejectionIssue.explanation, goalVerifyAcceptance.rejectionIssue.requiredNextAction, goalVerifyAcceptance.rejectionIssue.fallbackRoute, generatedAt, true)
    : null;
  const closureRefs: GoalVerifyCollaborationClosureRefs = {
    runRef,
    acceptedGoalVerificationRef: goalVerifyAcceptance.acceptedGoalVerificationRef,
    goalVerifyAcceptanceStatus: goalVerifyAcceptance.goalVerifyAcceptanceStatus,
    goalVerificationHash: goalVerifyAcceptance.goalVerificationHash,
    acceptedTestHandoffRef: acceptedTestHandoffEnvelope ? { kind: 'projection', ref: `${WORKFLOW_HANDOFF_PROJECTION_TYPE}:${workflowHandoffScopeKey(decision.scope, 'test', 'goal-verify')}` } : null,
    artifactRefs,
    collaborationContractRef,
    lifecycleRiskProjectionRef,
    adjudicationProjectionRef,
    stageRunProjectionRef,
    workflowHandoffProjectionRef,
    truthAlignmentProjectionRef,
    reasons: goalVerifyClosureReasons
  };
  const adjudication: GoalVerifyCollaborationAdjudicationResult = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    adjudicationId: stableId('goal-verify-adjudication', decision.scope, health, generatedAt),
    stage: 'goal-verify',
    scope: decision.scope,
    health,
    stageDecision: {
      contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
      decisionId: stableId('goal-verify-stage-decision', decision.scope, run.runId, generatedAt),
      stage: 'goal-verify',
      scope: decision.scope,
      status: health === 'ready_for_ship' ? 'completed' : health === 'no-op' ? 'skipped' : health === 'blocked' ? 'blocked' : 'rejected',
      health,
      acceptedDecisionRefs: outputRefs,
      advisoryRefs: [],
      capabilityRefs: artifactRefs.filter((ref) => ref.ref.includes('goal-verification') || ref.ref.includes('capability')),
      blockingReasons: health === 'ready_for_ship' || health === 'no-op' ? [] : goalVerifyClosureReasons,
      createdAt: generatedAt
    },
    handoffPacket: handoff,
    rejection,
    nextActions: buildStageRuntimeNextActions('goal-verify', decision.scope, generatedAt, health === 'ready_for_ship' ? ['stage_ready'] : rejection ? [rejectionReasonToNextActionReason(rejection.reasonCode)] : ['report_only']),
    closureRefs,
    createdAt: generatedAt
  };

  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordStageRunProjection(projectRoot, stageRun);
  if (truthAlignmentProjection) {
    await recordTruthAlignmentProjection(projectRoot, truthAlignmentProjection);
  }
  const projection = await recordGoalVerifyCollaborationAdjudicationProjection(projectRoot, adjudication);

  return {
    runId: run.runId,
    branch: context.rawBranch,
    workOrder,
    adjudication,
    projectionRef: { kind: 'projection', ref: `${projection.envelope.projectionType}:${projection.envelope.scopeKey}` },
    artifactRefs,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedGoalVerificationRef: goalVerifyAcceptance.acceptedGoalVerificationRef
  };
}


export async function reconcileShipCollaborationClosure(projectRoot: string, input: ShipCollaborationClosureInput): Promise<ShipCollaborationClosureResult> {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const context = await resolveSddContext(projectRoot, { branch: input.decision.scope.branch, branchSource: 'cli_option' });
  const decision: LifecycleRiskDecision = {
    ...input.decision,
    scope: { ...input.decision.scope, branch: context.rawBranch }
  };
  const run = await createRun(projectRoot, {
    runId: input.runId,
    branch: context.rawBranch,
    lifecycleDecision: runLifecycleDecisionRecord(decision)
  });
  const runRef: RuntimeRef = { kind: 'run', ref: run.runId };
  const shipRequired = decision.requiredStages.includes('ship');
  const openShipBlockers = shipBlockerCount(decision);
  const blockedReason = openShipBlockers > 0
    ? 'Lifecycle risk decision has open ship blockers.'
    : 'Lifecycle risk decision blocks ship closure.';
  const blocked = decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' || decision.blockedStages.includes('ship') || openShipBlockers > 0;
  const truthAlignmentEnvelope = await readTruthAlignmentProjection(projectRoot, decision.scope);
  const workOrderInputRefs = truthAlignmentEnvelope?.payload.acceptedRealityRefs ?? decision.inputRefs;
  const profileRef: RuntimeRef = { kind: 'projection', ref: `${SHIP_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${shipCollaborationScopeKey(decision.scope)}:profile` };
  const workOrder = shipRequired && !blocked ? buildShipStageWorkOrder(decision.scope, profileRef, workOrderInputRefs, generatedAt) : null;
  const registeredCollaborationContracts = await registerStageCollaborationContracts(projectRoot, context.rawBranch, 'ship', workOrder, input.collaborationContractRefs, generatedAt);
  const validatedCollaborationContract = latestValidatedStageCollaborationContract(registeredCollaborationContracts);
  const collaborationContractRef = validatedCollaborationContract ? runtimeRefForStageCollaborationContract(validatedCollaborationContract) : null;
  const registeredArtifacts = await registerBranchStageArtifacts(projectRoot, context.rawBranch, 'ship', input.artifactRefs, Boolean(workOrder), run.runId, generatedAt);
  const artifactRefs = registeredArtifacts.map(runtimeRefForStageArtifact);
  const lifecycleRiskProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${LIFECYCLE_RISK_DECISION_PROJECTION_TYPE}:${lifecycleRiskDecisionScopeKey(decision.scope)}`
  };
  const adjudicationProjectionRef = shipAdjudicationProjectionRef(decision.scope);
  const shipReadiness = await validateAcceptedShipReadinessArtifact(projectRoot, {
    partition: context.partition,
    required: shipRequired,
    blocked,
    blockedReason,
    registeredArtifacts,
    registeredCollaborationContracts,
    truthAlignment: truthAlignmentEnvelope?.payload ?? null
  });
  const health: StageCollaborationHealth = shipReadiness.shipReadinessStatus === 'accepted'
    ? 'ship_ready'
    : !shipRequired
      ? 'no-op'
      : blocked
        ? 'blocked'
        : 'rejected';
  const truthAlignmentProjectionRef: RuntimeRef | null = truthAlignmentEnvelope ? { kind: 'projection', ref: `${TRUTH_ALIGNMENT_PROJECTION_TYPE}:${truthAlignmentScopeKey({ branch: decision.scope.branch })}` } : null;
  const outputRefs = [shipReadiness.acceptedShipReadinessRef, shipReadiness.releaseDocumentRef, truthAlignmentProjectionRef, adjudicationProjectionRef, collaborationContractRef, ...artifactRefs].filter((ref): ref is RuntimeRef => ref !== null);
  const stageRun = buildShipClosureStageRun(decision.scope, run.runId, workOrder, health, {
    outputRefs,
    decisionRefs: [lifecycleRiskProjectionRef, adjudicationProjectionRef],
    inputRefs: truthAlignmentEnvelope?.payload.acceptedRealityRefs ?? decision.inputRefs,
    generatedAt,
    rejectionReason: shipReadiness.rejectionIssue?.explanation ?? null
  });
  const stageRunProjectionRef: RuntimeRef = {
    kind: 'projection',
    ref: `${STAGE_RUN_PROJECTION_TYPE}:${stageRunScopeKey(stageRun.scope, stageRun.stage)}`
  };
  const rejection = shipReadiness.rejectionIssue
    ? buildStageRejection('ship', decision.scope, null, shipReadiness.rejectionIssue.reasonCode, shipReadiness.rejectionIssue.explanation, shipReadiness.rejectionIssue.requiredNextAction, shipReadiness.rejectionIssue.fallbackRoute, generatedAt, true)
    : null;
  const closureRefs: ShipCollaborationClosureRefs = {
    runRef,
    acceptedShipReadinessRef: shipReadiness.acceptedShipReadinessRef,
    shipReadinessStatus: shipReadiness.shipReadinessStatus,
    shipReadinessHash: shipReadiness.shipReadinessHash,
    releaseDocumentRef: shipReadiness.releaseDocumentRef,
    truthAlignmentProjectionRef,
    artifactRefs,
    collaborationContractRef,
    lifecycleRiskProjectionRef,
    adjudicationProjectionRef,
    stageRunProjectionRef,
    reasons: shipReadiness.reasons
  };
  const adjudication: ShipCollaborationAdjudicationResult = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    adjudicationId: stableId('ship-adjudication', decision.scope, health, generatedAt),
    stage: 'ship',
    scope: decision.scope,
    health,
    stageDecision: {
      contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
      decisionId: stableId('ship-stage-decision', decision.scope, run.runId, generatedAt),
      stage: 'ship',
      scope: decision.scope,
      status: health === 'ship_ready' ? 'completed' : health === 'no-op' ? 'skipped' : health === 'blocked' ? 'blocked' : 'rejected',
      health,
      acceptedDecisionRefs: outputRefs,
      advisoryRefs: [],
      capabilityRefs: artifactRefs.filter((ref) => ref.ref.includes('ship') || ref.ref.includes('release') || ref.ref.includes('capability')),
      blockingReasons: health === 'ship_ready' || health === 'no-op' ? [] : shipReadiness.reasons,
      createdAt: generatedAt
    },
    handoffPacket: null,
    rejection,
    nextActions: buildStageRuntimeNextActions('ship', decision.scope, generatedAt, health === 'ship_ready' ? ['stage_ready'] : rejection ? [rejectionReasonToNextActionReason(rejection.reasonCode)] : ['report_only']),
    closureRefs,
    createdAt: generatedAt
  };

  await recordLifecycleRiskDecisionProjection(projectRoot, decision);
  await recordStageRunProjection(projectRoot, stageRun);
  const projection = await recordShipCollaborationAdjudicationProjection(projectRoot, adjudication);

  return {
    runId: run.runId,
    branch: context.rawBranch,
    workOrder,
    adjudication,
    projectionRef: { kind: 'projection', ref: `${projection.envelope.projectionType}:${projection.envelope.scopeKey}` },
    artifactRefs,
    registeredArtifacts,
    registeredCollaborationContracts,
    acceptedShipReadinessRef: shipReadiness.acceptedShipReadinessRef,
    releaseDocumentRef: shipReadiness.releaseDocumentRef
  };
}

type StageChainAdjudicationResult = RuntimeAdjudicationResult
  | PlanCollaborationAdjudicationResult
  | TasksCollaborationAdjudicationResult
  | VerifiesCollaborationAdjudicationResult
  | DoCollaborationAdjudicationResult
  | TestCollaborationAdjudicationResult
  | GoalVerifyCollaborationAdjudicationResult
  | ShipCollaborationAdjudicationResult;

const FULL_STAGE_CHAIN: Array<{ stage: SddStage; expectedHealth: StageCollaborationHealth; projectionType: string }> = [
  { stage: 'spec', expectedHealth: 'ready_for_plan', projectionType: SPEC_COLLABORATION_ADJUDICATION_PROJECTION_TYPE },
  { stage: 'plan', expectedHealth: 'ready_for_tasks', projectionType: PLAN_COLLABORATION_ADJUDICATION_PROJECTION_TYPE },
  { stage: 'tasks', expectedHealth: 'ready_for_verifies', projectionType: TASKS_COLLABORATION_ADJUDICATION_PROJECTION_TYPE },
  { stage: 'verifies', expectedHealth: 'ready_for_do', projectionType: VERIFIES_COLLABORATION_ADJUDICATION_PROJECTION_TYPE },
  { stage: 'do', expectedHealth: 'ready_for_test', projectionType: DO_COLLABORATION_ADJUDICATION_PROJECTION_TYPE },
  { stage: 'test', expectedHealth: 'ready_for_goal_verify', projectionType: TEST_COLLABORATION_ADJUDICATION_PROJECTION_TYPE },
  { stage: 'goal-verify', expectedHealth: 'ready_for_ship', projectionType: GOAL_VERIFY_COLLABORATION_ADJUDICATION_PROJECTION_TYPE },
  { stage: 'ship', expectedHealth: 'ship_ready', projectionType: SHIP_COLLABORATION_ADJUDICATION_PROJECTION_TYPE }
];

export async function inspectFullStageChain(projectRoot: string, branch: string): Promise<FullStageChainDiagnostic> {
  const projections = await listRuntimeProjections(projectRoot, FULL_STAGE_CHAIN.map((item) => item.projectionType));
  const envelopes = projections
    .map((projection) => projection.payload as RuntimeProjectionEnvelope<StageChainAdjudicationResult>)
    .filter((envelope) => envelope?.payload?.scope?.branch === branch);
  const stages = FULL_STAGE_CHAIN.map((item) => fullStageChainStage(item, latestStageChainEnvelope(envelopes, item.projectionType, item.stage)));
  const completedStages = stages.filter((stage) => stage.status === 'completed' && stage.health === stage.expectedHealth).length;
  const validatedCollaborationContracts = stages.filter((stage) => stage.collaborationContractStatus === 'validated').length;
  const handoffs = stages.filter((stage) => stage.handoffProjectionRef !== null).length;
  const status = fullStageChainStatus(stages);
  return {
    contract: 'sdd-full-stage-chain-diagnostic-v1',
    branch,
    status,
    stages,
    projectionCounts: {
      adjudications: stages.filter((stage) => stage.projectionRef !== null).length,
      completedStages,
      validatedCollaborationContracts,
      handoffs
    },
    finalHealth: fullStageChainFinalHealth(stages),
    reasons: fullStageChainReasons(status, stages)
  };
}

async function collectTruthAlignmentDeclaredTruthRefs(projectRoot: string, branch: string, testHandoff: WorkflowHandoff | null): Promise<RuntimeRef[]> {
  const projectionTypes = FULL_STAGE_CHAIN
    .filter((item) => item.stage !== 'goal-verify' && item.stage !== 'ship')
    .map((item) => item.projectionType);
  const projections = await listRuntimeProjections(projectRoot, projectionTypes);
  const envelopes = projections
    .map((projection) => projection.payload as RuntimeProjectionEnvelope<StageChainAdjudicationResult>)
    .filter((envelope) => envelope?.payload?.scope?.branch === branch);
  const acceptedRefs = FULL_STAGE_CHAIN
    .filter((item) => item.stage !== 'goal-verify' && item.stage !== 'ship')
    .map((item) => latestStageChainEnvelope(envelopes, item.projectionType, item.stage))
    .map((envelope) => envelope ? acceptedRefFromAdjudication(envelope.payload.stage, envelope.payload) : null)
    .filter((ref): ref is RuntimeRef => ref !== null);
  return uniqueRuntimeRefs([...acceptedRefs, ...(testHandoff?.requiredInputRefs ?? [])]);
}

function latestStageChainEnvelope(envelopes: Array<RuntimeProjectionEnvelope<StageChainAdjudicationResult>>, projectionType: string, stage: SddStage): RuntimeProjectionEnvelope<StageChainAdjudicationResult> | null {
  return envelopes
    .filter((envelope) => envelope.projectionType === projectionType && envelope.payload.stage === stage)
    .sort((left, right) => right.generatedAt.localeCompare(left.generatedAt))[0] ?? null;
}

function fullStageChainStage(item: { stage: SddStage; expectedHealth: StageCollaborationHealth; projectionType: string }, envelope: RuntimeProjectionEnvelope<StageChainAdjudicationResult> | null): FullStageChainStageDiagnostic {
  const adjudication = envelope?.payload ?? null;
  const closureRefs = (adjudication?.closureRefs ?? {}) as Record<string, unknown>;
  const collaborationContractRef = runtimeRefValue(closureRefs.collaborationContractRef);
  const handoff = adjudication?.handoffPacket ? {
    fromStage: adjudication.handoffPacket.fromStage,
    toStage: adjudication.handoffPacket.toStage,
    status: adjudication.handoffPacket.status
  } : null;
  const acceptedRef = adjudication ? acceptedRefFromAdjudication(item.stage, adjudication) : null;
  return {
    stage: item.stage,
    expectedHealth: item.expectedHealth,
    projectionType: item.projectionType,
    projectionRef: envelope ? { kind: 'projection', ref: `${envelope.projectionType}:${envelope.scopeKey}` } : null,
    health: adjudication?.health ?? null,
    status: adjudication?.stageDecision?.status ?? null,
    acceptedRef,
    acceptedHash: acceptedRef?.hash ?? null,
    collaborationContractRef,
    collaborationContractStatus: collaborationContractRef ? 'validated' : 'missing',
    handoff,
    handoffProjectionRef: runtimeRefValue(closureRefs.workflowHandoffProjectionRef),
    reasons: Array.isArray(closureRefs.reasons) ? closureRefs.reasons.filter((reason): reason is string => typeof reason === 'string') : adjudication?.rejection ? [adjudication.rejection.explanation] : []
  };
}

function acceptedRefFromAdjudication(stage: SddStage, adjudication: StageChainAdjudicationResult): RuntimeRef | null {
  const closureRefs = (adjudication.closureRefs ?? {}) as Record<string, unknown>;
  const keyByStage: Record<SddStage, string> = {
    spec: 'acceptedSpecRef',
    plan: 'acceptedPlanRef',
    tasks: 'acceptedTasksRef',
    verifies: 'acceptedVerifyRef',
    do: 'acceptedImplementationRef',
    test: 'acceptedTestEvidenceRef',
    'goal-verify': 'acceptedGoalVerificationRef',
    ship: 'acceptedShipReadinessRef'
  };
  return runtimeRefValue(closureRefs[keyByStage[stage]]) ?? adjudication.stageDecision?.acceptedDecisionRefs[0] ?? null;
}

function runtimeRefValue(value: unknown): RuntimeRef | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const candidate = value as Partial<RuntimeRef>;
  if (typeof candidate.kind !== 'string' || typeof candidate.ref !== 'string') {
    return null;
  }
  return {
    kind: candidate.kind as RuntimeRef['kind'],
    ref: candidate.ref,
    hash: typeof candidate.hash === 'string' ? candidate.hash : undefined
  };
}

function fullStageChainFinalHealth(stages: FullStageChainStageDiagnostic[]): StageCollaborationHealth | null {
  return [...stages]
    .reverse()
    .find((stage) => stage.status === 'completed' && stage.health === stage.expectedHealth)?.health ?? null;
}

function fullStageChainStatus(stages: FullStageChainStageDiagnostic[]): FullStageChainDiagnosticStatus {
  if (stages.every((stage) => stage.projectionRef === null)) {
    return 'missing';
  }
  if (stages.some((stage) => stage.status === 'rejected' || stage.health === 'rejected')) {
    return 'rejected';
  }
  if (stages.some((stage) => stage.status === 'blocked' || stage.health === 'blocked')) {
    return 'blocked';
  }
  if (stages.every((stage) => stage.status === 'completed' && stage.health === stage.expectedHealth && stage.collaborationContractStatus === 'validated')) {
    return 'ready';
  }
  return 'partial';
}

function fullStageChainReasons(status: FullStageChainDiagnosticStatus, stages: FullStageChainStageDiagnostic[]): string[] {
  if (status === 'missing') {
    return ['No Phase 9 stage collaboration adjudication projections found.'];
  }
  if (status === 'ready') {
    return ['Active Phase 9 stage chain is closed through ship_ready with validated collaboration contracts.'];
  }
  return stages
    .filter((stage) => stage.status !== 'completed' || stage.health !== stage.expectedHealth || stage.collaborationContractStatus !== 'validated')
    .map((stage) => `${stage.stage} is ${stage.health ?? 'missing'}; expected ${stage.expectedHealth}; collaboration_contract=${stage.collaborationContractStatus}.`);
}

export async function inspectSpecCollaborationHealth(projectRoot: string, branch: string): Promise<SpecCollaborationHealthDiagnostic> {
  const projections = await listRuntimeProjections(projectRoot, [SPEC_COLLABORATION_ADJUDICATION_PROJECTION_TYPE]);
  const envelopes = projections
    .map((projection) => projection.payload as RuntimeProjectionEnvelope<RuntimeAdjudicationResult>)
    .filter((envelope) => envelope?.payload?.scope?.branch === branch);
  const latest = envelopes[0]?.payload ?? null;
  if (!latest) {
    return {
      status: 'missing',
      branch,
      latest: null,
      projectionCount: envelopes.length,
      latestClarificationGateId: null,
      latestHandoffId: null,
      latestRejectionReason: null,
      reasons: ['No spec collaboration adjudication projection found.']
    };
  }
  if (latest.contract !== STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION) {
    return {
      status: 'incompatible',
      branch,
      latest,
      projectionCount: envelopes.length,
      latestClarificationGateId: latest.clarificationGate?.gateId ?? null,
      latestHandoffId: latest.handoffPacket?.handoffId ?? null,
      latestRejectionReason: latest.rejection?.reasonCode ?? null,
      reasons: ['Latest spec collaboration projection has an incompatible contract.']
    };
  }
  return {
    status: latest.health,
    branch,
    latest,
    projectionCount: envelopes.length,
    latestClarificationGateId: latest.clarificationGate?.gateId ?? null,
    latestHandoffId: latest.handoffPacket?.handoffId ?? null,
    latestRejectionReason: latest.rejection?.reasonCode ?? null,
    reasons: specCollaborationDiagnosticReasons(latest)
  };
}

export function adjudicateSpecStageClosureRequest(input: StageClosureAdjudicationInput): RuntimeAdjudicationResult {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  if (input.profile.intensity === 'blocked') {
    return rejected(input, 'blocked_lifecycle', 'Lifecycle risk decision blocks spec collaboration.', 'Resolve lifecycle blockers before retrying spec collaboration.', 'runtime-blocked', generatedAt, false);
  }
  if (!input.profile.required) {
    return noOpResult(input.profile, generatedAt);
  }
  const closureIssue = validateStageClosureRequest(input);
  if (closureIssue) {
    return rejected(input, closureIssue.reasonCode, closureIssue.explanation, closureIssue.requiredNextAction, closureIssue.fallbackRoute, generatedAt, closureIssue.retryAllowed);
  }
  const closureRequest = input.closureRequest!;
  const acceptedItems = closureRequest.candidate?.acceptedItems ?? [];
  const blockingItems = acceptedItems.filter((item) => item.kind === 'blocking_ambiguity' || closureRequest.unresolvedAmbiguityIds.includes(item.id));
  if (blockingItems.length > 0 && (input.answerRefs ?? []).length === 0) {
    const clarificationGate: ClarificationGate = {
      contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
      gateId: stableId('spec-clarification', input.profile.scope, closureRequest.closureRequestId, generatedAt),
      stage: 'spec',
      scope: input.profile.scope,
      status: 'needs_clarification',
      questions: blockingItems.map((item) => item.summary),
      blockingItemIds: blockingItems.map((item) => item.id),
      requiredResponder: 'user',
      createdAt: generatedAt,
      answerRefs: []
    };
    return baseResult(input.profile, generatedAt, {
      health: 'needs_clarification',
      acceptedItemIds: acceptedItems.filter((item) => item.kind !== 'blocking_ambiguity').map((item) => item.id),
      clarificationGate,
      nextActions: buildRuntimeNextActions(input.profile, generatedAt, ['unresolved_ambiguity'])
    });
  }

  const acceptedItemIds = acceptedItems.map((item) => item.id);
  const decisionRecord = buildSpecDecisionRecord(input.profile, closureRequest, input.answerRefs ?? [], acceptedItemIds, generatedAt);
  const stageDecision = buildStageRuntimeDecision(input.profile, closureRequest, decisionRecord, generatedAt);
  const handoffPacket = buildStageHandoffPacket(input.profile, closureRequest, decisionRecord, generatedAt);
  return baseResult(input.profile, generatedAt, {
    health: 'ready_for_plan',
    acceptedItemIds,
    specDecisionRecord: decisionRecord,
    stageDecision,
    handoffPacket,
    nextActions: buildRuntimeNextActions(input.profile, generatedAt, ['stage_ready', 'handoff_ready'])
  });
}

function specIntensity(decision: LifecycleRiskDecision, required: boolean): StageCollaborationIntensity {
  if (decision.profile === 'blocked' || decision.blockedStages.includes('spec')) {
    return 'blocked';
  }
  if (!required || decision.profile === 'direct') {
    return 'noop';
  }
  if (decision.profile === 'compact') {
    return 'lightweight';
  }
  if (decision.profile === 'research') {
    return 'scout-first';
  }
  return 'team-required';
}

function specProfileReasons(decision: LifecycleRiskDecision, required: boolean, intensity: StageCollaborationIntensity): string[] {
  if (intensity === 'blocked') {
    return ['Lifecycle risk decision blocks spec collaboration.', ...decision.reasons];
  }
  if (!required) {
    return ['Spec stage is not required by lifecycle risk decision.', ...decision.reasons];
  }
  if (intensity === 'scout-first') {
    return ['Research profile requires spec-stage uncertainty discovery before plan handoff.', ...decision.reasons];
  }
  if (intensity === 'team-required') {
    return ['Full lifecycle requires runtime-adjudicated spec collaboration before plan handoff.', ...decision.reasons];
  }
  return ['Spec collaboration can remain lightweight for this lifecycle decision.', ...decision.reasons];
}

function specMemberAgents(intensity: StageCollaborationIntensity): SpecStageAgentId[] {
  if (intensity === 'noop' || intensity === 'blocked') {
    return [];
  }
  if (intensity === 'lightweight') {
    return [SPEC_STAGE_DRAFTER_AGENT, SPEC_STAGE_REVIEW_AGENT];
  }
  return [SPEC_STAGE_SCOUT_AGENT, SPEC_STAGE_DRAFTER_AGENT, SPEC_STAGE_REVIEW_AGENT];
}

function specRequiredCapabilities(intensity: StageCollaborationIntensity): SpecStageCapabilityDomain[] {
  if (intensity === 'noop' || intensity === 'blocked') {
    return [];
  }
  if (intensity === 'lightweight') {
    return ['norm_discovery'];
  }
  return SPEC_STAGE_REQUIRED_CAPABILITIES;
}

function specOptionalCapabilities(intensity: StageCollaborationIntensity): SpecStageCapabilityDomain[] {
  if (intensity === 'noop' || intensity === 'blocked') {
    return [];
  }
  if (intensity === 'lightweight') {
    return ['uncertainty_resolution', 'context_curation'];
  }
  return SPEC_STAGE_OPTIONAL_CAPABILITIES;
}

function specMaterialPackIds(intensity: StageCollaborationIntensity): string[] {
  if (intensity === 'noop' || intensity === 'blocked') {
    return [];
  }
  if (intensity === 'lightweight') {
    return ['project-norms', 'uncertainty-map'];
  }
  return [...SPEC_STAGE_MATERIAL_PACKS];
}

function specCollaborationPlan(intensity: StageCollaborationIntensity): SpecStageCollaborationPlan {
  if (intensity === 'noop' || intensity === 'blocked') {
    return { topology: 'none', participants: [], maxParallelism: 0, fanIn: 'runtime_adjudication' };
  }
  const requiredCapabilities = specRequiredCapabilities(intensity);
  const optionalCapabilities = specOptionalCapabilities(intensity);
  const materialPackIds = specMaterialPackIds(intensity);
  const participants: SpecStageCollaborationParticipant[] = [
    { id: SPEC_STAGE_MANAGER, kind: 'agent', role: 'spec-stage-manager', required: true, capabilityDomain: 'uncertainty_resolution', parallelGroup: null },
    ...specMemberAgents(intensity).map((agent) => ({
      id: agent,
      kind: 'subagent' as const,
      role: agent === SPEC_STAGE_SCOUT_AGENT ? 'bounded-context-scout' : agent === SPEC_STAGE_DRAFTER_AGENT ? 'spec-document-candidate-author' : 'spec-document-reviewer',
      required: true,
      capabilityDomain: agent === SPEC_STAGE_SCOUT_AGENT ? 'context_curation' as const : agent === SPEC_STAGE_DRAFTER_AGENT ? 'norm_discovery' as const : 'uncertainty_resolution' as const,
      parallelGroup: agent === SPEC_STAGE_SCOUT_AGENT ? 'discovery' : agent === SPEC_STAGE_DRAFTER_AGENT ? 'authoring' : 'review'
    })),
    ...requiredCapabilities.map((capability) => ({ id: `cap.${capability}`, kind: 'skill' as const, role: 'required-capability-review', required: true, capabilityDomain: capability, parallelGroup: 'capability-review' })),
    ...optionalCapabilities.map((capability) => ({ id: `cap.${capability}`, kind: 'skill' as const, role: 'optional-capability-review', required: false, capabilityDomain: capability, parallelGroup: 'capability-review' })),
    ...materialPackIds.map((packId) => ({ id: packId, kind: 'material-pack' as const, role: 'capability-material', required: false, parallelGroup: 'material-pack' }))
  ];
  const topology: SpecStageCollaborationTopology = intensity === 'lightweight' ? 'team-lite' : intensity === 'scout-first' ? 'parallel-research' : 'team-required';
  return { topology, participants, maxParallelism: topology === 'team-lite' ? 2 : 4, fanIn: 'runtime_adjudication' };
}

function validateStageClosureRequest(input: StageClosureAdjudicationInput): { reasonCode: RuntimeProposalRejectionReason; explanation: string; requiredNextAction: string; fallbackRoute: RuntimeProposalRejection['fallbackRoute']; retryAllowed: boolean } | null {
  const request = input.closureRequest;
  if (!request) {
    return { reasonCode: 'invalid_proposal', explanation: 'Spec stage closure requires a StageClosureRequest from spec-manager.', requiredNextAction: 'Submit spec-manager closure request with candidate, review, and evidence refs.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  if (request.stage !== 'spec') {
    return { reasonCode: 'unsupported_stage', explanation: `Spec runtime cannot close ${request.stage} closure requests.`, requiredNextAction: 'Route the closure request to the matching stage runtime.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  if (request.authorityAttempts.length > 0) {
    return { reasonCode: 'authority_violation', explanation: `Spec stage closure attempted workflow authority: ${request.authorityAttempts.join(', ')}.`, requiredNextAction: 'Remove workflow-authority attempts from manager and agent-team outputs.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  if (!request.candidate || !request.candidateRef) {
    return { reasonCode: 'invalid_proposal', explanation: 'Spec stage closure is missing SpecDocumentCandidate.', requiredNextAction: 'Ask spec-drafter to produce a candidate and submit its ref.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  if (request.candidate.stage !== 'spec') {
    return { reasonCode: 'unsupported_stage', explanation: `Spec runtime cannot close ${request.candidate.stage} candidates.`, requiredNextAction: 'Route the candidate to the matching stage runtime.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  if (request.candidate.inputRefs.length === 0) {
    return { reasonCode: 'missing_refs', explanation: 'SpecDocumentCandidate has no input refs.', requiredNextAction: 'Attach spec request, document, or runtime projection refs before closure.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  const unsupported = request.candidate.acceptedItems.find((item) => !input.profile.allowedProposalKinds.includes(item.kind));
  if (unsupported) {
    return { reasonCode: 'invalid_proposal', explanation: `Spec candidate item ${unsupported.id} uses unsupported kind ${unsupported.kind}.`, requiredNextAction: 'Submit only allowed spec candidate item kinds for this profile.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  const missingItemRef = request.candidate.acceptedItems.find((item) => item.refs.length === 0);
  if (missingItemRef) {
    return { reasonCode: 'missing_refs', explanation: `Spec candidate item ${missingItemRef.id} has no refs.`, requiredNextAction: 'Attach source refs to every candidate item.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  if (request.reviewRefs.length === 0 || request.reviewResults.length === 0) {
    return { reasonCode: 'missing_required_review', explanation: 'Spec stage closure is missing spec-reviewer review evidence.', requiredNextAction: 'Ask spec-reviewer to review the candidate before closure.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  const approvedReview = request.reviewResults.find((review) => review.reviewer === SPEC_STAGE_REVIEW_AGENT && review.verdict === 'approved');
  if (!approvedReview && request.unresolvedAmbiguityIds.length === 0) {
    return { reasonCode: 'missing_required_review', explanation: 'Spec stage closure has no approved spec-reviewer result.', requiredNextAction: 'Resolve review findings or submit approved spec-reviewer evidence.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  if (request.evidenceRefs.length === 0) {
    return { reasonCode: 'missing_refs', explanation: 'Spec stage closure has no evidence refs.', requiredNextAction: 'Attach work order, candidate, review, and source evidence refs.', fallbackRoute: 'revise-proposal', retryAllowed: true };
  }
  return null;
}

function noOpResult(profile: StageCollaborationProfile, generatedAt: string): RuntimeAdjudicationResult {
  const decisionRecord: SpecDecisionRecord = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    decisionId: stableId('spec-decision', profile.scope, 'noop', generatedAt),
    stage: 'spec',
    scope: profile.scope,
    source: 'runtime-noop',
    acceptedItemIds: [],
    answerRefs: [],
    decisionRefs: profile.inputRefs,
    mustNotAssume: [],
    createdAt: generatedAt
  };
  const stageDecision: StageRuntimeDecision = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    decisionId: stableId('spec-stage-decision', profile.scope, 'noop', generatedAt),
    stage: 'spec',
    scope: profile.scope,
    status: 'skipped',
    health: 'no-op',
    acceptedDecisionRefs: decisionRecord.decisionRefs,
    advisoryRefs: [],
    capabilityRefs: [],
    blockingReasons: [],
    createdAt: generatedAt
  };
  return baseResult(profile, generatedAt, { health: 'no-op', specDecisionRecord: decisionRecord, stageDecision });
}

function buildSpecDecisionRecord(profile: StageCollaborationProfile, closureRequest: StageClosureRequest, answerRefs: RuntimeRef[], acceptedItemIds: string[], generatedAt: string): SpecDecisionRecord {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    decisionId: stableId('spec-decision', profile.scope, closureRequest.closureRequestId, generatedAt),
    stage: 'spec',
    scope: profile.scope,
    source: answerRefs.length > 0 ? 'clarification-answer' : 'stage-closure-request',
    acceptedItemIds,
    answerRefs,
    decisionRefs: closureDecisionRefs(closureRequest, answerRefs),
    mustNotAssume: closureRequest.candidate?.acceptedItems.filter((item) => item.kind === 'blocking_ambiguity').map((item) => item.summary) ?? [],
    createdAt: generatedAt
  };
}

function buildStageRuntimeDecision(profile: StageCollaborationProfile, closureRequest: StageClosureRequest, decisionRecord: SpecDecisionRecord, generatedAt: string): StageRuntimeDecision {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    decisionId: stableId('spec-stage-decision', profile.scope, closureRequest.closureRequestId, generatedAt),
    stage: 'spec',
    scope: profile.scope,
    status: 'completed',
    health: 'ready_for_plan',
    acceptedDecisionRefs: decisionRecord.decisionRefs,
    advisoryRefs: refsByCandidateKind(closureRequest, 'advisory_finding'),
    capabilityRefs: refsByCandidateKind(closureRequest, 'capability_suggestion'),
    blockingReasons: [],
    createdAt: generatedAt
  };
}

function buildStageHandoffPacket(profile: StageCollaborationProfile, closureRequest: StageClosureRequest, decisionRecord: SpecDecisionRecord, generatedAt: string): StageHandoffPacket {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    handoffId: stableId('spec-plan-handoff', profile.scope, closureRequest.closureRequestId, generatedAt),
    scope: profile.scope,
    fromStage: 'spec',
    toStage: 'plan',
    status: 'proposed',
    acceptedSpecDecisionRefs: decisionRecord.decisionRefs,
    advisoryRefs: refsByCandidateKind(closureRequest, 'advisory_finding'),
    capabilityRefs: refsByCandidateKind(closureRequest, 'capability_suggestion'),
    unresolvedRisks: [],
    mustNotAssume: decisionRecord.mustNotAssume,
    recommendedNextStageRoles: recommendedPlanRoles(profile),
    createdAt: generatedAt
  };
}

function refsByCandidateKind(closureRequest: StageClosureRequest, kind: SpecProposalItemKind): RuntimeRef[] {
  return closureRequest.candidate?.acceptedItems.filter((item) => item.kind === kind).flatMap((item) => item.refs) ?? [];
}

function closureDecisionRefs(closureRequest: StageClosureRequest, answerRefs: RuntimeRef[]): RuntimeRef[] {
  return [
    closureRequest.workOrderRef,
    closureRequest.coordinationRef,
    closureRequest.candidateRef,
    ...closureRequest.reviewRefs,
    ...closureRequest.capabilityFindingRefs,
    ...closureRequest.evidenceRefs,
    ...answerRefs
  ].filter((ref): ref is RuntimeRef => ref !== null);
}

function recommendedPlanRoles(profile: StageCollaborationProfile): string[] {
  if (profile.intensity === 'scout-first') {
    return ['role.norm-scout', 'role.uncertainty-reviewer'];
  }
  if (profile.intensity === 'team-required') {
    return ['role.norm-scout', 'role.performance-planner', 'role.verification-designer'];
  }
  return [];
}

function rejected(input: StageClosureAdjudicationInput, reasonCode: RuntimeProposalRejectionReason, explanation: string, requiredNextAction: string, fallbackRoute: RuntimeProposalRejection['fallbackRoute'], generatedAt: string, retryAllowed: boolean): RuntimeAdjudicationResult {
  const closureRequestId = input.closureRequest?.closureRequestId ?? null;
  const rejection: RuntimeProposalRejection = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    rejectionId: stableId('spec-rejection', input.profile.scope, closureRequestId ?? reasonCode, generatedAt),
    stage: 'spec',
    scope: input.profile.scope,
    closureRequestId,
    reasonCode,
    explanation,
    requiredNextAction,
    retryAllowed,
    retryBudgetRemaining: retryAllowed ? input.retryBudgetRemaining ?? 1 : 0,
    fallbackRoute,
    createdAt: generatedAt
  };
  return baseResult(input.profile, generatedAt, {
    health: reasonCode === 'blocked_lifecycle' ? 'blocked' : 'rejected',
    rejection,
    nextActions: buildRuntimeNextActions(input.profile, generatedAt, [rejectionReasonToNextActionReason(reasonCode)])
  });
}

function baseResult(profile: StageCollaborationProfile, generatedAt: string, overrides: Partial<RuntimeAdjudicationResult>): RuntimeAdjudicationResult {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    adjudicationId: stableId('spec-adjudication', profile.scope, overrides.health ?? 'unknown', generatedAt),
    stage: 'spec',
    scope: profile.scope,
    health: overrides.health ?? 'rejected',
    acceptedItemIds: overrides.acceptedItemIds ?? [],
    clarificationGate: overrides.clarificationGate ?? null,
    specDecisionRecord: overrides.specDecisionRecord ?? null,
    stageDecision: overrides.stageDecision ?? null,
    handoffPacket: overrides.handoffPacket ?? null,
    rejection: overrides.rejection ?? null,
    nextActions: overrides.nextActions ?? [],
    createdAt: generatedAt
  };
}

function rejectionReasonToNextActionReason(reasonCode: RuntimeProposalRejectionReason): RuntimeNextActionReasonCode {
  if (reasonCode === 'authority_violation') {
    return 'authority_violation';
  }
  if (reasonCode === 'missing_required_review') {
    return 'missing_required_review';
  }
  if (reasonCode === 'missing_refs') {
    return 'insufficient_evidence';
  }
  if (reasonCode === 'blocked_lifecycle') {
    return 'graph_illegal';
  }
  return 'manager_rework_required';
}

function buildRuntimeNextActions(profile: StageCollaborationProfile, generatedAt: string, reasonCodes: RuntimeNextActionReasonCode[]): RuntimeNextAction[] {
  return reasonCodes
    .map((reasonCode, index): RuntimeNextAction => ({
      contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
      actionId: stableId('spec-next-action', profile.scope, reasonCode, generatedAt),
      stage: 'spec',
      scope: profile.scope,
      kind: nextActionKind(reasonCode),
      owner: nextActionOwner(reasonCode),
      actionScope: nextActionScope(reasonCode),
      reasonCode,
      priority: {
        reasonRank: reasonCodeRank(reasonCode),
        upstreamDistance: 0,
        actionRank: actionKindRank(nextActionKind(reasonCode)),
        stableOrder: index
      },
      requiredInputs: nextActionRequiredInputs(reasonCode),
      blockedBy: [],
      createdAt: generatedAt
    }))
    .sort(compareRuntimeNextAction);
}

function compareRuntimeNextAction(left: RuntimeNextAction, right: RuntimeNextAction): number {
  return left.priority.reasonRank - right.priority.reasonRank
    || left.priority.upstreamDistance - right.priority.upstreamDistance
    || left.priority.actionRank - right.priority.actionRank
    || left.priority.stableOrder - right.priority.stableOrder;
}

function reasonCodeRank(reasonCode: RuntimeNextActionReasonCode): number {
  const order: RuntimeNextActionReasonCode[] = ['authority_violation', 'graph_illegal', 'scope_unresolved', 'ambiguous_target', 'missing_canonical_artifact', 'stale_upstream', 'missing_handoff', 'missing_required_review', 'unresolved_conflict', 'unresolved_ambiguity', 'insufficient_evidence', 'manager_rework_required', 'human_required', 'stage_ready', 'handoff_ready', 'report_only'];
  return order.indexOf(reasonCode);
}

function nextActionKind(reasonCode: RuntimeNextActionReasonCode): RuntimeNextActionKind {
  if (reasonCode === 'authority_violation' || reasonCode === 'graph_illegal') {
    return 'reject_proposal';
  }
  if (reasonCode === 'missing_required_review') {
    return 'collect_required_review';
  }
  if (reasonCode === 'unresolved_ambiguity') {
    return 'ask_user_clarification';
  }
  if (reasonCode === 'handoff_ready') {
    return 'create_handoff';
  }
  if (reasonCode === 'stage_ready') {
    return 'commit_stage_closure';
  }
  if (reasonCode === 'stale_upstream') {
    return 'refresh_upstream_stage';
  }
  if (reasonCode === 'report_only') {
    return 'report_status';
  }
  return 'request_manager_rework';
}

function nextActionOwner(reasonCode: RuntimeNextActionReasonCode): RuntimeNextActionOwner {
  if (reasonCode === 'unresolved_ambiguity' || reasonCode === 'human_required') {
    return 'user';
  }
  if (reasonCode === 'stage_ready' || reasonCode === 'handoff_ready' || reasonCode === 'report_only') {
    return 'runtime';
  }
  if (reasonCode === 'scope_unresolved' || reasonCode === 'ambiguous_target') {
    return 'orchestrator';
  }
  return 'stage-manager';
}

function nextActionScope(reasonCode: RuntimeNextActionReasonCode): RuntimeNextActionScope {
  if (reasonCode === 'unresolved_ambiguity' || reasonCode === 'human_required') {
    return 'human';
  }
  if (reasonCode === 'stage_ready' || reasonCode === 'handoff_ready') {
    return 'runtime';
  }
  if (reasonCode === 'scope_unresolved' || reasonCode === 'ambiguous_target') {
    return 'global';
  }
  return 'stage';
}

function actionKindRank(kind: RuntimeNextActionKind): number {
  const order: RuntimeNextActionKind[] = ['reject_proposal', 'refresh_upstream_stage', 'collect_required_review', 'resolve_ambiguity', 'request_manager_rework', 'ask_user_clarification', 'commit_stage_closure', 'create_handoff', 'report_status'];
  return order.indexOf(kind);
}

function nextActionRequiredInputs(reasonCode: RuntimeNextActionReasonCode): string[] {
  if (reasonCode === 'missing_required_review') {
    return ['SpecReviewResult'];
  }
  if (reasonCode === 'unresolved_ambiguity') {
    return ['ClarificationGate answer'];
  }
  if (reasonCode === 'insufficient_evidence') {
    return ['runtime evidence refs'];
  }
  return [];
}

function specCollaborationDiagnosticReasons(result: RuntimeAdjudicationResult): string[] {
  if (result.health === 'no-op') {
    return ['Spec collaboration is not required for this lifecycle decision.'];
  }
  if (result.health === 'needs_clarification') {
    return result.clarificationGate?.questions ?? ['Spec collaboration is waiting for clarification.'];
  }
  if (result.health === 'ready_for_plan') {
    return [`Spec collaboration is ready for plan handoff ${result.handoffPacket?.handoffId ?? 'none'}.`];
  }
  if (result.health === 'blocked') {
    return [result.rejection?.explanation ?? 'Spec collaboration is blocked.'];
  }
  return [result.rejection?.explanation ?? 'Spec collaboration proposal was rejected.'];
}

async function registerStageCollaborationContracts(projectRoot: string, branch: string, stage: SddStage, workOrder: StageCollaborationContractWorkOrderInput | null, contractRefs: string[] | undefined, registeredAt: string): Promise<RegisteredStageCollaborationContract[]> {
  const refs = await collectStageCollaborationContractRefs(projectRoot, branch, stage, contractRefs, Boolean(workOrder));
  const records: RegisteredStageCollaborationContract[] = [];
  for (const ref of refs) {
    const artifact = await readStageCollaborationContract(projectRoot, ref);
    const record = validateStageCollaborationContractFrontmatter({
      branch,
      stage,
      ref: artifact.ref,
      hash: artifact.hash,
      frontmatter: artifact.frontmatter,
      workOrder,
      registeredAt
    });
    records.push(await recordRuntimeStageCollaborationContract(projectRoot, record));
  }
  return records;
}

async function collectStageCollaborationContractRefs(projectRoot: string, branch: string, stage: SddStage, contractRefs: string[] | undefined, required: boolean): Promise<string[]> {
  if (contractRefs && contractRefs.length > 0) {
    return [...new Set(contractRefs.map(normalizeBranchStageEvidenceRef))];
  }
  if (!required) {
    return [];
  }
  const dir = getBranchStageEvidenceDir(projectRoot, branch, stage);
  let files: string[];
  try {
    files = await readdir(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }
    throw error;
  }
  return files
    .filter((fileName) => isStageCollaborationContractFile(stage, fileName))
    .sort(compareStageEvidenceFileNames)
    .map((fileName) => toBranchStageEvidenceRef(branch, stage, fileName));
}

async function registerSpecStageArtifacts(projectRoot: string, branch: string, profile: StageCollaborationProfile, artifactRefs: string[] | undefined, runId: string, registeredAt: string): Promise<RegisteredStageArtifact[]> {
  const refs = await collectSpecStageEvidenceRefs(projectRoot, branch, profile, artifactRefs);
  const records: RegisteredStageArtifact[] = [];
  for (const ref of refs) {
    const artifact = await readMarkdownArtifact(projectRoot, ref);
    const record = validateStageArtifactFrontmatter({
      branch,
      stage: 'spec',
      ref: artifact.ref,
      hash: artifact.hash,
      frontmatter: artifact.frontmatter,
      registeredAt
    });
    records.push(await recordRuntimeStageArtifact(projectRoot, record));
    await recordRegisteredStageArtifactPayload(projectRoot, runId, artifact, record);
  }
  return records;
}

async function collectSpecStageEvidenceRefs(projectRoot: string, branch: string, profile: StageCollaborationProfile, artifactRefs: string[] | undefined): Promise<string[]> {
  if (artifactRefs && artifactRefs.length > 0) {
    return [...new Set(artifactRefs.map(normalizeBranchStageEvidenceRef))];
  }
  if (!profile.requiresStageClosure) {
    return [];
  }
  const dir = getBranchStageEvidenceDir(projectRoot, branch, 'spec');
  let files: string[];
  try {
    files = await readdir(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }
    throw error;
  }
  return files
    .filter(isSpecStageEvidenceFile)
    .sort(compareStageEvidenceFileNames)
    .map((fileName) => toBranchStageEvidenceRef(branch, 'spec', fileName));
}

async function registerBranchStageArtifacts(projectRoot: string, branch: string, stage: SddStage, artifactRefs: string[] | undefined, required: boolean, runId: string, registeredAt: string): Promise<RegisteredStageArtifact[]> {
  const refs = await collectBranchStageEvidenceRefs(projectRoot, branch, stage, artifactRefs, required);
  const records: RegisteredStageArtifact[] = [];
  for (const ref of refs) {
    const artifact = await readMarkdownArtifact(projectRoot, ref);
    const record = validateStageArtifactFrontmatter({
      branch,
      stage,
      ref: artifact.ref,
      hash: artifact.hash,
      frontmatter: artifact.frontmatter,
      registeredAt
    });
    records.push(await recordRuntimeStageArtifact(projectRoot, record));
    await recordRegisteredStageArtifactPayload(projectRoot, runId, artifact, record);
  }
  return records;
}

async function recordRegisteredStageArtifactPayload(projectRoot: string, runId: string, artifact: { ref: string; content: string; hash: string }, record: RegisteredStageArtifact): Promise<void> {
  const physicalPayloadPath = `runtime.sqlite:${runId}:${artifact.ref}`;
  await recordRuntimeArtifactPayload(projectRoot, {
    payloadId: runtimeScopedId(runId, artifact.ref, artifact.hash),
    runId,
    sourceRunId: runId,
    branchSlug: record.branch,
    taskId: null,
    logicalRef: artifact.ref,
    physicalPayloadPath,
    artifactRole: record.kind,
    digest: artifact.hash,
    status: 'active',
    payload: { logicalRef: artifact.ref, physicalPayloadPath, storage: 'runtime.sqlite', source: 'branch_stage_evidence', content: artifact.content }
  });
}

async function collectBranchStageEvidenceRefs(projectRoot: string, branch: string, stage: SddStage, artifactRefs: string[] | undefined, required: boolean): Promise<string[]> {
  if (artifactRefs && artifactRefs.length > 0) {
    return [...new Set(artifactRefs.map(normalizeBranchStageEvidenceRef).filter((ref) => !isStageCollaborationContractFile(stage, ref.split('/').pop() ?? ref)))];
  }
  if (!required) {
    return [];
  }
  const dir = getBranchStageEvidenceDir(projectRoot, branch, stage);
  let files: string[];
  try {
    files = await readdir(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }
    throw error;
  }
  const candidateRefs = files
    .filter((fileName) => fileName.endsWith('.md') && !isStageCollaborationContractFile(stage, fileName))
    .sort(compareStageEvidenceFileNames)
    .map((fileName) => toBranchStageEvidenceRef(branch, stage, fileName));
  const checkedRefs = await Promise.all(candidateRefs.map(async (ref) => (await isMarkdownStageArtifactCandidate(projectRoot, ref)) ? ref : null));
  return checkedRefs.filter((ref): ref is string => ref !== null);
}

async function isMarkdownStageArtifactCandidate(projectRoot: string, ref: string): Promise<boolean> {
  const content = await readFile(path.join(projectRoot, normalizeBranchStageEvidenceRef(ref)), 'utf8');
  return /^---\r?\n/.test(content);
}

function isSpecStageEvidenceFile(fileName: string): boolean {
  return fileName === 'scout.md' || /^spec-review-v\d+\.md$/.test(fileName) || /^spec-manager-v\d+\.md$/.test(fileName);
}

function isStageCollaborationContractFile(stage: SddStage, fileName: string): boolean {
  return fileName === `${stage}-collaboration-contract.md` || new RegExp(`^${escapeRegex(stage)}-collaboration-contract-v\\d+\\.md$`).test(fileName);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function compareStageEvidenceFileNames(left: string, right: string): number {
  return stageEvidenceVersion(left) - stageEvidenceVersion(right) || left.localeCompare(right);
}

function stageEvidenceVersion(fileNameOrRef: string): number {
  const fileName = fileNameOrRef.split('/').pop() ?? fileNameOrRef;
  const match = /-v(\d+)\.md$/.exec(fileName);
  return match ? Number(match[1]) : 0;
}

function runtimeRefForStageArtifact(record: RegisteredStageArtifact): RuntimeRef {
  return { kind: 'artifact', ref: record.ref, hash: record.hash };
}

function runtimeRefForStageCollaborationContract(record: RegisteredStageCollaborationContract): RuntimeRef {
  return { kind: 'artifact', ref: record.ref, hash: record.hash };
}

function latestValidatedStageCollaborationContract(records: RegisteredStageCollaborationContract[]): RegisteredStageCollaborationContract | null {
  return records
    .filter((record) => record.status === 'validated')
    .sort((left, right) => stageEvidenceVersion(right.ref) - stageEvidenceVersion(left.ref) || right.registeredAt.localeCompare(left.registeredAt))
    [0] ?? null;
}

function deriveRegisteredSpecManagerCoordination(profile: StageCollaborationProfile, workOrder: SpecStageWorkOrder | null, records: RegisteredStageArtifact[], generatedAt: string): SpecManagerCoordinationRecord | null {
  const manager = latestStageArtifact(records, 'manager_closure_request');
  if (!manager || !workOrder) {
    return null;
  }
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    coordinationId: stableId('spec-manager-coordination', profile.scope, manager.ref, manager.hash, generatedAt),
    stage: 'spec',
    scope: profile.scope,
    stageManager: SPEC_STAGE_MANAGER,
    workOrderRef: { kind: 'projection', ref: `spec-work-order:${workOrder.workOrderId}` },
    agentTeamRefs: records.filter((record) => record.ref !== manager.ref).map(runtimeRefForStageArtifact),
    recommendation: manager.recommendation ?? 'blocked',
    generatedAt
  };
}

function deriveRegisteredStageClosureRequest(profile: StageCollaborationProfile, workOrder: SpecStageWorkOrder | null, records: RegisteredStageArtifact[], branchPartition: string, generatedAt: string): StageClosureRequest | null {
  const manager = latestStageArtifact(records, 'manager_closure_request');
  if (!manager) {
    return null;
  }
  const review = findReviewForManager(records, manager);
  const expectedSpecRef = `specs/${branchPartition}/spec.md`;
  const candidateRef = manager.targetRef ?? review?.targetRef ?? { kind: 'document' as const, ref: expectedSpecRef };
  const evidenceRefs = records.map(runtimeRefForStageArtifact);
  const blockingItem = manager.recommendation === 'request_clarification' || review?.verdict === 'blocked'
    ? [{ id: 'blocking-ambiguity', kind: 'blocking_ambiguity' as const, summary: 'Spec closure needs clarification before plan handoff.', refs: evidenceRefs }]
    : [];
  const handoffItem = manager.recommendation === 'close_stage'
    ? [{ id: 'accepted-spec', kind: 'handoff_proposal' as const, summary: 'Spec manager requested plan handoff for the reviewed canonical spec.', refs: [candidateRef, ...evidenceRefs] }]
    : [];
  const acceptedItems = [...blockingItem, ...handoffItem];
  const candidate: SpecDocumentCandidate = {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    candidateId: stableId('spec-document-candidate', profile.scope, manager.ref, manager.hash, generatedAt),
    stage: 'spec',
    scope: profile.scope,
    producedBy: SPEC_STAGE_DRAFTER_AGENT,
    inputRefs: profile.inputRefs.length > 0 ? profile.inputRefs : evidenceRefs,
    evidenceRefs,
    acceptedItems,
    generatedAt
  };
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    closureRequestId: stableId('spec-closure-request', profile.scope, manager.ref, manager.hash, generatedAt),
    stage: 'spec',
    scope: profile.scope,
    submittedBy: SPEC_STAGE_MANAGER,
    workOrderRef: workOrder ? { kind: 'projection', ref: `spec-work-order:${workOrder.workOrderId}` } : { kind: 'projection', ref: `spec-work-order:${specCollaborationScopeKey(profile.scope)}` },
    coordinationRef: runtimeRefForStageArtifact(manager),
    candidateRef,
    reviewRefs: review ? [runtimeRefForStageArtifact(review)] : [],
    capabilityFindingRefs: [],
    evidenceRefs,
    candidate,
    reviewResults: review ? [registeredReviewResult(profile, review, generatedAt)] : [],
    capabilityFindings: [],
    unresolvedAmbiguityIds: blockingItem.map((item) => item.id),
    authorityAttempts: [],
    managerRecommendation: manager.recommendation ?? 'blocked',
    generatedAt
  };
}

function registeredReviewResult(profile: StageCollaborationProfile, review: RegisteredStageArtifact, generatedAt: string): SpecReviewResult {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    reviewId: review.artifactId,
    stage: 'spec',
    scope: profile.scope,
    reviewer: SPEC_STAGE_REVIEW_AGENT,
    candidateRef: review.targetRef!,
    verdict: review.verdict ?? 'blocked',
    findings: [`findingCount=${review.findingCount ?? 0}`, `blockingCount=${review.blockingCount ?? 0}`],
    evidenceRefs: [runtimeRefForStageArtifact(review)],
    generatedAt
  };
}

function findReviewForManager(records: RegisteredStageArtifact[], manager: RegisteredStageArtifact): RegisteredStageArtifact | null {
  if (manager.reviewRef) {
    return records.find((record) => record.kind === 'spec_review' && record.ref === manager.reviewRef?.ref && record.hash === manager.reviewHash) ?? null;
  }
  return latestStageArtifact(records, 'spec_review');
}

function latestStageArtifact(records: RegisteredStageArtifact[], kind: RegisteredStageArtifact['kind']): RegisteredStageArtifact | null {
  return records
    .filter((record) => record.kind === kind)
    .sort((left, right) => stageEvidenceVersion(right.ref) - stageEvidenceVersion(left.ref) || right.registeredAt.localeCompare(left.registeredAt))
    [0] ?? null;
}

interface SpecArtifactValidationInput {
  partition: string;
  adjudication: RuntimeAdjudicationResult;
  closureRequest: StageClosureRequest | null;
  registeredArtifacts: RegisteredStageArtifact[];
  validatedCollaborationContract: RegisteredStageCollaborationContract | null;
}

interface SpecArtifactValidationRejectionIssue {
  reasonCode: RuntimeProposalRejectionReason;
  explanation: string;
  requiredNextAction: string;
  fallbackRoute: RuntimeProposalRejection['fallbackRoute'];
}

interface SpecArtifactValidationResult {
  acceptedSpecRef: RuntimeRef | null;
  specAcceptanceStatus: SpecArtifactAcceptanceStatus;
  specHash: string | null;
  specContractHash: string | null;
  reasons: string[];
  rejectionIssue?: SpecArtifactValidationRejectionIssue;
}

async function validateAcceptedSpecArtifact(projectRoot: string, input: SpecArtifactValidationInput): Promise<SpecArtifactValidationResult> {
  if (input.adjudication.health !== 'ready_for_plan') {
    return {
      acceptedSpecRef: null,
      specAcceptanceStatus: specArtifactStatusForHealth(input.adjudication.health),
      specHash: null,
      specContractHash: null,
      reasons: [`Spec artifact was not accepted because adjudication health is ${input.adjudication.health}.`]
    };
  }

  if (!input.validatedCollaborationContract) {
    return rejectedSpecArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready spec closure must be backed by a validated spec StageCollaborationContract.',
      'Ask spec-manager to write .sdd/runs/<branch>/spec/spec-collaboration-contract-vN.md within StageWorkOrder constraints before closure.'
    );
  }

  const expectedRef = `specs/${input.partition}/spec.md`;
  const manager = latestStageArtifact(input.registeredArtifacts, 'manager_closure_request');
  if (!manager) {
    return rejectedSpecArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready spec closure must be backed by a registered spec-manager closure artifact.',
      'Ask spec-manager to write .sdd/runs/<branch>/spec/spec-manager-vN.md and register it before closure.'
    );
  }
  if (manager.recommendation !== 'close_stage') {
    return rejectedSpecArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      `Spec-manager recommendation ${manager.recommendation ?? 'none'} cannot accept spec for plan handoff.`,
      'Ask spec-manager to submit a close_stage recommendation after review blockers are resolved.'
    );
  }

  const reviewByRef = manager.reviewRef
    ? input.registeredArtifacts.find((record) => record.kind === 'spec_review' && record.ref === manager.reviewRef?.ref) ?? null
    : null;
  if (reviewByRef && manager.reviewHash !== reviewByRef.hash) {
    return rejectedSpecArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Spec-manager review hash mismatch for ${reviewByRef.ref}: expected ${manager.reviewHash ?? 'none'}, actual ${reviewByRef.hash}.`,
      'Refresh spec-manager closure artifact so reviewRef/reviewHash point at the registered review artifact.'
    );
  }
  const approvedReview = findReviewForManager(input.registeredArtifacts, manager);
  if (!approvedReview) {
    return rejectedSpecArtifact(
      'not_accepted_wrong_ref',
      'missing_required_review',
      'Ready spec closure must include a registered spec-reviewer artifact referenced by spec-manager.',
      'Ask spec-reviewer to write .sdd/runs/<branch>/spec/spec-review-vN.md and ask spec-manager to reference that review hash.'
    );
  }
  if (approvedReview.verdict !== 'approved' || approvedReview.blockingCount !== 0) {
    return rejectedSpecArtifact(
      'not_accepted_wrong_ref',
      'missing_required_review',
      `Spec-reviewer verdict ${approvedReview.verdict ?? 'none'} with ${approvedReview.blockingCount ?? 0} blockers cannot accept spec.`,
      'Resolve review blockers and register an approved spec-reviewer artifact before closure.'
    );
  }
  if (manager.targetRef?.kind !== 'document' || manager.targetRef.ref !== expectedRef || approvedReview.targetRef?.kind !== 'document' || approvedReview.targetRef.ref !== expectedRef) {
    return rejectedSpecArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      `Ready spec closure must reference reviewed ${expectedRef} as the canonical spec document.`,
      'Refresh review and manager artifacts so targetRef points at specs/<branch>/spec.md.'
    );
  }

  const specPath = path.join(projectRoot, 'specs', input.partition, 'spec.md');
  const content = await readOptionalText(specPath);
  if (content === null) {
    return rejectedSpecArtifact(
      'not_accepted_missing_spec',
      'missing_refs',
      `Reviewed canonical spec artifact is missing at ${expectedRef}.`,
      'Produce and review specs/<branch>/spec.md before requesting runtime closure.'
    );
  }
  if (isManagedStarterSpec(content)) {
    return rejectedSpecArtifact(
      'not_accepted_starter_spec',
      'invalid_proposal',
      `Canonical spec artifact at ${expectedRef} is still the managed starter spec.`,
      'Replace starter spec.md with reviewed semantic spec content before closure.'
    );
  }

  const specHash = hashDocumentContent(content);
  const expectedHashes = [manager.targetHash, approvedReview.targetHash, manager.targetRef.hash, approvedReview.targetRef.hash].filter((hash): hash is string => Boolean(hash));
  const mismatchedHash = expectedHashes.find((hash) => hash !== specHash);
  if (mismatchedHash) {
    return rejectedSpecArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Reviewed spec hash mismatch for ${expectedRef}: expected ${mismatchedHash}, actual ${specHash}.`,
      'Refresh spec-reviewer and spec-manager artifacts with the current spec.md hash before closure.'
    );
  }

  return {
    acceptedSpecRef: { kind: 'document', ref: expectedRef, hash: specHash },
    specAcceptanceStatus: 'accepted',
    specHash,
    specContractHash: hashSemanticDocument(content),
    reasons: [`Runtime accepted reviewed canonical spec artifact ${expectedRef}.`]
  };
}

function rejectedSpecArtifact(specAcceptanceStatus: Exclude<SpecArtifactAcceptanceStatus, 'accepted' | 'not_required_noop' | 'not_accepted_needs_clarification' | 'not_accepted_rejected' | 'not_accepted_blocked'>, reasonCode: RuntimeProposalRejectionReason, explanation: string, requiredNextAction: string): SpecArtifactValidationResult {
  return {
    acceptedSpecRef: null,
    specAcceptanceStatus,
    specHash: null,
    specContractHash: null,
    reasons: [explanation],
    rejectionIssue: {
      reasonCode,
      explanation,
      requiredNextAction,
      fallbackRoute: 'revise-proposal'
    }
  };
}

interface PlanArtifactValidationInput {
  partition: string;
  required: boolean;
  blocked: boolean;
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedSpecHandoff: WorkflowHandoff | null;
}

interface PlanArtifactValidationResult {
  acceptedPlanRef: RuntimeRef | null;
  planAcceptanceStatus: PlanArtifactAcceptanceStatus;
  planHash: string | null;
  planContractHash: string | null;
  reasons: string[];
  rejectionIssue?: SpecArtifactValidationRejectionIssue;
}

async function validateAcceptedPlanArtifact(projectRoot: string, input: PlanArtifactValidationInput): Promise<PlanArtifactValidationResult> {
  if (!input.required) {
    return {
      acceptedPlanRef: null,
      planAcceptanceStatus: 'not_required_noop',
      planHash: null,
      planContractHash: null,
      reasons: ['Plan artifact was not required by this lifecycle decision.']
    };
  }
  if (input.blocked) {
    return rejectedPlanArtifact(
      'not_accepted_blocked',
      'blocked_lifecycle',
      'Lifecycle risk decision blocks plan closure.',
      'Resolve lifecycle blockers before requesting plan-stage closure.',
      'runtime-blocked'
    );
  }

  if (!latestValidatedStageCollaborationContract(input.registeredCollaborationContracts)) {
    return rejectedPlanArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready plan closure must be backed by a validated plan StageCollaborationContract.',
      'Ask plan-manager to write .sdd/runs/<branch>/plan/plan-collaboration-contract-vN.md within StageWorkOrder constraints before closure.'
    );
  }

  const upstreamIssue = await validateAcceptedSpecHandoff(projectRoot, input.partition, input.acceptedSpecHandoff);
  if (upstreamIssue) {
    return rejectedPlanArtifact(
      'not_accepted_missing_upstream',
      'missing_refs',
      upstreamIssue,
      'Refresh spec-stage closure and provide a fresh spec -> plan handoff before plan closure.'
    );
  }

  const expectedRef = `specs/${input.partition}/plan.md`;
  const manager = latestStageArtifact(input.registeredArtifacts, 'manager_closure_request');
  if (!manager) {
    return rejectedPlanArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready plan closure must be backed by a registered plan-manager closure artifact.',
      'Ask plan-manager to write .sdd/runs/<branch>/plan/plan-manager-vN.md and register it before closure.'
    );
  }
  if (manager.recommendation !== 'close_stage') {
    return rejectedPlanArtifact(
      'not_accepted_rejected',
      'invalid_proposal',
      `Plan-manager recommendation ${manager.recommendation ?? 'none'} cannot accept plan for tasks handoff.`,
      'Ask plan-manager to submit a close_stage recommendation after review blockers are resolved.'
    );
  }

  const reviewByRef = manager.reviewRef
    ? input.registeredArtifacts.find((record) => record.kind === 'plan_review' && record.ref === manager.reviewRef?.ref) ?? null
    : null;
  if (reviewByRef && manager.reviewHash !== reviewByRef.hash) {
    return rejectedPlanArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Plan-manager review hash mismatch for ${reviewByRef.ref}: expected ${manager.reviewHash ?? 'none'}, actual ${reviewByRef.hash}.`,
      'Refresh plan-manager closure artifact so reviewRef/reviewHash point at the registered review artifact.'
    );
  }
  const approvedReview = findStageReviewForManager(input.registeredArtifacts, manager, 'plan_review');
  if (!approvedReview) {
    return rejectedPlanArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      'Ready plan closure must include a registered plan-reviewer artifact referenced by plan-manager.',
      'Ask plan-reviewer to write .sdd/runs/<branch>/plan/plan-review-vN.md and ask plan-manager to reference that review hash.'
    );
  }
  if (approvedReview.verdict !== 'approved' || approvedReview.blockingCount !== 0) {
    return rejectedPlanArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      `Plan-reviewer verdict ${approvedReview.verdict ?? 'none'} with ${approvedReview.blockingCount ?? 0} blockers cannot accept plan.`,
      'Resolve review blockers and register an approved plan-reviewer artifact before closure.'
    );
  }
  if (manager.targetRef?.kind !== 'document' || manager.targetRef.ref !== expectedRef || approvedReview.targetRef?.kind !== 'document' || approvedReview.targetRef.ref !== expectedRef) {
    return rejectedPlanArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      `Ready plan closure must reference reviewed ${expectedRef} as the canonical plan document.`,
      'Refresh review and manager artifacts so targetRef points at specs/<branch>/plan.md.'
    );
  }

  const planPath = path.join(projectRoot, 'specs', input.partition, 'plan.md');
  const content = await readOptionalText(planPath);
  if (content === null) {
    return rejectedPlanArtifact(
      'not_accepted_missing_plan',
      'missing_refs',
      `Reviewed canonical plan artifact is missing at ${expectedRef}.`,
      'Produce and review specs/<branch>/plan.md before requesting runtime closure.'
    );
  }
  if (isManagedStarterSpec(content)) {
    return rejectedPlanArtifact(
      'not_accepted_starter_plan',
      'invalid_proposal',
      `Canonical plan artifact at ${expectedRef} is still the managed starter document.`,
      'Replace starter plan.md with reviewed semantic plan content before closure.'
    );
  }

  const planHash = hashDocumentContent(content);
  const expectedHashes = [manager.targetHash, approvedReview.targetHash, manager.targetRef.hash, approvedReview.targetRef.hash].filter((hash): hash is string => Boolean(hash));
  const mismatchedHash = expectedHashes.find((hash) => hash !== planHash);
  if (mismatchedHash) {
    return rejectedPlanArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Reviewed plan hash mismatch for ${expectedRef}: expected ${mismatchedHash}, actual ${planHash}.`,
      'Refresh plan-reviewer and plan-manager artifacts with the current plan.md hash before closure.'
    );
  }

  return {
    acceptedPlanRef: { kind: 'document', ref: expectedRef, hash: planHash },
    planAcceptanceStatus: 'accepted',
    planHash,
    planContractHash: hashSemanticDocument(content),
    reasons: [`Runtime accepted reviewed canonical plan artifact ${expectedRef}.`]
  };
}

interface TasksArtifactValidationInput {
  partition: string;
  required: boolean;
  blocked: boolean;
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedPlanHandoff: WorkflowHandoff | null;
}

interface TasksArtifactValidationResult {
  acceptedTasksRef: RuntimeRef | null;
  tasksAcceptanceStatus: TasksArtifactAcceptanceStatus;
  tasksHash: string | null;
  tasksContractHash: string | null;
  reasons: string[];
  rejectionIssue?: SpecArtifactValidationRejectionIssue;
}

interface VerifiesArtifactValidationInput {
  partition: string;
  required: boolean;
  blocked: boolean;
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedTasksHandoff: WorkflowHandoff | null;
}

interface VerifiesArtifactValidationResult {
  acceptedVerifyRef: RuntimeRef | null;
  verifyAcceptanceStatus: VerifiesArtifactAcceptanceStatus;
  verifyHash: string | null;
  verifyContractHash: string | null;
  reasons: string[];
  rejectionIssue?: SpecArtifactValidationRejectionIssue;
}

interface DoArtifactValidationInput {
  partition: string;
  required: boolean;
  blocked: boolean;
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedVerifyHandoff: WorkflowHandoff | null;
  allowedChangedFileRefs?: string[];
}

interface DoArtifactValidationResult {
  acceptedImplementationRef: RuntimeRef | null;
  implementationAcceptanceStatus: DoArtifactAcceptanceStatus;
  implementationHash: string | null;
  changedFileRefs: RuntimeRef[];
  reasons: string[];
  rejectionIssue?: SpecArtifactValidationRejectionIssue;
}

interface TestArtifactValidationInput {
  partition: string;
  required: boolean;
  blocked: boolean;
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedDoHandoff: WorkflowHandoff | null;
}

interface TestArtifactValidationResult {
  acceptedTestEvidenceRef: RuntimeRef | null;
  testAcceptanceStatus: TestArtifactAcceptanceStatus;
  testEvidenceHash: string | null;
  reasons: string[];
  rejectionIssue?: SpecArtifactValidationRejectionIssue;
}

interface GoalVerifyArtifactValidationInput {
  partition: string;
  required: boolean;
  blocked: boolean;
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  acceptedTestHandoff: WorkflowHandoff | null;
}

interface GoalVerifyTruthAlignmentObservation {
  status: TruthAlignmentStatus | null;
  ownerStage: TruthAlignmentOwnerStage | null;
  semanticImpact: TruthAlignmentSemanticImpact | null;
  staleRefs: RuntimeRef[];
  invalidatesStages: SddStage[] | null;
  reasons: string[];
}

interface GoalVerifyArtifactValidationResult {
  acceptedGoalVerificationRef: RuntimeRef | null;
  goalVerifyAcceptanceStatus: GoalVerifyArtifactAcceptanceStatus;
  goalVerificationHash: string | null;
  reasons: string[];
  truthAlignment: GoalVerifyTruthAlignmentObservation | null;
  rejectionIssue?: SpecArtifactValidationRejectionIssue;
}


interface ShipReadinessValidationInput {
  partition: string;
  required: boolean;
  blocked: boolean;
  blockedReason?: string;
  registeredArtifacts: RegisteredStageArtifact[];
  registeredCollaborationContracts: RegisteredStageCollaborationContract[];
  truthAlignment: TruthAlignmentProjection | null;
}

interface ShipReadinessValidationResult {
  acceptedShipReadinessRef: RuntimeRef | null;
  shipReadinessStatus: ShipReadinessAcceptanceStatus;
  shipReadinessHash: string | null;
  releaseDocumentRef: RuntimeRef | null;
  reasons: string[];
  rejectionIssue?: SpecArtifactValidationRejectionIssue;
}

async function validateAcceptedTasksArtifact(projectRoot: string, input: TasksArtifactValidationInput): Promise<TasksArtifactValidationResult> {
  if (!input.required) {
    return {
      acceptedTasksRef: null,
      tasksAcceptanceStatus: 'not_required_noop',
      tasksHash: null,
      tasksContractHash: null,
      reasons: ['Tasks artifact was not required by this lifecycle decision.']
    };
  }
  if (input.blocked) {
    return rejectedTasksArtifact(
      'not_accepted_blocked',
      'blocked_lifecycle',
      'Lifecycle risk decision blocks tasks closure.',
      'Resolve lifecycle blockers before requesting tasks-stage closure.',
      'runtime-blocked'
    );
  }

  if (!latestValidatedStageCollaborationContract(input.registeredCollaborationContracts)) {
    return rejectedTasksArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready tasks closure must be backed by a validated tasks StageCollaborationContract.',
      'Ask tasks-manager to write .sdd/runs/<branch>/tasks/tasks-collaboration-contract-vN.md within StageWorkOrder constraints before closure.'
    );
  }

  const upstreamIssue = await validateAcceptedPlanHandoff(projectRoot, input.partition, input.acceptedPlanHandoff);
  if (upstreamIssue) {
    return rejectedTasksArtifact(
      'not_accepted_missing_upstream',
      'missing_refs',
      upstreamIssue,
      'Refresh plan-stage closure and provide a fresh plan -> tasks handoff before tasks closure.'
    );
  }

  const expectedRef = `specs/${input.partition}/tasks.md`;
  const manager = latestStageArtifact(input.registeredArtifacts, 'manager_closure_request');
  if (!manager) {
    return rejectedTasksArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready tasks closure must be backed by a registered tasks-manager closure artifact.',
      'Ask tasks-manager to write .sdd/runs/<branch>/tasks/tasks-manager-vN.md and register it before closure.'
    );
  }
  if (manager.recommendation !== 'close_stage') {
    return rejectedTasksArtifact(
      'not_accepted_rejected',
      'invalid_proposal',
      `Tasks-manager recommendation ${manager.recommendation ?? 'none'} cannot accept tasks for verifies handoff.`,
      'Ask tasks-manager to submit a close_stage recommendation after review blockers are resolved.'
    );
  }

  const reviewByRef = manager.reviewRef
    ? input.registeredArtifacts.find((record) => record.kind === 'tasks_review' && record.ref === manager.reviewRef?.ref) ?? null
    : null;
  if (reviewByRef && manager.reviewHash !== reviewByRef.hash) {
    return rejectedTasksArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Tasks-manager review hash mismatch for ${reviewByRef.ref}: expected ${manager.reviewHash ?? 'none'}, actual ${reviewByRef.hash}.`,
      'Refresh tasks-manager closure artifact so reviewRef/reviewHash point at the registered review artifact.'
    );
  }
  const approvedReview = findStageReviewForManager(input.registeredArtifacts, manager, 'tasks_review');
  if (!approvedReview) {
    return rejectedTasksArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      'Ready tasks closure must include a registered tasks-reviewer artifact referenced by tasks-manager.',
      'Ask tasks-reviewer to write .sdd/runs/<branch>/tasks/tasks-review-vN.md and ask tasks-manager to reference that review hash.'
    );
  }
  if (approvedReview.verdict !== 'approved' || approvedReview.blockingCount !== 0) {
    return rejectedTasksArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      `Tasks-reviewer verdict ${approvedReview.verdict ?? 'none'} with ${approvedReview.blockingCount ?? 0} blockers cannot accept tasks.`,
      'Resolve review blockers and register an approved tasks-reviewer artifact before closure.'
    );
  }
  if (manager.targetRef?.kind !== 'document' || manager.targetRef.ref !== expectedRef || approvedReview.targetRef?.kind !== 'document' || approvedReview.targetRef.ref !== expectedRef) {
    return rejectedTasksArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      `Ready tasks closure must reference reviewed ${expectedRef} as the canonical tasks document.`,
      'Refresh review and manager artifacts so targetRef points at specs/<branch>/tasks.md.'
    );
  }

  const tasksPath = path.join(projectRoot, 'specs', input.partition, 'tasks.md');
  const content = await readOptionalText(tasksPath);
  if (content === null) {
    return rejectedTasksArtifact(
      'not_accepted_missing_tasks',
      'missing_refs',
      `Reviewed canonical tasks artifact is missing at ${expectedRef}.`,
      'Produce and review specs/<branch>/tasks.md before requesting runtime closure.'
    );
  }
  if (isManagedStarterSpec(content)) {
    return rejectedTasksArtifact(
      'not_accepted_starter_tasks',
      'invalid_proposal',
      `Canonical tasks artifact at ${expectedRef} is still the managed starter document.`,
      'Replace starter tasks.md with reviewed executable task contracts before closure.'
    );
  }

  const taskModel = parseSddTasksMarkdown(content, { tasksPath: expectedRef });
  const duplicateIdGap = taskModel.gaps.find((gap) => gap.field === 'id' && /Duplicate task id/i.test(gap.message));
  if (duplicateIdGap) {
    return rejectedTasksArtifact(
      'not_accepted_duplicate_task_ids',
      'invalid_proposal',
      duplicateIdGap.message,
      duplicateIdGap.recommendation
    );
  }
  const blockingTaskGap = taskModel.tasks.length === 0
    ? { message: `Reviewed tasks artifact ${expectedRef} contains no executable sdd-task blocks.`, recommendation: 'Add at least one reviewed sdd-task block before closure.' }
    : taskModel.gaps.find((gap) => gap.severity === 'blocking') ?? null;
  if (blockingTaskGap) {
    return rejectedTasksArtifact(
      'not_accepted_invalid_task_ids',
      'invalid_proposal',
      blockingTaskGap.message,
      blockingTaskGap.recommendation
    );
  }

  const tasksHash = hashDocumentContent(content);
  const expectedHashes = [manager.targetHash, approvedReview.targetHash, manager.targetRef.hash, approvedReview.targetRef.hash].filter((hash): hash is string => Boolean(hash));
  const mismatchedHash = expectedHashes.find((hash) => hash !== tasksHash);
  if (mismatchedHash) {
    return rejectedTasksArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Reviewed tasks hash mismatch for ${expectedRef}: expected ${mismatchedHash}, actual ${tasksHash}.`,
      'Refresh tasks-reviewer and tasks-manager artifacts with the current tasks.md hash before closure.'
    );
  }
  const tasksContractHash = hashTasksContract(content);
  if (!tasksContractHash) {
    return rejectedTasksArtifact(
      'not_accepted_invalid_task_ids',
      'invalid_proposal',
      `Reviewed tasks artifact ${expectedRef} does not produce a task contract hash.`,
      'Refresh tasks.md with reviewed executable task contracts before closure.'
    );
  }

  return {
    acceptedTasksRef: { kind: 'document', ref: expectedRef, hash: tasksHash },
    tasksAcceptanceStatus: 'accepted',
    tasksHash,
    tasksContractHash,
    reasons: [`Runtime accepted reviewed canonical tasks artifact ${expectedRef}.`]
  };
}

async function validateAcceptedVerifyArtifact(projectRoot: string, input: VerifiesArtifactValidationInput): Promise<VerifiesArtifactValidationResult> {
  if (!input.required) {
    return {
      acceptedVerifyRef: null,
      verifyAcceptanceStatus: 'not_required_noop',
      verifyHash: null,
      verifyContractHash: null,
      reasons: ['Verify artifact was not required by this lifecycle decision.']
    };
  }
  if (input.blocked) {
    return rejectedVerifyArtifact(
      'not_accepted_blocked',
      'blocked_lifecycle',
      'Lifecycle risk decision blocks verifies closure.',
      'Resolve lifecycle blockers before requesting verifies-stage closure.',
      'runtime-blocked'
    );
  }

  if (!latestValidatedStageCollaborationContract(input.registeredCollaborationContracts)) {
    return rejectedVerifyArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready verifies closure must be backed by a validated verifies StageCollaborationContract.',
      'Ask verifies-manager to write .sdd/runs/<branch>/verifies/verifies-collaboration-contract-vN.md within StageWorkOrder constraints before closure.'
    );
  }

  const upstreamIssue = await validateAcceptedTasksHandoff(projectRoot, input.partition, input.acceptedTasksHandoff);
  if (upstreamIssue) {
    return rejectedVerifyArtifact(
      'not_accepted_missing_upstream',
      'missing_refs',
      upstreamIssue,
      'Refresh tasks-stage closure and provide a fresh tasks -> verifies handoff before verifies closure.'
    );
  }

  const expectedRef = `specs/${input.partition}/verify.md`;
  const manager = latestStageArtifact(input.registeredArtifacts, 'manager_closure_request');
  if (!manager) {
    return rejectedVerifyArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready verifies closure must be backed by a registered verifies-manager closure artifact.',
      'Ask verifies-manager to write .sdd/runs/<branch>/verifies/verifies-manager-vN.md and register it before closure.'
    );
  }
  if (manager.recommendation !== 'close_stage') {
    return rejectedVerifyArtifact(
      'not_accepted_rejected',
      'invalid_proposal',
      `Verifies-manager recommendation ${manager.recommendation ?? 'none'} cannot accept verify contract for do handoff.`,
      'Ask verifies-manager to submit a close_stage recommendation after review blockers are resolved.'
    );
  }

  const reviewByRef = manager.reviewRef
    ? input.registeredArtifacts.find((record) => record.kind === 'verifies_review' && record.ref === manager.reviewRef?.ref) ?? null
    : null;
  if (reviewByRef && manager.reviewHash !== reviewByRef.hash) {
    return rejectedVerifyArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Verifies-manager review hash mismatch for ${reviewByRef.ref}: expected ${manager.reviewHash ?? 'none'}, actual ${reviewByRef.hash}.`,
      'Refresh verifies-manager closure artifact so reviewRef/reviewHash point at the registered review artifact.'
    );
  }
  const approvedReview = findStageReviewForManager(input.registeredArtifacts, manager, 'verifies_review');
  if (!approvedReview) {
    return rejectedVerifyArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      'Ready verifies closure must include a registered verifies-reviewer artifact referenced by verifies-manager.',
      'Ask verifies-reviewer to write .sdd/runs/<branch>/verifies/verifies-review-vN.md and ask verifies-manager to reference that review hash.'
    );
  }
  if (approvedReview.verdict !== 'approved' || approvedReview.blockingCount !== 0) {
    return rejectedVerifyArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      `Verifies-reviewer verdict ${approvedReview.verdict ?? 'none'} with ${approvedReview.blockingCount ?? 0} blockers cannot accept verify contract.`,
      'Resolve review blockers and register an approved verifies-reviewer artifact before closure.'
    );
  }
  if (manager.targetRef?.kind !== 'document' || manager.targetRef.ref !== expectedRef || approvedReview.targetRef?.kind !== 'document' || approvedReview.targetRef.ref !== expectedRef) {
    return rejectedVerifyArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      `Ready verifies closure must reference reviewed ${expectedRef} as the canonical verify contract.`,
      'Refresh review and manager artifacts so targetRef points at specs/<branch>/verify.md.'
    );
  }

  const verifyPath = path.join(projectRoot, 'specs', input.partition, 'verify.md');
  const content = await readOptionalText(verifyPath);
  if (content === null) {
    return rejectedVerifyArtifact(
      'not_accepted_missing_verify',
      'missing_refs',
      `Reviewed canonical verify artifact is missing at ${expectedRef}.`,
      'Produce and review specs/<branch>/verify.md before requesting runtime closure.'
    );
  }
  if (isManagedStarterSpec(content)) {
    return rejectedVerifyArtifact(
      'not_accepted_starter_verify',
      'invalid_proposal',
      `Canonical verify artifact at ${expectedRef} is still the managed starter document.`,
      'Replace starter verify.md with a reviewed verification contract before closure.'
    );
  }

  const verifyHash = hashDocumentContent(content);
  const expectedHashes = [manager.targetHash, approvedReview.targetHash, manager.targetRef.hash, approvedReview.targetRef.hash].filter((hash): hash is string => Boolean(hash));
  const mismatchedHash = expectedHashes.find((hash) => hash !== verifyHash);
  if (mismatchedHash) {
    return rejectedVerifyArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Reviewed verify hash mismatch for ${expectedRef}: expected ${mismatchedHash}, actual ${verifyHash}.`,
      'Refresh verifies-reviewer and verifies-manager artifacts with the current verify.md hash before closure.'
    );
  }

  const inspection = await inspectVerifyContract(projectRoot, { branch: input.partition, branchSource: 'cli_option' });
  const blockingIssue = inspection.issues.find((issue) => issue.level === 'FAIL')
    ?? inspection.issues.find((issue) => issue.field === 'tasks');
  if (blockingIssue) {
    return rejectedVerifyArtifact(
      'not_accepted_incomplete_coverage',
      'invalid_proposal',
      blockingIssue.message,
      blockingIssue.action
    );
  }

  return {
    acceptedVerifyRef: { kind: 'document', ref: expectedRef, hash: verifyHash },
    verifyAcceptanceStatus: 'accepted',
    verifyHash,
    verifyContractHash: hashSemanticDocument(content),
    reasons: [`Runtime accepted reviewed canonical verify artifact ${expectedRef}.`]
  };
}

async function validateAcceptedDoArtifact(projectRoot: string, input: DoArtifactValidationInput): Promise<DoArtifactValidationResult> {
  if (!input.required) {
    return {
      acceptedImplementationRef: null,
      implementationAcceptanceStatus: 'not_required_noop',
      implementationHash: null,
      changedFileRefs: [],
      reasons: ['Implementation artifact was not required by this lifecycle decision.']
    };
  }
  if (input.blocked) {
    return rejectedDoArtifact(
      'not_accepted_blocked',
      'blocked_lifecycle',
      'Lifecycle risk decision blocks do closure.',
      'Resolve lifecycle blockers before requesting do-stage closure.',
      'runtime-blocked'
    );
  }

  if (!latestValidatedStageCollaborationContract(input.registeredCollaborationContracts)) {
    return rejectedDoArtifact(
      'not_accepted_wrong_ref',
      'missing_refs',
      'Ready do closure must be backed by a validated do StageCollaborationContract.',
      'Ask do-manager to write .sdd/runs/<branch>/do/do-collaboration-contract-vN.md within StageWorkOrder constraints before closure.'
    );
  }

  const upstreamIssue = await validateAcceptedVerifyHandoff(projectRoot, input.partition, input.acceptedVerifyHandoff);
  if (upstreamIssue) {
    return rejectedDoArtifact(
      'not_accepted_missing_upstream',
      'missing_refs',
      upstreamIssue,
      'Refresh verifies-stage closure and provide a fresh verifies -> do handoff before do closure.'
    );
  }

  const implementation = latestStageArtifact(input.registeredArtifacts, 'implementation_evidence');
  if (!implementation) {
    return rejectedDoArtifact(
      'not_accepted_missing_implementation',
      'missing_refs',
      'Ready do closure must be backed by a registered implementer evidence artifact.',
      'Ask implementer to write .sdd/runs/<branch>/do/implementation-vN.md and register it before closure.'
    );
  }

  const manager = latestStageArtifact(input.registeredArtifacts, 'manager_closure_request');
  if (!manager) {
    return rejectedDoArtifact(
      'not_accepted_wrong_ref',
      'missing_refs',
      'Ready do closure must be backed by a registered do-manager closure artifact.',
      'Ask do-manager to write .sdd/runs/<branch>/do/do-manager-vN.md and register it before closure.'
    );
  }
  if (manager.recommendation !== 'close_stage') {
    return rejectedDoArtifact(
      'not_accepted_rejected',
      'invalid_proposal',
      `Do-manager recommendation ${manager.recommendation ?? 'none'} cannot accept implementation state for test handoff.`,
      'Ask do-manager to submit a close_stage recommendation after review blockers are resolved.'
    );
  }

  const reviewByRef = manager.reviewRef
    ? input.registeredArtifacts.find((record) => record.kind === 'code_review' && record.ref === manager.reviewRef?.ref) ?? null
    : null;
  if (reviewByRef && manager.reviewHash !== reviewByRef.hash) {
    return rejectedDoArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Do-manager review hash mismatch for ${reviewByRef.ref}: expected ${manager.reviewHash ?? 'none'}, actual ${reviewByRef.hash}.`,
      'Refresh do-manager closure artifact so reviewRef/reviewHash point at the registered code review artifact.'
    );
  }
  const approvedReview = findStageReviewForManager(input.registeredArtifacts, manager, 'code_review');
  if (!approvedReview) {
    return rejectedDoArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      'Ready do closure must include a registered code-reviewer artifact referenced by do-manager.',
      'Ask code-reviewer to write .sdd/runs/<branch>/do/code-review-vN.md and ask do-manager to reference that review hash.'
    );
  }
  if (approvedReview.verdict !== 'approved' || approvedReview.blockingCount !== 0) {
    return rejectedDoArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      `Code-reviewer verdict ${approvedReview.verdict ?? 'none'} with ${approvedReview.blockingCount ?? 0} blockers cannot accept implementation state.`,
      'Resolve review blockers and register an approved code-reviewer artifact before closure.'
    );
  }
  if (manager.targetRef?.kind !== 'artifact' || manager.targetRef.ref !== implementation.ref || approvedReview.targetRef?.kind !== 'artifact' || approvedReview.targetRef.ref !== implementation.ref) {
    return rejectedDoArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      `Ready do closure must reference reviewed ${implementation.ref} as the implementation evidence artifact.`,
      'Refresh code-reviewer and do-manager artifacts so targetRef points at the implementation evidence artifact.'
    );
  }

  const expectedHashes = [manager.targetHash, approvedReview.targetHash, manager.targetRef.hash, approvedReview.targetRef.hash].filter((hash): hash is string => Boolean(hash));
  const mismatchedHash = expectedHashes.find((hash) => hash !== implementation.hash);
  if (mismatchedHash) {
    return rejectedDoArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Reviewed implementation evidence hash mismatch for ${implementation.ref}: expected ${mismatchedHash}, actual ${implementation.hash}.`,
      'Refresh code-reviewer and do-manager artifacts with the current implementation evidence hash before closure.'
    );
  }

  const changedFileParse = parseImplementationChangedFileRefs(implementation);
  if (changedFileParse.issue) {
    return rejectedDoArtifact(
      'not_accepted_boundary_violation',
      'invalid_proposal',
      changedFileParse.issue,
      'Refresh implementation evidence with changedFiles entries that include safe refs and current hashes.'
    );
  }
  const changedFileRefs = changedFileParse.refs;
  const boundaryIssue = validateAllowedChangedFileRefs(changedFileRefs, input.allowedChangedFileRefs);
  if (boundaryIssue) {
    return rejectedDoArtifact(
      'not_accepted_boundary_violation',
      'invalid_proposal',
      boundaryIssue,
      'Restrict do-stage implementation evidence to the task boundary or update the allowed changed-file refs.'
    );
  }
  const changedFileHashIssue = await validateChangedFileHashes(projectRoot, changedFileRefs);
  if (changedFileHashIssue) {
    return rejectedDoArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      changedFileHashIssue,
      'Refresh implementation, code-reviewer, and do-manager artifacts with current changed-file hashes before closure.'
    );
  }

  return {
    acceptedImplementationRef: { kind: 'artifact', ref: implementation.ref, hash: implementation.hash },
    implementationAcceptanceStatus: 'accepted',
    implementationHash: implementation.hash,
    changedFileRefs,
    reasons: [`Runtime accepted reviewed implementation evidence ${implementation.ref}.`]
  };
}

async function validateAcceptedTestArtifact(projectRoot: string, input: TestArtifactValidationInput): Promise<TestArtifactValidationResult> {
  if (!input.required) {
    return {
      acceptedTestEvidenceRef: null,
      testAcceptanceStatus: 'not_required_noop',
      testEvidenceHash: null,
      reasons: ['Test evidence was not required by this lifecycle decision.']
    };
  }
  if (input.blocked) {
    return rejectedTestArtifact(
      'not_accepted_blocked',
      'blocked_lifecycle',
      'Lifecycle risk decision blocks test closure.',
      'Resolve lifecycle blockers before requesting test-stage closure.',
      'runtime-blocked'
    );
  }

  if (!latestValidatedStageCollaborationContract(input.registeredCollaborationContracts)) {
    return rejectedTestArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready test closure must be backed by a validated test StageCollaborationContract.',
      'Ask test-manager to write .sdd/runs/<branch>/test/test-collaboration-contract-vN.md within StageWorkOrder constraints before closure.'
    );
  }

  const upstreamIssue = await validateAcceptedDoHandoff(projectRoot, input.partition, input.acceptedDoHandoff);
  if (upstreamIssue) {
    return rejectedTestArtifact(
      'not_accepted_missing_upstream',
      'missing_refs',
      upstreamIssue,
      'Refresh do-stage closure and provide a fresh do -> test handoff before test closure.'
    );
  }

  const execution = latestStageArtifact(input.registeredArtifacts, 'test_execution');
  if (!execution) {
    return rejectedTestArtifact(
      'not_accepted_missing_execution',
      'missing_refs',
      'Ready test closure must be backed by a registered test-runner execution artifact.',
      'Ask test-runner to write .sdd/runs/<branch>/test/test-execution-vN.md and register it before closure.'
    );
  }

  const validation = latestStageArtifact(input.registeredArtifacts, 'validation_evidence');
  if (!validation) {
    return rejectedTestArtifact(
      'not_accepted_missing_validation',
      'missing_refs',
      'Ready test closure must be backed by a registered validator evidence artifact.',
      'Ask validator to write .sdd/runs/<branch>/test/validation-vN.md and register it before closure.'
    );
  }

  const executionStatus = execution.frontmatter.status;
  const executionExitCode = execution.frontmatter.exitCode;
  if (executionStatus !== 'passed' || executionExitCode !== 0) {
    return rejectedTestArtifact(
      'not_accepted_failed_tests',
      'invalid_proposal',
      `Test execution ${execution.ref} status ${String(executionStatus)} with exitCode ${String(executionExitCode)} cannot close test stage.`,
      'Rerun failing test commands and register passing test execution evidence before closure.'
    );
  }

  const validationExecutionRef = executionRefFromValidation(validation);
  if (validationExecutionRef !== execution.ref) {
    return rejectedTestArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      `Validation evidence ${validation.ref} must reference execution evidence ${execution.ref}.`,
      'Refresh validation evidence so executionRef points at the registered test execution artifact.'
    );
  }
  const validationExecutionHash = validation.frontmatter.executionHash;
  if (validationExecutionHash !== execution.hash) {
    return rejectedTestArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Validation evidence execution hash mismatch for ${execution.ref}: expected ${String(validationExecutionHash)}, actual ${execution.hash}.`,
      'Refresh validation evidence with the current test execution hash before closure.'
    );
  }
  if (validation.frontmatter.status !== 'passed') {
    return rejectedTestArtifact(
      'not_accepted_failed_tests',
      'invalid_proposal',
      `Validation evidence ${validation.ref} status ${String(validation.frontmatter.status)} cannot close test stage.`,
      'Resolve validation failures and register passing validation evidence before closure.'
    );
  }
  if (validation.frontmatter.acceptanceMapped !== true) {
    return rejectedTestArtifact(
      'not_accepted_unmapped_acceptance',
      'invalid_proposal',
      `Validation evidence ${validation.ref} must declare acceptanceMapped: true.`,
      'Map validation evidence to accepted task/verify criteria before requesting test closure.'
    );
  }

  const manager = latestStageArtifact(input.registeredArtifacts, 'manager_closure_request');
  if (!manager) {
    return rejectedTestArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready test closure must be backed by a registered test-manager closure artifact.',
      'Ask test-manager to write .sdd/runs/<branch>/test/test-manager-vN.md and register it before closure.'
    );
  }
  if (manager.recommendation !== 'close_stage') {
    return rejectedTestArtifact(
      'not_accepted_rejected',
      'invalid_proposal',
      `Test-manager recommendation ${manager.recommendation ?? 'none'} cannot accept test evidence for goal-verify handoff.`,
      'Ask test-manager to submit a close_stage recommendation after test blockers are resolved.'
    );
  }

  const reviewByRef = manager.reviewRef
    ? input.registeredArtifacts.find((record) => record.kind === 'test_review' && record.ref === manager.reviewRef?.ref) ?? null
    : null;
  if (reviewByRef && manager.reviewHash !== reviewByRef.hash) {
    return rejectedTestArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Test-manager review hash mismatch for ${reviewByRef.ref}: expected ${manager.reviewHash ?? 'none'}, actual ${reviewByRef.hash}.`,
      'Refresh test-manager closure artifact so reviewRef/reviewHash point at the registered test review artifact.'
    );
  }
  const approvedReview = findStageReviewForManager(input.registeredArtifacts, manager, 'test_review');
  if (!approvedReview) {
    return rejectedTestArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      'Ready test closure must include a registered test-reviewer artifact referenced by test-manager.',
      'Ask test-reviewer to write .sdd/runs/<branch>/test/test-review-vN.md and ask test-manager to reference that review hash.'
    );
  }
  if (approvedReview.verdict !== 'approved' || approvedReview.blockingCount !== 0) {
    return rejectedTestArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      `Test-reviewer verdict ${approvedReview.verdict ?? 'none'} with ${approvedReview.blockingCount ?? 0} blockers cannot accept test evidence.`,
      'Resolve review blockers and register an approved test-reviewer artifact before closure.'
    );
  }
  if (manager.targetRef?.kind !== 'artifact' || manager.targetRef.ref !== validation.ref || approvedReview.targetRef?.kind !== 'artifact' || approvedReview.targetRef.ref !== validation.ref) {
    return rejectedTestArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      `Ready test closure must reference reviewed ${validation.ref} as the validation evidence artifact.`,
      'Refresh test-reviewer and test-manager artifacts so targetRef points at the validation evidence artifact.'
    );
  }

  const expectedHashes = [manager.targetHash, approvedReview.targetHash, manager.targetRef.hash, approvedReview.targetRef.hash].filter((hash): hash is string => Boolean(hash));
  const mismatchedHash = expectedHashes.find((hash) => hash !== validation.hash);
  if (mismatchedHash) {
    return rejectedTestArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Reviewed validation evidence hash mismatch for ${validation.ref}: expected ${mismatchedHash}, actual ${validation.hash}.`,
      'Refresh test-reviewer and test-manager artifacts with the current validation evidence hash before closure.'
    );
  }

  return {
    acceptedTestEvidenceRef: { kind: 'artifact', ref: validation.ref, hash: validation.hash },
    testAcceptanceStatus: 'accepted',
    testEvidenceHash: validation.hash,
    reasons: [`Runtime accepted reviewed test validation evidence ${validation.ref}.`]
  };
}

async function validateAcceptedGoalVerifyArtifact(projectRoot: string, input: GoalVerifyArtifactValidationInput): Promise<GoalVerifyArtifactValidationResult> {
  if (!input.required) {
    return {
      acceptedGoalVerificationRef: null,
      goalVerifyAcceptanceStatus: 'not_required_noop',
      goalVerificationHash: null,
      reasons: ['Goal verification was not required by this lifecycle decision.'],
      truthAlignment: null
    };
  }
  if (input.blocked) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_blocked',
      'blocked_lifecycle',
      'Lifecycle risk decision blocks goal-verify closure.',
      'Resolve lifecycle blockers before requesting goal-verify-stage closure.',
      'runtime-blocked'
    );
  }

  if (!latestValidatedStageCollaborationContract(input.registeredCollaborationContracts)) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready goal-verify closure must be backed by a validated goal-verify StageCollaborationContract.',
      'Ask goal-verify-manager to write .sdd/runs/<branch>/goal-verify/goal-verify-collaboration-contract-vN.md within StageWorkOrder constraints before closure.'
    );
  }

  const upstreamIssue = await validateAcceptedTestHandoff(projectRoot, input.partition, input.acceptedTestHandoff);
  if (upstreamIssue) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_missing_upstream',
      'missing_refs',
      upstreamIssue,
      'Refresh test-stage closure and provide a fresh test -> goal-verify handoff before goal-verify closure.'
    );
  }

  const verification = latestStageArtifact(input.registeredArtifacts, 'goal_verification');
  if (!verification) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_missing_verification',
      'missing_refs',
      'Ready goal-verify closure must be backed by a registered goal-validator verification artifact.',
      'Ask goal-validator to write .sdd/runs/<branch>/goal-verify/goal-verification-vN.md and register it before closure.'
    );
  }

  if (verification.frontmatter.status !== 'passed') {
    return rejectedGoalVerifyArtifact(
      'not_accepted_failed_verification',
      'invalid_proposal',
      `Goal verification ${verification.ref} status ${String(verification.frontmatter.status)} cannot close goal-verify stage.`,
      'Resolve goal verification failures and register passing goal verification evidence before closure.'
    );
  }
  if (verification.frontmatter.coverageComplete !== true) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_incomplete_coverage',
      'invalid_proposal',
      `Goal verification ${verification.ref} must declare coverageComplete: true.`,
      'Complete acceptance coverage before requesting goal-verify closure.'
    );
  }
  const durableGapCount = verification.frontmatter.durableGapCount;
  const openGapCount = verification.frontmatter.openGapCount;
  if ((typeof durableGapCount === 'number' && durableGapCount > 0) || (typeof openGapCount === 'number' && openGapCount > 0)) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_open_gap',
      'invalid_proposal',
      `Goal verification ${verification.ref} still declares open durable gaps.`,
      'Resolve durable gaps before requesting goal-verify closure.'
    );
  }

  const manager = latestStageArtifact(input.registeredArtifacts, 'manager_closure_request');
  if (!manager) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready goal-verify closure must be backed by a registered goal-verify-manager closure artifact.',
      'Ask goal-verify-manager to write .sdd/runs/<branch>/goal-verify/goal-verify-manager-vN.md and register it before closure.'
    );
  }
  if (manager.recommendation !== 'close_stage') {
    return rejectedGoalVerifyArtifact(
      'not_accepted_rejected',
      'invalid_proposal',
      `Goal-verify-manager recommendation ${manager.recommendation ?? 'none'} cannot accept goal verification for truthAlignment and ship readiness.`,
      'Ask goal-verify-manager to submit a close_stage recommendation after goal verification blockers are resolved.'
    );
  }

  const reviewByRef = manager.reviewRef
    ? input.registeredArtifacts.find((record) => record.kind === 'goal_review' && record.ref === manager.reviewRef?.ref) ?? null
    : null;
  if (reviewByRef && manager.reviewHash !== reviewByRef.hash) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Goal-verify-manager review hash mismatch for ${reviewByRef.ref}: expected ${manager.reviewHash ?? 'none'}, actual ${reviewByRef.hash}.`,
      'Refresh goal-verify-manager closure artifact so reviewRef/reviewHash point at the registered goal review artifact.'
    );
  }
  const approvedReview = findStageReviewForManager(input.registeredArtifacts, manager, 'goal_review');
  if (!approvedReview) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      'Ready goal-verify closure must include a registered goal-reviewer artifact referenced by goal-verify-manager.',
      'Ask goal-reviewer to write .sdd/runs/<branch>/goal-verify/goal-review-vN.md and ask goal-verify-manager to reference that review hash.'
    );
  }
  if (approvedReview.verdict !== 'approved' || approvedReview.blockingCount !== 0) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      `Goal-reviewer verdict ${approvedReview.verdict ?? 'none'} with ${approvedReview.blockingCount ?? 0} blockers cannot accept goal verification.`,
      'Resolve review blockers and register an approved goal-reviewer artifact before closure.'
    );
  }
  if (manager.targetRef?.kind !== 'artifact' || manager.targetRef.ref !== verification.ref || approvedReview.targetRef?.kind !== 'artifact' || approvedReview.targetRef.ref !== verification.ref) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      `Ready goal-verify closure must reference reviewed ${verification.ref} as the goal verification artifact.`,
      'Refresh goal-reviewer and goal-verify-manager artifacts so targetRef points at the goal verification artifact.'
    );
  }

  const expectedHashes = [manager.targetHash, approvedReview.targetHash, manager.targetRef.hash, approvedReview.targetRef.hash].filter((hash): hash is string => Boolean(hash));
  const mismatchedHash = expectedHashes.find((hash) => hash !== verification.hash);
  if (mismatchedHash) {
    return rejectedGoalVerifyArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Reviewed goal verification hash mismatch for ${verification.ref}: expected ${mismatchedHash}, actual ${verification.hash}.`,
      'Refresh goal-reviewer and goal-verify-manager artifacts with the current goal verification hash before closure.'
    );
  }

  return {
    acceptedGoalVerificationRef: { kind: 'artifact', ref: verification.ref, hash: verification.hash },
    goalVerifyAcceptanceStatus: 'accepted',
    goalVerificationHash: verification.hash,
    reasons: [`Runtime accepted reviewed goal verification evidence ${verification.ref}.`],
    truthAlignment: parseGoalVerifyTruthAlignment(verification)
  };
}


async function validateAcceptedShipReadinessArtifact(projectRoot: string, input: ShipReadinessValidationInput): Promise<ShipReadinessValidationResult> {
  if (!input.required) {
    return {
      acceptedShipReadinessRef: null,
      shipReadinessStatus: 'not_required_noop',
      shipReadinessHash: null,
      releaseDocumentRef: null,
      reasons: ['Ship was not required by this lifecycle decision.']
    };
  }
  if (input.blocked) {
    return rejectedShipReadinessArtifact(
      'not_accepted_blocked',
      'blocked_lifecycle',
      input.blockedReason ?? 'Lifecycle risk decision blocks ship closure.',
      'Resolve ship blockers before requesting ship-stage closure.',
      'runtime-blocked'
    );
  }

  if (!latestValidatedStageCollaborationContract(input.registeredCollaborationContracts)) {
    return rejectedShipReadinessArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready ship closure must be backed by a validated ship StageCollaborationContract.',
      'Ask ship-manager to write .sdd/runs/<branch>/ship/ship-collaboration-contract-vN.md within StageWorkOrder constraints before closure.'
    );
  }

  const truthAlignmentIssue = await validateAcceptedTruthAlignment(projectRoot, input.partition, input.truthAlignment);
  if (truthAlignmentIssue) {
    return rejectedShipReadinessArtifact(
      'not_accepted_missing_upstream',
      'missing_refs',
      truthAlignmentIssue,
      'Refresh goal-verify closure so runtime records an aligned truthAlignment projection before ship closure.'
    );
  }

  const authorityIssue = validateNoRuntimeAuthorityAttempts(input.registeredArtifacts);
  if (authorityIssue) {
    return rejectedShipReadinessArtifact(
      'not_accepted_authority_violation',
      'authority_violation',
      authorityIssue,
      'Remove workflow-authority attempts from ship evidence before requesting runtime closure.'
    );
  }

  const readiness = latestStageArtifact(input.registeredArtifacts, 'ship_readiness');
  if (!readiness) {
    return rejectedShipReadinessArtifact(
      'not_accepted_missing_readiness',
      'missing_refs',
      'Ready ship closure must be backed by a registered ship-validator readiness artifact.',
      'Ask ship-validator to write .sdd/runs/<branch>/ship/ship-readiness-vN.md and register it before closure.'
    );
  }
  if (readiness.frontmatter.status !== 'ready') {
    return rejectedShipReadinessArtifact(
      'not_accepted_rejected',
      'invalid_proposal',
      `Ship readiness ${readiness.ref} status ${String(readiness.frontmatter.status)} cannot mark the project ship-ready.`,
      'Resolve ship readiness failures and register ready ship evidence before closure.'
    );
  }
  const openBlockerCount = readinessBlockerCount(readiness);
  if (openBlockerCount > 0) {
    return rejectedShipReadinessArtifact(
      'not_accepted_open_blocker',
      'invalid_proposal',
      `Ship readiness ${readiness.ref} still declares ${openBlockerCount} open blockers.`,
      'Resolve doctor, capability, repair, gap, and migration blockers before requesting ship closure.'
    );
  }

  const releaseDocument = await parseShipReleaseDocumentRef(projectRoot, input.partition, readiness);
  if (releaseDocument.issue) {
    return rejectedShipReadinessArtifact(
      'not_accepted_release_drift',
      'invalid_proposal',
      releaseDocument.issue,
      'Refresh release documentation and ship readiness releaseRef/releaseHash before requesting ship closure.'
    );
  }

  const manager = latestStageArtifact(input.registeredArtifacts, 'manager_closure_request');
  if (!manager) {
    return rejectedShipReadinessArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      'Ready ship closure must be backed by a registered ship-manager closure artifact.',
      'Ask ship-manager to write .sdd/runs/<branch>/ship/ship-manager-vN.md and register it before closure.'
    );
  }
  if (manager.recommendation !== 'close_stage') {
    return rejectedShipReadinessArtifact(
      'not_accepted_rejected',
      'invalid_proposal',
      `Ship-manager recommendation ${manager.recommendation ?? 'none'} cannot mark the project ship-ready.`,
      'Ask ship-manager to submit a close_stage recommendation after ship blockers are resolved.'
    );
  }

  const reviewByRef = manager.reviewRef
    ? input.registeredArtifacts.find((record) => record.kind === 'release_review' && record.ref === manager.reviewRef?.ref) ?? null
    : null;
  if (reviewByRef && manager.reviewHash !== reviewByRef.hash) {
    return rejectedShipReadinessArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Ship-manager review hash mismatch for ${reviewByRef.ref}: expected ${manager.reviewHash ?? 'none'}, actual ${reviewByRef.hash}.`,
      'Refresh ship-manager closure artifact so reviewRef/reviewHash point at the registered release review artifact.'
    );
  }
  const approvedReview = findStageReviewForManager(input.registeredArtifacts, manager, 'release_review');
  if (!approvedReview) {
    return rejectedShipReadinessArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      'Ready ship closure must include a registered release-reviewer artifact referenced by ship-manager.',
      'Ask release-reviewer to write .sdd/runs/<branch>/ship/release-review-vN.md and ask ship-manager to reference that review hash.'
    );
  }
  if (approvedReview.verdict !== 'approved' || approvedReview.blockingCount !== 0) {
    return rejectedShipReadinessArtifact(
      'not_accepted_missing_review',
      'missing_required_review',
      `Release-reviewer verdict ${approvedReview.verdict ?? 'none'} with ${approvedReview.blockingCount ?? 0} blockers cannot mark the project ship-ready.`,
      'Resolve release review blockers and register an approved release-reviewer artifact before closure.'
    );
  }
  if (manager.targetRef?.kind !== 'artifact' || manager.targetRef.ref !== readiness.ref || approvedReview.targetRef?.kind !== 'artifact' || approvedReview.targetRef.ref !== readiness.ref) {
    return rejectedShipReadinessArtifact(
      'not_accepted_wrong_ref',
      'invalid_proposal',
      `Ready ship closure must reference reviewed ${readiness.ref} as the ship readiness artifact.`,
      'Refresh release-reviewer and ship-manager artifacts so targetRef points at the ship readiness artifact.'
    );
  }

  const expectedHashes = [manager.targetHash, approvedReview.targetHash, manager.targetRef.hash, approvedReview.targetRef.hash].filter((hash): hash is string => Boolean(hash));
  const mismatchedHash = expectedHashes.find((hash) => hash !== readiness.hash);
  if (mismatchedHash) {
    return rejectedShipReadinessArtifact(
      'not_accepted_hash_mismatch',
      'invalid_proposal',
      `Reviewed ship readiness hash mismatch for ${readiness.ref}: expected ${mismatchedHash}, actual ${readiness.hash}.`,
      'Refresh release-reviewer and ship-manager artifacts with the current ship readiness hash before closure.'
    );
  }

  return {
    acceptedShipReadinessRef: { kind: 'artifact', ref: readiness.ref, hash: readiness.hash },
    shipReadinessStatus: 'accepted',
    shipReadinessHash: readiness.hash,
    releaseDocumentRef: releaseDocument.ref,
    reasons: [`Runtime accepted reviewed ship readiness evidence ${readiness.ref}.`]
  };
}

async function validateAcceptedPlanHandoff(projectRoot: string, partition: string, handoff: WorkflowHandoff | null): Promise<string | null> {
  const expectedPlanRef = `specs/${partition}/plan.md`;
  if (!handoff) {
    return 'Tasks closure requires a recorded plan -> tasks handoff.';
  }
  if (handoff.fromStage !== 'plan' || handoff.toStage !== 'tasks' || handoff.status === 'blocked' || handoff.status === 'rejected') {
    return 'Tasks closure requires a non-blocking plan -> tasks handoff.';
  }
  const acceptedPlanRef = handoff.requiredInputRefs.find((inputRef) => inputRef.kind === 'document' && inputRef.ref === expectedPlanRef)
    ?? handoff.outputRefs.find((outputRef) => outputRef.kind === 'document' && outputRef.ref === expectedPlanRef);
  if (!acceptedPlanRef?.hash) {
    return `Plan -> tasks handoff must carry accepted ${expectedPlanRef} with a content hash.`;
  }
  const planContent = await readOptionalText(path.join(projectRoot, 'specs', partition, 'plan.md'));
  if (planContent === null) {
    return `Accepted upstream plan artifact is missing at ${expectedPlanRef}.`;
  }
  const currentPlanHash = hashDocumentContent(planContent);
  if (acceptedPlanRef.hash !== currentPlanHash) {
    return `Accepted upstream plan hash is stale for ${expectedPlanRef}: expected ${acceptedPlanRef.hash}, actual ${currentPlanHash}.`;
  }
  return null;
}

async function validateAcceptedTasksHandoff(projectRoot: string, partition: string, handoff: WorkflowHandoff | null): Promise<string | null> {
  const expectedTasksRef = `specs/${partition}/tasks.md`;
  if (!handoff) {
    return 'Verifies closure requires a recorded tasks -> verifies handoff.';
  }
  if (handoff.fromStage !== 'tasks' || handoff.toStage !== 'verifies' || handoff.status === 'blocked' || handoff.status === 'rejected') {
    return 'Verifies closure requires a non-blocking tasks -> verifies handoff.';
  }
  const acceptedTasksRef = handoff.requiredInputRefs.find((inputRef) => inputRef.kind === 'document' && inputRef.ref === expectedTasksRef)
    ?? handoff.outputRefs.find((outputRef) => outputRef.kind === 'document' && outputRef.ref === expectedTasksRef);
  if (!acceptedTasksRef?.hash) {
    return `Tasks -> verifies handoff must carry accepted ${expectedTasksRef} with a content hash.`;
  }
  const tasksContent = await readOptionalText(path.join(projectRoot, 'specs', partition, 'tasks.md'));
  if (tasksContent === null) {
    return `Accepted upstream tasks artifact is missing at ${expectedTasksRef}.`;
  }
  const currentTasksHash = hashDocumentContent(tasksContent);
  if (acceptedTasksRef.hash !== currentTasksHash) {
    return `Accepted upstream tasks hash is stale for ${expectedTasksRef}: expected ${acceptedTasksRef.hash}, actual ${currentTasksHash}.`;
  }
  return null;
}

async function validateAcceptedVerifyHandoff(projectRoot: string, partition: string, handoff: WorkflowHandoff | null): Promise<string | null> {
  const expectedVerifyRef = `specs/${partition}/verify.md`;
  if (!handoff) {
    return 'Do closure requires a recorded verifies -> do handoff.';
  }
  if (handoff.fromStage !== 'verifies' || handoff.toStage !== 'do' || handoff.status === 'blocked' || handoff.status === 'rejected') {
    return 'Do closure requires a non-blocking verifies -> do handoff.';
  }
  const acceptedVerifyRef = handoff.requiredInputRefs.find((inputRef) => inputRef.kind === 'document' && inputRef.ref === expectedVerifyRef)
    ?? handoff.outputRefs.find((outputRef) => outputRef.kind === 'document' && outputRef.ref === expectedVerifyRef);
  if (!acceptedVerifyRef?.hash) {
    return `Verifies -> do handoff must carry accepted ${expectedVerifyRef} with a content hash.`;
  }
  const verifyContent = await readOptionalText(path.join(projectRoot, 'specs', partition, 'verify.md'));
  if (verifyContent === null) {
    return `Accepted upstream verify artifact is missing at ${expectedVerifyRef}.`;
  }
  const currentVerifyHash = hashDocumentContent(verifyContent);
  if (acceptedVerifyRef.hash !== currentVerifyHash) {
    return `Accepted upstream verify hash is stale for ${expectedVerifyRef}: expected ${acceptedVerifyRef.hash}, actual ${currentVerifyHash}.`;
  }
  return null;
}

async function validateAcceptedDoHandoff(projectRoot: string, partition: string, handoff: WorkflowHandoff | null): Promise<string | null> {
  if (!handoff) {
    return 'Test closure requires a recorded do -> test handoff.';
  }
  if (handoff.fromStage !== 'do' || handoff.toStage !== 'test' || handoff.status === 'blocked' || handoff.status === 'rejected') {
    return 'Test closure requires a non-blocking do -> test handoff.';
  }
  const acceptedImplementationRef = handoff.requiredInputRefs.find((inputRef) => inputRef.kind === 'artifact' && inputRef.ref.startsWith(`.sdd/runs/${partition}/do/implementation-`))
    ?? handoff.outputRefs.find((outputRef) => outputRef.kind === 'artifact' && outputRef.ref.startsWith(`.sdd/runs/${partition}/do/implementation-`));
  if (!acceptedImplementationRef?.hash) {
    return `Do -> test handoff must carry accepted .sdd/runs/${partition}/do/implementation-vN.md with a content hash.`;
  }
  return validateHandoffInputHashes(projectRoot, handoff.requiredInputRefs);
}

async function validateAcceptedTestHandoff(projectRoot: string, partition: string, handoff: WorkflowHandoff | null): Promise<string | null> {
  if (!handoff) {
    return 'Goal-verify closure requires a recorded test -> goal-verify handoff.';
  }
  if (handoff.fromStage !== 'test' || handoff.toStage !== 'goal-verify' || handoff.status === 'blocked' || handoff.status === 'rejected') {
    return 'Goal-verify closure requires a non-blocking test -> goal-verify handoff.';
  }
  const acceptedTestRef = handoff.requiredInputRefs.find((inputRef) => inputRef.kind === 'artifact' && inputRef.ref.startsWith(`.sdd/runs/${partition}/test/validation-`))
    ?? handoff.outputRefs.find((outputRef) => outputRef.kind === 'artifact' && outputRef.ref.startsWith(`.sdd/runs/${partition}/test/validation-`));
  if (!acceptedTestRef?.hash) {
    return `Test -> goal-verify handoff must carry accepted .sdd/runs/${partition}/test/validation-vN.md with a content hash.`;
  }
  return validateHandoffInputHashes(projectRoot, handoff.requiredInputRefs);
}


async function validateAcceptedSpecHandoff(projectRoot: string, partition: string, handoff: WorkflowHandoff | null): Promise<string | null> {
  const expectedSpecRef = `specs/${partition}/spec.md`;
  if (!handoff) {
    return 'Plan closure requires a recorded spec -> plan handoff.';
  }
  if (handoff.fromStage !== 'spec' || handoff.toStage !== 'plan' || handoff.status === 'blocked' || handoff.status === 'rejected') {
    return 'Plan closure requires a non-blocking spec -> plan handoff.';
  }
  const acceptedSpecRef = handoff.requiredInputRefs.find((inputRef) => inputRef.kind === 'document' && inputRef.ref === expectedSpecRef)
    ?? handoff.outputRefs.find((outputRef) => outputRef.kind === 'document' && outputRef.ref === expectedSpecRef);
  if (!acceptedSpecRef?.hash) {
    return `Spec -> plan handoff must carry accepted ${expectedSpecRef} with a content hash.`;
  }
  const specContent = await readOptionalText(path.join(projectRoot, 'specs', partition, 'spec.md'));
  if (specContent === null) {
    return `Accepted upstream spec artifact is missing at ${expectedSpecRef}.`;
  }
  const currentSpecHash = hashDocumentContent(specContent);
  if (acceptedSpecRef.hash !== currentSpecHash) {
    return `Accepted upstream spec hash is stale for ${expectedSpecRef}: expected ${acceptedSpecRef.hash}, actual ${currentSpecHash}.`;
  }
  return null;
}

function rejectedPlanArtifact(planAcceptanceStatus: Exclude<PlanArtifactAcceptanceStatus, 'accepted' | 'not_required_noop'>, reasonCode: RuntimeProposalRejectionReason, explanation: string, requiredNextAction: string, fallbackRoute: RuntimeProposalRejection['fallbackRoute'] = 'revise-proposal'): PlanArtifactValidationResult {
  return {
    acceptedPlanRef: null,
    planAcceptanceStatus,
    planHash: null,
    planContractHash: null,
    reasons: [explanation],
    rejectionIssue: {
      reasonCode,
      explanation,
      requiredNextAction,
      fallbackRoute
    }
  };
}

function rejectedTasksArtifact(tasksAcceptanceStatus: Exclude<TasksArtifactAcceptanceStatus, 'accepted' | 'not_required_noop'>, reasonCode: RuntimeProposalRejectionReason, explanation: string, requiredNextAction: string, fallbackRoute: RuntimeProposalRejection['fallbackRoute'] = 'revise-proposal'): TasksArtifactValidationResult {
  return {
    acceptedTasksRef: null,
    tasksAcceptanceStatus,
    tasksHash: null,
    tasksContractHash: null,
    reasons: [explanation],
    rejectionIssue: {
      reasonCode,
      explanation,
      requiredNextAction,
      fallbackRoute
    }
  };
}

function rejectedVerifyArtifact(verifyAcceptanceStatus: Exclude<VerifiesArtifactAcceptanceStatus, 'accepted' | 'not_required_noop'>, reasonCode: RuntimeProposalRejectionReason, explanation: string, requiredNextAction: string, fallbackRoute: RuntimeProposalRejection['fallbackRoute'] = 'revise-proposal'): VerifiesArtifactValidationResult {
  return {
    acceptedVerifyRef: null,
    verifyAcceptanceStatus,
    verifyHash: null,
    verifyContractHash: null,
    reasons: [explanation],
    rejectionIssue: {
      reasonCode,
      explanation,
      requiredNextAction,
      fallbackRoute
    }
  };
}

function rejectedDoArtifact(implementationAcceptanceStatus: Exclude<DoArtifactAcceptanceStatus, 'accepted' | 'not_required_noop'>, reasonCode: RuntimeProposalRejectionReason, explanation: string, requiredNextAction: string, fallbackRoute: RuntimeProposalRejection['fallbackRoute'] = 'revise-proposal'): DoArtifactValidationResult {
  return {
    acceptedImplementationRef: null,
    implementationAcceptanceStatus,
    implementationHash: null,
    changedFileRefs: [],
    reasons: [explanation],
    rejectionIssue: {
      reasonCode,
      explanation,
      requiredNextAction,
      fallbackRoute
    }
  };
}

function rejectedTestArtifact(testAcceptanceStatus: Exclude<TestArtifactAcceptanceStatus, 'accepted' | 'not_required_noop'>, reasonCode: RuntimeProposalRejectionReason, explanation: string, requiredNextAction: string, fallbackRoute: RuntimeProposalRejection['fallbackRoute'] = 'revise-proposal'): TestArtifactValidationResult {
  return {
    acceptedTestEvidenceRef: null,
    testAcceptanceStatus,
    testEvidenceHash: null,
    reasons: [explanation],
    rejectionIssue: {
      reasonCode,
      explanation,
      requiredNextAction,
      fallbackRoute
    }
  };
}

function rejectedGoalVerifyArtifact(goalVerifyAcceptanceStatus: Exclude<GoalVerifyArtifactAcceptanceStatus, 'accepted' | 'not_required_noop'>, reasonCode: RuntimeProposalRejectionReason, explanation: string, requiredNextAction: string, fallbackRoute: RuntimeProposalRejection['fallbackRoute'] = 'revise-proposal'): GoalVerifyArtifactValidationResult {
  return {
    acceptedGoalVerificationRef: null,
    goalVerifyAcceptanceStatus,
    goalVerificationHash: null,
    reasons: [explanation],
    truthAlignment: null,
    rejectionIssue: {
      reasonCode,
      explanation,
      requiredNextAction,
      fallbackRoute
    }
  };
}


function parseGoalVerifyTruthAlignment(verification: RegisteredStageArtifact): GoalVerifyTruthAlignmentObservation {
  const status = enumFrontmatter(verification.frontmatter, 'truthAlignmentStatus', TRUTH_ALIGNMENT_STATUSES);
  const semanticImpact = enumFrontmatter(verification.frontmatter, 'semanticImpact', TRUTH_ALIGNMENT_SEMANTIC_IMPACTS);
  const ownerStage = enumFrontmatter(verification.frontmatter, 'ownerStage', TRUTH_ALIGNMENT_OWNER_STAGES);
  const invalidatesStages = stageListFrontmatter(verification.frontmatter, 'invalidatesStages');
  const staleRefs = runtimeRefListFrontmatter(verification.frontmatter, 'staleRefs');
  const reasons = stringListFrontmatter(verification.frontmatter, 'truthAlignmentReasons');
  return {
    status,
    ownerStage,
    semanticImpact,
    staleRefs,
    invalidatesStages,
    reasons
  };
}

function enumFrontmatter<TValue extends string>(frontmatter: Record<string, unknown>, key: string, allowed: readonly TValue[]): TValue | null {
  const value = frontmatter[key];
  if (value === undefined || value === null || value === '') {
    return null;
  }
  if (typeof value !== 'string' || !allowed.includes(value as TValue)) {
    return null;
  }
  return value as TValue;
}

function stringListFrontmatter(frontmatter: Record<string, unknown>, key: string): string[] {
  const value = frontmatter[key];
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
}

function stageListFrontmatter(frontmatter: Record<string, unknown>, key: string): SddStage[] | null {
  const values = stringListFrontmatter(frontmatter, key);
  if (values.length === 0) {
    return null;
  }
  const allowed = new Set<SddStage>(['spec', 'plan', 'tasks', 'verifies', 'do', 'test', 'goal-verify', 'ship']);
  return values.filter((value): value is SddStage => allowed.has(value as SddStage));
}

function runtimeRefListFrontmatter(frontmatter: Record<string, unknown>, key: string): RuntimeRef[] {
  const value = frontmatter[key];
  if (!Array.isArray(value)) {
    return [];
  }
  const refs: RuntimeRef[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      continue;
    }
    const entry = item as Record<string, unknown>;
    if (typeof entry.ref !== 'string' || entry.ref.length === 0) {
      continue;
    }
    const kind = typeof entry.kind === 'string' ? entry.kind as RuntimeRef['kind'] : entry.ref.startsWith('.sdd/runs/') ? 'artifact' : entry.ref.startsWith('specs/') ? 'document' : 'external';
    refs.push({ kind, ref: entry.ref, hash: typeof entry.hash === 'string' && entry.hash.length > 0 ? entry.hash : undefined });
  }
  return refs;
}

function rejectedShipReadinessArtifact(shipReadinessStatus: Exclude<ShipReadinessAcceptanceStatus, 'accepted' | 'not_required_noop'>, reasonCode: RuntimeProposalRejectionReason, explanation: string, requiredNextAction: string, fallbackRoute: RuntimeProposalRejection['fallbackRoute'] = 'revise-proposal'): ShipReadinessValidationResult {
  return {
    acceptedShipReadinessRef: null,
    shipReadinessStatus,
    shipReadinessHash: null,
    releaseDocumentRef: null,
    reasons: [explanation],
    rejectionIssue: {
      reasonCode,
      explanation,
      requiredNextAction,
      fallbackRoute
    }
  };
}


async function parseShipReleaseDocumentRef(projectRoot: string, partition: string, readiness: RegisteredStageArtifact): Promise<{ ref: RuntimeRef | null; issue: string | null }> {
  const rawRef = readiness.frontmatter.releaseRef;
  const hash = readiness.frontmatter.releaseHash;
  if (rawRef === undefined || rawRef === null || rawRef === '') {
    return { ref: null, issue: null };
  }
  if (typeof rawRef !== 'string' || typeof hash !== 'string' || hash.length === 0) {
    return { ref: null, issue: `Ship readiness ${readiness.ref} releaseRef requires a non-empty releaseHash.` };
  }
  const normalizedRef = normalizePortablePath(rawRef);
  if (!normalizedRef || normalizedRef === '.' || normalizedRef === '..' || normalizedRef.includes('..') || path.isAbsolute(rawRef) || !normalizedRef.startsWith(`specs/${partition}/`)) {
    return { ref: null, issue: `Ship readiness ${readiness.ref} release document ref is unsafe or outside the branch docs: ${rawRef}` };
  }
  const filePath = path.resolve(projectRoot, normalizedRef);
  const projectPath = path.resolve(projectRoot);
  if (!filePath.startsWith(`${projectPath}${path.sep}`)) {
    return { ref: null, issue: `Ship readiness ${readiness.ref} release document ref escapes project root: ${rawRef}` };
  }
  const content = await readOptionalText(filePath);
  if (content === null) {
    return { ref: null, issue: `Release document is missing at ${normalizedRef}.` };
  }
  const currentHash = hashDocumentContent(content);
  if (hash !== currentHash) {
    return { ref: null, issue: `Release document hash is stale for ${normalizedRef}: expected ${hash}, actual ${currentHash}.` };
  }
  return { ref: { kind: 'document', ref: normalizedRef, hash }, issue: null };
}

async function validateAcceptedTruthAlignment(projectRoot: string, partition: string, truthAlignment: TruthAlignmentProjection | null): Promise<string | null> {
  if (!truthAlignment) {
    return 'Ship closure requires a recorded aligned truthAlignment projection from goal-verify.';
  }
  if (truthAlignment.contract !== TRUTH_ALIGNMENT_CONTRACT || truthAlignment.sourceStage !== 'goal-verify') {
    return 'Ship closure requires a valid goal-verify truthAlignment projection.';
  }
  if (truthAlignment.status !== 'aligned') {
    const reasons = truthAlignment.reasons.length > 0 ? `: ${truthAlignment.reasons.join('; ')}` : '';
    return `Ship closure requires aligned truthAlignment; current status is ${truthAlignment.status}${reasons}.`;
  }
  if (truthAlignment.semanticImpact === 'material') {
    return 'Ship closure requires material truth drift to be reconciled before ship.';
  }
  if (truthAlignment.staleRefs.length > 0) {
    return `Ship closure requires fresh truthAlignment refs; stale refs: ${truthAlignment.staleRefs.map((ref) => ref.ref).join(', ')}.`;
  }
  if (truthAlignment.invalidatesStages.includes('ship')) {
    return 'Ship closure requires truthAlignment that does not invalidate ship.';
  }
  const acceptedGoalVerifyRef = truthAlignment.acceptedRealityRefs.find((ref) => ref.kind === 'artifact' && ref.ref.startsWith(`.sdd/runs/${partition}/goal-verify/goal-verification-`));
  if (!acceptedGoalVerifyRef?.hash) {
    return `TruthAlignment must carry accepted .sdd/runs/${partition}/goal-verify/goal-verification-vN.md with a content hash.`;
  }
  return validateTruthAlignmentRefHashes(projectRoot, [...truthAlignment.declaredTruthRefs, ...truthAlignment.acceptedRealityRefs]);
}

async function validateTruthAlignmentRefHashes(projectRoot: string, refs: RuntimeRef[]): Promise<string | null> {
  for (const ref of refs) {
    if (!ref.hash || ref.kind === 'projection' || ref.kind === 'run') {
      continue;
    }
    const normalized = normalizePortablePath(ref.ref);
    if (!normalized || normalized === '.' || normalized === '..' || normalized.includes('..') || path.isAbsolute(ref.ref)) {
      return `TruthAlignment accepted reality ref is unsafe: ${ref.ref}`;
    }
    const filePath = path.resolve(projectRoot, normalized);
    const projectPath = path.resolve(projectRoot);
    if (!filePath.startsWith(`${projectPath}${path.sep}`)) {
      return `TruthAlignment accepted reality ref escapes project root: ${ref.ref}`;
    }
    const content = await readOptionalText(filePath);
    if (content === null) {
      return `TruthAlignment accepted reality ref is missing at ${ref.ref}.`;
    }
    const currentHash = hashDocumentContent(content);
    if (ref.hash !== currentHash) {
      return `TruthAlignment accepted reality ref hash is stale for ${ref.ref}: expected ${ref.hash}, actual ${currentHash}.`;
    }
  }
  return null;
}


function validateNoRuntimeAuthorityAttempts(records: RegisteredStageArtifact[]): string | null {
  const forbidden = new Set<SpecProposalAuthorityAttempt>(['stage_pass', 'risk_decision', 'gate_pass', 'ship_ready', 'truth_alignment_approved']);
  for (const record of records) {
    const value = record.frontmatter.authorityAttempts;
    if (!Array.isArray(value)) {
      continue;
    }
    const attempts = value.filter((attempt): attempt is SpecProposalAuthorityAttempt => typeof attempt === 'string' && forbidden.has(attempt as SpecProposalAuthorityAttempt));
    if (attempts.length > 0) {
      return `Ship artifact ${record.ref} attempted workflow authority: ${attempts.join(', ')}.`;
    }
  }
  return null;
}

function shipBlockerCount(decision: LifecycleRiskDecision): number {
  return decision.requiredEvidence.filter((evidence) => evidence.requiredBefore === 'ship' && evidence.refs.length === 0).length;
}

function readinessBlockerCount(readiness: RegisteredStageArtifact): number {
  return numericFrontmatter(readiness.frontmatter, 'doctorBlockerCount')
    + numericFrontmatter(readiness.frontmatter, 'capabilityBlockerCount')
    + numericFrontmatter(readiness.frontmatter, 'repairBlockerCount')
    + numericFrontmatter(readiness.frontmatter, 'gapBlockerCount')
    + numericFrontmatter(readiness.frontmatter, 'migrationBlockerCount')
    + numericFrontmatter(readiness.frontmatter, 'openBlockerCount');
}

function numericFrontmatter(frontmatter: Record<string, unknown>, key: string): number {
  const value = frontmatter[key];
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : 0;
}

function executionRefFromValidation(validation: RegisteredStageArtifact): string | null {
  const value = validation.frontmatter.executionRef;
  if (typeof value !== 'string' || value.length === 0) {
    return null;
  }
  try {
    return normalizeBranchStageEvidenceRef(value);
  } catch {
    return null;
  }
}

async function validateHandoffInputHashes(projectRoot: string, inputRefs: RuntimeRef[]): Promise<string | null> {
  for (const ref of inputRefs) {
    if (!ref.hash) {
      continue;
    }
    const normalized = normalizePortablePath(ref.ref);
    if (!normalized || normalized === '.' || normalized === '..' || normalized.includes('..') || path.isAbsolute(ref.ref)) {
      return `Handoff input ref is unsafe: ${ref.ref}`;
    }
    const filePath = path.resolve(projectRoot, normalized);
    const projectPath = path.resolve(projectRoot);
    if (!filePath.startsWith(`${projectPath}${path.sep}`)) {
      return `Handoff input ref escapes project root: ${ref.ref}`;
    }
    const content = await readOptionalText(filePath);
    if (content === null) {
      return `Accepted do handoff input is missing at ${ref.ref}.`;
    }
    const currentHash = hashDocumentContent(content);
    if (ref.hash !== currentHash) {
      return `Accepted do handoff input hash is stale for ${ref.ref}: expected ${ref.hash}, actual ${currentHash}.`;
    }
  }
  return null;
}

function findStageReviewForManager(records: RegisteredStageArtifact[], manager: RegisteredStageArtifact, reviewKind: RegisteredStageArtifact['kind']): RegisteredStageArtifact | null {
  if (manager.reviewRef) {
    return records.find((record) => record.kind === reviewKind && record.ref === manager.reviewRef?.ref && record.hash === manager.reviewHash) ?? null;
  }
  return latestStageArtifact(records, reviewKind);
}

function parseImplementationChangedFileRefs(implementation: RegisteredStageArtifact): { refs: RuntimeRef[]; issue: string | null } {
  const value = implementation.frontmatter.changedFiles;
  if (!Array.isArray(value) || value.length === 0) {
    return { refs: [], issue: `Implementation evidence ${implementation.ref} must declare non-empty changedFiles frontmatter.` };
  }
  const refs: RuntimeRef[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { refs: [], issue: `Implementation evidence ${implementation.ref} has an invalid changedFiles entry.` };
    }
    const entry = item as Record<string, unknown>;
    const rawRef = entry.ref;
    const hash = entry.hash;
    if (typeof rawRef !== 'string' || rawRef.length === 0 || typeof hash !== 'string' || hash.length === 0) {
      return { refs: [], issue: `Implementation evidence ${implementation.ref} changedFiles entries must include ref and hash.` };
    }
    const normalizedRef = normalizeChangedFileRef(rawRef);
    if (!normalizedRef) {
      return { refs: [], issue: `Implementation evidence ${implementation.ref} changed file ref is unsafe: ${rawRef}` };
    }
    refs.push({ kind: 'evidence', ref: normalizedRef, hash });
  }
  return { refs, issue: null };
}

function normalizeChangedFileRef(value: string): string | null {
  const normalized = normalizePortablePath(value);
  if (!normalized || normalized === '.' || normalized === '..' || normalized.includes('..') || path.isAbsolute(value)) {
    return null;
  }
  if (normalized.startsWith('.sdd/runs/') || normalized.startsWith('runs/') || isCanonicalSddDocumentRef(normalized)) {
    return null;
  }
  return normalized;
}

function validateAllowedChangedFileRefs(changedFileRefs: RuntimeRef[], allowedChangedFileRefs: string[] | undefined): string | null {
  if (!allowedChangedFileRefs || allowedChangedFileRefs.length === 0) {
    return null;
  }
  const allowedExact = new Set<string>();
  const allowedPatterns: RegExp[] = [];
  for (const value of allowedChangedFileRefs) {
    const normalized = value.includes('*') ? normalizeChangedFilePattern(value) : normalizeChangedFileRef(value);
    if (!normalized) {
      return `Allowed changed-file ref is unsafe: ${value}`;
    }
    if (normalized.includes('*')) {
      allowedPatterns.push(changedFilePatternRegex(normalized));
    } else {
      allowedExact.add(normalized);
    }
  }
  const outsideBoundary = changedFileRefs.find((ref) => !allowedExact.has(ref.ref) && !allowedPatterns.some((pattern) => pattern.test(ref.ref)));
  return outsideBoundary ? `Changed file ${outsideBoundary.ref} is outside the allowed do-stage task boundary.` : null;
}

function normalizeChangedFilePattern(value: string): string | null {
  const normalized = normalizePortablePath(value);
  if (!normalized || normalized === '.' || normalized === '..' || normalized.includes('..') || path.isAbsolute(value)) {
    return null;
  }
  if (normalized.startsWith('.sdd/runs/') || normalized.startsWith('runs/') || isCanonicalSddDocumentRef(normalized)) {
    return null;
  }
  return normalized;
}

function isCanonicalSddDocumentRef(normalizedRef: string): boolean {
  return /^specs\/[^/]+\/(spec|plan|tasks|verify)\.md$/.test(normalizedRef);
}

function changedFilePatternRegex(pattern: string): RegExp {
  return new RegExp(`^${escapeRegex(pattern).replace(/\\\*/g, '[^/]*')}$`);
}

async function validateChangedFileHashes(projectRoot: string, changedFileRefs: RuntimeRef[]): Promise<string | null> {
  for (const ref of changedFileRefs) {
    const filePath = path.resolve(projectRoot, ref.ref);
    const projectPath = path.resolve(projectRoot);
    if (!filePath.startsWith(`${projectPath}${path.sep}`)) {
      return `Changed file ref escapes project root: ${ref.ref}`;
    }
    const content = await readOptionalText(filePath);
    if (content === null) {
      return `Changed file ${ref.ref} is missing from the workspace.`;
    }
    const currentHash = hashDocumentContent(content);
    if (ref.hash !== currentHash) {
      return `Changed file hash is stale for ${ref.ref}: expected ${ref.hash}, actual ${currentHash}.`;
    }
  }
  return null;
}

function buildPlanClosureStageRun(scope: RuntimeScope, runId: string, workOrder: PlanStageWorkOrder | null, health: StageCollaborationHealth, input: { outputRefs: RuntimeRef[]; decisionRefs: RuntimeRef[]; inputRefs: RuntimeRef[]; generatedAt: string; rejectionReason: string | null }): StageRun {
  const status = health === 'ready_for_tasks'
    ? 'completed'
    : health === 'no-op'
      ? 'skipped'
      : 'blocked';
  return {
    contract: STAGE_RUN_CONTRACT_VERSION,
    id: stableId('stage-run-plan', scope, runId, input.generatedAt),
    scope,
    stage: 'plan',
    ownerAgent: workOrder?.stageManager ?? 'runtime',
    coMainAgents: workOrder?.agentTeam ?? [],
    status,
    inputRefs: input.inputRefs,
    outputRefs: input.outputRefs,
    decisionRefs: input.decisionRefs,
    blockingReasons: status === 'blocked' ? [input.rejectionReason ?? `Plan adjudication health is ${health}.`] : [],
    createdAt: input.generatedAt,
    updatedAt: input.generatedAt
  };
}

function buildPlanWorkflowHandoff(scope: RuntimeScope, decision: LifecycleRiskDecision, input: { outputRefs: RuntimeRef[]; requiredInputRefs: RuntimeRef[]; riskDecisionRef: RuntimeRef; evidenceRefs: RuntimeRef[]; generatedAt: string }): WorkflowHandoff {
  return {
    contract: WORKFLOW_HANDOFF_CONTRACT_VERSION,
    id: stableId('plan-tasks-handoff', scope, 'closure', input.generatedAt),
    scope,
    fromStage: 'plan',
    toStage: 'tasks',
    fromAgent: PLAN_STAGE_MANAGER,
    toAgent: 'tasks-stage-runtime',
    status: decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' ? 'blocked' : 'proposed',
    outputRefs: input.outputRefs,
    requiredInputRefs: input.requiredInputRefs,
    riskDecisionRef: input.riskDecisionRef,
    evidenceRefs: input.evidenceRefs,
    openQuestions: [],
    blockingGaps: [],
    createdAt: input.generatedAt
  };
}

function buildTasksClosureStageRun(scope: RuntimeScope, runId: string, workOrder: TasksStageWorkOrder | null, health: StageCollaborationHealth, input: { outputRefs: RuntimeRef[]; decisionRefs: RuntimeRef[]; inputRefs: RuntimeRef[]; generatedAt: string; rejectionReason: string | null }): StageRun {
  const status = health === 'ready_for_verifies'
    ? 'completed'
    : health === 'no-op'
      ? 'skipped'
      : 'blocked';
  return {
    contract: STAGE_RUN_CONTRACT_VERSION,
    id: stableId('stage-run-tasks', scope, runId, input.generatedAt),
    scope,
    stage: 'tasks',
    ownerAgent: workOrder?.stageManager ?? 'runtime',
    coMainAgents: workOrder?.agentTeam ?? [],
    status,
    inputRefs: input.inputRefs,
    outputRefs: input.outputRefs,
    decisionRefs: input.decisionRefs,
    blockingReasons: status === 'blocked' ? [input.rejectionReason ?? `Tasks adjudication health is ${health}.`] : [],
    createdAt: input.generatedAt,
    updatedAt: input.generatedAt
  };
}

function buildTasksWorkflowHandoff(scope: RuntimeScope, decision: LifecycleRiskDecision, input: { outputRefs: RuntimeRef[]; requiredInputRefs: RuntimeRef[]; riskDecisionRef: RuntimeRef; evidenceRefs: RuntimeRef[]; generatedAt: string }): WorkflowHandoff {
  return {
    contract: WORKFLOW_HANDOFF_CONTRACT_VERSION,
    id: stableId('tasks-verifies-handoff', scope, 'closure', input.generatedAt),
    scope,
    fromStage: 'tasks',
    toStage: 'verifies',
    fromAgent: TASKS_STAGE_MANAGER,
    toAgent: 'verifies-stage-runtime',
    status: decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' ? 'blocked' : 'proposed',
    outputRefs: input.outputRefs,
    requiredInputRefs: input.requiredInputRefs,
    riskDecisionRef: input.riskDecisionRef,
    evidenceRefs: input.evidenceRefs,
    openQuestions: [],
    blockingGaps: [],
    createdAt: input.generatedAt
  };
}

function buildVerifiesClosureStageRun(scope: RuntimeScope, runId: string, workOrder: VerifiesStageWorkOrder | null, health: StageCollaborationHealth, input: { outputRefs: RuntimeRef[]; decisionRefs: RuntimeRef[]; inputRefs: RuntimeRef[]; generatedAt: string; rejectionReason: string | null }): StageRun {
  const status = health === 'ready_for_do'
    ? 'completed'
    : health === 'no-op'
      ? 'skipped'
      : 'blocked';
  return {
    contract: STAGE_RUN_CONTRACT_VERSION,
    id: stableId('stage-run-verifies', scope, runId, input.generatedAt),
    scope,
    stage: 'verifies',
    ownerAgent: workOrder?.stageManager ?? 'runtime',
    coMainAgents: workOrder?.agentTeam ?? [],
    status,
    inputRefs: input.inputRefs,
    outputRefs: input.outputRefs,
    decisionRefs: input.decisionRefs,
    blockingReasons: status === 'blocked' ? [input.rejectionReason ?? `Verifies adjudication health is ${health}.`] : [],
    createdAt: input.generatedAt,
    updatedAt: input.generatedAt
  };
}

function buildVerifiesWorkflowHandoff(scope: RuntimeScope, decision: LifecycleRiskDecision, input: { outputRefs: RuntimeRef[]; requiredInputRefs: RuntimeRef[]; riskDecisionRef: RuntimeRef; evidenceRefs: RuntimeRef[]; generatedAt: string }): WorkflowHandoff {
  return {
    contract: WORKFLOW_HANDOFF_CONTRACT_VERSION,
    id: stableId('verifies-do-handoff', scope, 'closure', input.generatedAt),
    scope,
    fromStage: 'verifies',
    toStage: 'do',
    fromAgent: VERIFIES_STAGE_MANAGER,
    toAgent: 'do-stage-runtime',
    status: decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' ? 'blocked' : 'proposed',
    outputRefs: input.outputRefs,
    requiredInputRefs: input.requiredInputRefs,
    riskDecisionRef: input.riskDecisionRef,
    evidenceRefs: input.evidenceRefs,
    openQuestions: [],
    blockingGaps: [],
    createdAt: input.generatedAt
  };
}

function buildDoClosureStageRun(scope: RuntimeScope, runId: string, workOrder: DoStageWorkOrder | null, health: StageCollaborationHealth, input: { outputRefs: RuntimeRef[]; decisionRefs: RuntimeRef[]; inputRefs: RuntimeRef[]; generatedAt: string; rejectionReason: string | null }): StageRun {
  const status = health === 'ready_for_test'
    ? 'completed'
    : health === 'no-op'
      ? 'skipped'
      : 'blocked';
  return {
    contract: STAGE_RUN_CONTRACT_VERSION,
    id: stableId('stage-run-do', scope, runId, input.generatedAt),
    scope,
    stage: 'do',
    ownerAgent: workOrder?.stageManager ?? 'runtime',
    coMainAgents: workOrder?.agentTeam ?? [],
    status,
    inputRefs: input.inputRefs,
    outputRefs: input.outputRefs,
    decisionRefs: input.decisionRefs,
    blockingReasons: status === 'blocked' ? [input.rejectionReason ?? `Do adjudication health is ${health}.`] : [],
    createdAt: input.generatedAt,
    updatedAt: input.generatedAt
  };
}

function buildDoWorkflowHandoff(scope: RuntimeScope, decision: LifecycleRiskDecision, input: { outputRefs: RuntimeRef[]; requiredInputRefs: RuntimeRef[]; riskDecisionRef: RuntimeRef; evidenceRefs: RuntimeRef[]; generatedAt: string }): WorkflowHandoff {
  return {
    contract: WORKFLOW_HANDOFF_CONTRACT_VERSION,
    id: stableId('do-test-handoff', scope, 'closure', input.generatedAt),
    scope,
    fromStage: 'do',
    toStage: 'test',
    fromAgent: DO_STAGE_MANAGER,
    toAgent: 'test-stage-runtime',
    status: decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' ? 'blocked' : 'proposed',
    outputRefs: input.outputRefs,
    requiredInputRefs: input.requiredInputRefs,
    riskDecisionRef: input.riskDecisionRef,
    evidenceRefs: input.evidenceRefs,
    openQuestions: [],
    blockingGaps: [],
    createdAt: input.generatedAt
  };
}

function buildTestClosureStageRun(scope: RuntimeScope, runId: string, workOrder: TestStageWorkOrder | null, health: StageCollaborationHealth, input: { outputRefs: RuntimeRef[]; decisionRefs: RuntimeRef[]; inputRefs: RuntimeRef[]; generatedAt: string; rejectionReason: string | null }): StageRun {
  const status = health === 'ready_for_goal_verify'
    ? 'completed'
    : health === 'no-op'
      ? 'skipped'
      : 'blocked';
  return {
    contract: STAGE_RUN_CONTRACT_VERSION,
    id: stableId('stage-run-test', scope, runId, input.generatedAt),
    scope,
    stage: 'test',
    ownerAgent: workOrder?.stageManager ?? 'runtime',
    coMainAgents: workOrder?.agentTeam ?? [],
    status,
    inputRefs: input.inputRefs,
    outputRefs: input.outputRefs,
    decisionRefs: input.decisionRefs,
    blockingReasons: status === 'blocked' ? [input.rejectionReason ?? `Test adjudication health is ${health}.`] : [],
    createdAt: input.generatedAt,
    updatedAt: input.generatedAt
  };
}

function buildTestWorkflowHandoff(scope: RuntimeScope, decision: LifecycleRiskDecision, input: { outputRefs: RuntimeRef[]; requiredInputRefs: RuntimeRef[]; riskDecisionRef: RuntimeRef; evidenceRefs: RuntimeRef[]; generatedAt: string }): WorkflowHandoff {
  return {
    contract: WORKFLOW_HANDOFF_CONTRACT_VERSION,
    id: stableId('test-goal-verify-handoff', scope, 'closure', input.generatedAt),
    scope,
    fromStage: 'test',
    toStage: 'goal-verify',
    fromAgent: TEST_STAGE_MANAGER,
    toAgent: 'goal-verify-stage-runtime',
    status: decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' ? 'blocked' : 'proposed',
    outputRefs: input.outputRefs,
    requiredInputRefs: input.requiredInputRefs,
    riskDecisionRef: input.riskDecisionRef,
    evidenceRefs: input.evidenceRefs,
    openQuestions: [],
    blockingGaps: [],
    createdAt: input.generatedAt
  };
}

function buildGoalVerifyClosureStageRun(scope: RuntimeScope, runId: string, workOrder: GoalVerifyStageWorkOrder | null, health: StageCollaborationHealth, input: { outputRefs: RuntimeRef[]; decisionRefs: RuntimeRef[]; inputRefs: RuntimeRef[]; generatedAt: string; rejectionReason: string | null }): StageRun {
  const status = health === 'ready_for_ship'
    ? 'completed'
    : health === 'no-op'
      ? 'skipped'
      : 'blocked';
  return {
    contract: STAGE_RUN_CONTRACT_VERSION,
    id: stableId('stage-run-goal-verify', scope, runId, input.generatedAt),
    scope,
    stage: 'goal-verify',
    ownerAgent: workOrder?.stageManager ?? 'runtime',
    coMainAgents: workOrder?.agentTeam ?? [],
    status,
    inputRefs: input.inputRefs,
    outputRefs: input.outputRefs,
    decisionRefs: input.decisionRefs,
    blockingReasons: status === 'blocked' ? [input.rejectionReason ?? `Goal-verify adjudication health is ${health}.`] : [],
    createdAt: input.generatedAt,
    updatedAt: input.generatedAt
  };
}



function buildShipClosureStageRun(scope: RuntimeScope, runId: string, workOrder: ShipStageWorkOrder | null, health: StageCollaborationHealth, input: { outputRefs: RuntimeRef[]; decisionRefs: RuntimeRef[]; inputRefs: RuntimeRef[]; generatedAt: string; rejectionReason: string | null }): StageRun {
  const status = health === 'ship_ready'
    ? 'completed'
    : health === 'no-op'
      ? 'skipped'
      : 'blocked';
  return {
    contract: STAGE_RUN_CONTRACT_VERSION,
    id: stableId('stage-run-ship', scope, runId, input.generatedAt),
    scope,
    stage: 'ship',
    ownerAgent: workOrder?.stageManager ?? 'runtime',
    coMainAgents: workOrder?.agentTeam ?? [],
    status,
    inputRefs: input.inputRefs,
    outputRefs: input.outputRefs,
    decisionRefs: input.decisionRefs,
    blockingReasons: status === 'blocked' ? [input.rejectionReason ?? `Ship adjudication health is ${health}.`] : [],
    createdAt: input.generatedAt,
    updatedAt: input.generatedAt
  };
}


function buildStageRejection(stage: SddStage, scope: RuntimeScope, closureRequestId: string | null, reasonCode: RuntimeProposalRejectionReason, explanation: string, requiredNextAction: string, fallbackRoute: RuntimeProposalRejection['fallbackRoute'], generatedAt: string, retryAllowed: boolean): RuntimeProposalRejection {
  return {
    contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
    rejectionId: stableId(`${stage}-rejection`, scope, closureRequestId ?? reasonCode, generatedAt),
    stage,
    scope,
    closureRequestId,
    reasonCode,
    explanation,
    requiredNextAction,
    retryAllowed,
    retryBudgetRemaining: retryAllowed ? 1 : 0,
    fallbackRoute,
    createdAt: generatedAt
  };
}

function buildStageRuntimeNextActions(stage: SddStage, scope: RuntimeScope, generatedAt: string, reasonCodes: RuntimeNextActionReasonCode[]): RuntimeNextAction[] {
  return reasonCodes
    .map((reasonCode, index): RuntimeNextAction => ({
      contract: STAGE_COLLABORATION_RUNTIME_CONTRACT_VERSION,
      actionId: stableId(`${stage}-next-action`, scope, reasonCode, generatedAt),
      stage,
      scope,
      kind: nextActionKind(reasonCode),
      owner: nextActionOwner(reasonCode),
      actionScope: nextActionScope(reasonCode),
      reasonCode,
      priority: {
        reasonRank: reasonCodeRank(reasonCode),
        upstreamDistance: stage === 'plan' && (reasonCode === 'missing_handoff' || reasonCode === 'stale_upstream') ? 1 : 0,
        actionRank: actionKindRank(nextActionKind(reasonCode)),
        stableOrder: index
      },
      requiredInputs: nextActionRequiredInputs(reasonCode),
      blockedBy: [],
      createdAt: generatedAt
    }))
    .sort(compareRuntimeNextAction);
}

function buildClosureStageRun(profile: StageCollaborationProfile, adjudication: RuntimeAdjudicationResult, input: { runId: string; outputRefs: RuntimeRef[]; decisionRefs: RuntimeRef[]; generatedAt: string }): StageRun {
  const status = adjudication.health === 'ready_for_plan'
    ? 'completed'
    : adjudication.health === 'no-op'
      ? 'skipped'
      : 'blocked';
  return {
    contract: STAGE_RUN_CONTRACT_VERSION,
    id: stableId('stage-run-spec', profile.scope, input.runId, input.generatedAt),
    scope: profile.scope,
    stage: 'spec',
    ownerAgent: profile.stageManager ?? 'runtime',
    coMainAgents: profile.agentTeam,
    status,
    inputRefs: profile.inputRefs,
    outputRefs: input.outputRefs,
    decisionRefs: input.decisionRefs,
    blockingReasons: status === 'blocked' ? stageBlockingReasons(adjudication) : [],
    createdAt: input.generatedAt,
    updatedAt: input.generatedAt
  };
}

function buildClosureWorkflowHandoff(profile: StageCollaborationProfile, decision: LifecycleRiskDecision, adjudication: RuntimeAdjudicationResult, input: { outputRefs: RuntimeRef[]; requiredInputRefs: RuntimeRef[]; riskDecisionRef: RuntimeRef; evidenceRefs: RuntimeRef[]; generatedAt: string }): WorkflowHandoff {
  return {
    contract: WORKFLOW_HANDOFF_CONTRACT_VERSION,
    id: adjudication.handoffPacket?.handoffId ?? stableId('spec-plan-handoff', profile.scope, 'closure', input.generatedAt),
    scope: profile.scope,
    fromStage: 'spec',
    toStage: 'plan',
    fromAgent: profile.stageManager ?? 'runtime',
    toAgent: recommendedPlanRoles(profile)[0] ?? 'plan-stage-runtime',
    status: decision.profile === 'blocked' || decision.approvalPolicy === 'blocked' ? 'blocked' : 'proposed',
    outputRefs: input.outputRefs,
    requiredInputRefs: input.requiredInputRefs,
    riskDecisionRef: input.riskDecisionRef,
    evidenceRefs: input.evidenceRefs,
    openQuestions: [],
    blockingGaps: [],
    createdAt: input.generatedAt
  };
}

function runLifecycleDecisionRecord(decision: LifecycleRiskDecision): RunStateLifecycleDecisionRecord {
  return {
    contract: LIFECYCLE_DECISION_CONTRACT,
    version: LIFECYCLE_DECISION_VERSION,
    model_version: decision.policyVersion,
    input_summary: { scope: decision.scope, inputHash: decision.inputHash },
    decision: {
      profile: decision.profile,
      confidence: decision.confidence,
      hard_gate_hits: decision.blockedStages,
      required_stages: decision.requiredStages,
      skipped_stages: decision.skippedStages,
      human_checkpoint_required: decision.humanCheckpointRequired
    },
    reasons: decision.reasons,
    escalation_triggers: decision.requiredReviews.map((review) => review.id),
    downgrade_reason: null,
    audit: {
      decided_at: decision.generatedAt,
      decided_by: 'phase9.1-stage-collaboration-runtime',
      policy_version: decision.policyVersion,
      source_artifacts: decision.inputRefs.map((ref) => ref.ref)
    }
  };
}


function stageBlockingReasons(adjudication: RuntimeAdjudicationResult): string[] {
  if (adjudication.clarificationGate) {
    return adjudication.clarificationGate.questions;
  }
  if (adjudication.rejection) {
    return [adjudication.rejection.explanation];
  }
  return [`Spec adjudication health is ${adjudication.health}.`];
}

function specArtifactStatusForHealth(health: StageCollaborationHealth): SpecArtifactAcceptanceStatus {
  if (health === 'no-op') {
    return 'not_required_noop';
  }
  if (health === 'needs_clarification') {
    return 'not_accepted_needs_clarification';
  }
  if (health === 'blocked') {
    return 'not_accepted_blocked';
  }
  return 'not_accepted_rejected';
}

function isManagedStarterSpec(content: string): boolean {
  return /^sdd_managed_starter:\s*true\s*$/m.test(content);
}

async function readOptionalText(filePath: string): Promise<string | null> {
  try {
    return await readFile(filePath, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}


function specAdjudicationProjectionRef(scope: RuntimeScope): RuntimeRef {
  return {
    kind: 'projection',
    ref: `${SPEC_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${specCollaborationScopeKey(scope)}`
  };
}

function planAdjudicationProjectionRef(scope: RuntimeScope): RuntimeRef {
  return {
    kind: 'projection',
    ref: `${PLAN_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${planCollaborationScopeKey(scope)}`
  };
}

function tasksAdjudicationProjectionRef(scope: RuntimeScope): RuntimeRef {
  return {
    kind: 'projection',
    ref: `${TASKS_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${tasksCollaborationScopeKey(scope)}`
  };
}

function verifiesAdjudicationProjectionRef(scope: RuntimeScope): RuntimeRef {
  return {
    kind: 'projection',
    ref: `${VERIFIES_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${verifiesCollaborationScopeKey(scope)}`
  };
}

function doAdjudicationProjectionRef(scope: RuntimeScope): RuntimeRef {
  return {
    kind: 'projection',
    ref: `${DO_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${doCollaborationScopeKey(scope)}`
  };
}

function testAdjudicationProjectionRef(scope: RuntimeScope): RuntimeRef {
  return {
    kind: 'projection',
    ref: `${TEST_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${testCollaborationScopeKey(scope)}`
  };
}

function goalVerifyAdjudicationProjectionRef(scope: RuntimeScope): RuntimeRef {
  return {
    kind: 'projection',
    ref: `${GOAL_VERIFY_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${goalVerifyCollaborationScopeKey(scope)}`
  };
}


function shipAdjudicationProjectionRef(scope: RuntimeScope): RuntimeRef {
  return {
    kind: 'projection',
    ref: `${SHIP_COLLABORATION_ADJUDICATION_PROJECTION_TYPE}:${shipCollaborationScopeKey(scope)}`
  };
}

function stableHash(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function uniqueRuntimeRefs(refs: RuntimeRef[]): RuntimeRef[] {
  const seen = new Set<string>();
  return refs.filter((ref) => {
    const key = `${ref.kind}:${ref.ref}:${ref.hash ?? ''}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function stableId(prefix: string, scope: RuntimeScope, ...parts: string[]): string {
  const hash = createHash('sha256').update(JSON.stringify([scope, parts]), 'utf8').digest('hex').slice(0, 16);
  return `${prefix}-${hash}`;
}

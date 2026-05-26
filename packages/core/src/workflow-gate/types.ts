import type { FanInEvidenceSetRecord, LlmAdvisorAssessmentRecord } from '../execution/stage-team-runtime.js';
import type { RuntimeDurableGapRecord, RuntimeSyncBackDecisionRecord } from '../storage/runtime-store.js';
import type { LatestEligibleRunSelection } from '../workflow-state/latest-eligible-run.js';
import type { WorkflowDependencyBlocker } from '../workflow-state/dependencies.js';
import type { WorkflowAffectedFileConflict } from '../workflow-state/affected-file-conflicts.js';
import type { SddTaskModel } from '../sdd-docs/task-parser.js';

export type WorkflowGateStatus = 'PASS' | 'WARN' | 'BLOCKED' | 'HUMAN_REQUIRED' | 'ADVISORY_ONLY';
export type WorkflowGateHardCheckSeverity = 'info' | 'warning' | 'blocked';
export type WorkflowGateAdvisorSummaryStatus = 'none' | 'low_concern' | 'medium_concern' | 'high_concern' | 'invalid';
export type WorkflowGateDecisionKind = 'test' | 'validation_wave' | 'review_gate' | 'sync_back' | 'ship' | 'stage_transition';

export type WorkflowGateHardCheckCode =
  | 'schema_health_unavailable'
  | 'missing_documents'
  | 'stale_documents'
  | 'contract_hash_mismatch'
  | 'run_rejected'
  | 'blocked_failed_or_archived_run'
  | 'latest_eligible_missing'
  | 'missing_payload'
  | 'digest_drift'
  | 'missing_required_artifact'
  | 'validation_failure'
  | 'dependency_blocker'
  | 'authority_violation'
  | 'sync_back_divergence'
  | 'affected_file_conflict'
  | 'durable_gap_blocking';

export interface WorkflowGateHardCheck {
  code: WorkflowGateHardCheckCode;
  severity: WorkflowGateHardCheckSeverity;
  scope: string;
  message: string;
  recovery: string;
  refs: string[];
}

export interface WorkflowGateArtifactPayloadHealth {
  payloadId: string;
  logicalRef: string;
  physicalPayloadPath: string;
  expectedDigest: string;
  actualDigest: string | null;
  status: 'ok' | 'missing' | 'digest_drift';
}

export interface WorkflowGateRuntimeHealth {
  status: 'ok' | 'unavailable';
  issues: string[];
}

export interface WorkflowGateScope {
  waveRunId: string | null;
  taskIds: string[];
  runIds: string[];
  evidenceRefs: string[];
}

export interface WorkflowGateEvidencePacket {
  packetId: string;
  generatedAt: string;
  decisionKind: WorkflowGateDecisionKind;
  partition: string;
  taskId: string | null;
  runId: string | null;
  documents: SddTaskModel['documents'];
  latestEligibleSelection: LatestEligibleRunSelection | null;
  latestEligibleSelections: LatestEligibleRunSelection[];
  workflowScope: WorkflowGateScope;
  runtimeHealth: WorkflowGateRuntimeHealth;
  durableGaps: RuntimeDurableGapRecord[];
  dependencyBlockers: WorkflowDependencyBlocker[];
  affectedFileConflicts: WorkflowAffectedFileConflict[];
  syncBackDecision: RuntimeSyncBackDecisionRecord | null;
  syncBackDecisions: RuntimeSyncBackDecisionRecord[];
  fanInEvidenceSets: FanInEvidenceSetRecord[];
  advisorAssessments: LlmAdvisorAssessmentRecord[];
  canonicalEvidenceRefs: string[];
  requiredArtifactRefs: string[];
  artifactPayloadHealth: WorkflowGateArtifactPayloadHealth[];
  hardChecks: WorkflowGateHardCheck[];
}

export interface WorkflowGateAdvisorSummary {
  status: WorkflowGateAdvisorSummaryStatus;
  highConcernCount: number;
  mediumConcernCount: number;
  invalidCount: number;
  lowConfidenceCount: number;
  summaries: string[];
}

export interface WorkflowGateDecision {
  decisionId: string;
  inputHash: string;
  generatedAt: string;
  partition: string;
  taskId: string | null;
  runId: string | null;
  decisionKind: WorkflowGateDecisionKind;
  status: WorkflowGateStatus;
  decidedBy: 'runtime_policy';
  hardBlocks: WorkflowGateHardCheck[];
  warnings: WorkflowGateHardCheck[];
  advisorSummary: WorkflowGateAdvisorSummary;
  allowedNextActions: string[];
  forbiddenNextActions: string[];
  humanRequired: boolean;
  reasons: string[];
  evidenceRefs: string[];
  payload: unknown;
}

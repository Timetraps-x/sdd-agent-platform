import { branchToSafePartition } from '../path-safety.js';
import { listRuntimeArtifactPayloads } from '../storage/runtime-store.js';
import type { RuntimeArtifactPayloadRecord, RuntimeArtifactPayloadStatus } from '../storage/runtime-store.js';

export const EVIDENCE_LOOKUP_CONTRACT_VERSION = 'phase-8.12-evidence-lookup-v1';

export interface EvidenceLookupFilters {
  branch?: string | null;
  runId?: string | null;
  taskId?: string | null;
  logicalRef?: string | null;
  status?: RuntimeArtifactPayloadStatus | 'any' | null;
  role?: string | null;
  kind?: string | null;
}

export interface EvidenceLookupResult {
  contract: typeof EVIDENCE_LOOKUP_CONTRACT_VERSION;
  generatedAt: string;
  retrievalMemoryOnly: true;
  gateTruthAuthority: false;
  reason: string;
  filters: EvidenceLookupFilters;
  payloads: RuntimeArtifactPayloadRecord[];
  resolvedPayloads: RuntimeArtifactPayloadRecord[];
  counts: Record<RuntimeArtifactPayloadStatus, number>;
}

export async function lookupEvidence(projectRoot: string, filters: EvidenceLookupFilters = {}): Promise<EvidenceLookupResult> {
  const payloads = await listRuntimeArtifactPayloads(projectRoot, {
    runId: filters.runId ?? null,
    branchSlug: filters.branch ? branchToSafePartition(filters.branch) : null,
    taskId: filters.taskId ?? null,
    logicalRef: filters.logicalRef ?? null,
    status: filters.status && filters.status !== 'any' ? filters.status : null
  });
  const filtered = payloads.filter((payload) => matchesMetadata(payload, filters));
  const resolvedPayloads = resolveActivePayloads(filtered);
  return {
    contract: EVIDENCE_LOOKUP_CONTRACT_VERSION,
    generatedAt: new Date().toISOString(),
    retrievalMemoryOnly: true,
    gateTruthAuthority: false,
    reason: 'Evidence Lookup is retrieval memory over SQLite metadata and payload refs; PASS, verify, and truth-alignment authority must use runtime evidence gates.',
    filters,
    payloads: filtered,
    resolvedPayloads,
    counts: countByStatus(filtered)
  };
}

function countByStatus(payloads: RuntimeArtifactPayloadRecord[]): Record<RuntimeArtifactPayloadStatus, number> {
  return {
    active: payloads.filter((payload) => payload.status === 'active').length,
    candidate: payloads.filter((payload) => payload.status === 'candidate').length,
    partial: payloads.filter((payload) => payload.status === 'partial').length,
    active_attempt: payloads.filter((payload) => payload.status === 'active_attempt').length,
    rejected: payloads.filter((payload) => payload.status === 'rejected').length,
    superseded: payloads.filter((payload) => payload.status === 'superseded').length,
    quarantined: payloads.filter((payload) => payload.status === 'quarantined').length,
    stale: payloads.filter((payload) => payload.status === 'stale').length
  };
}

function matchesMetadata(payload: RuntimeArtifactPayloadRecord, filters: EvidenceLookupFilters): boolean {
  if (filters.role && payload.artifactRole !== filters.role) {
    return false;
  }
  if (filters.kind && payload.artifactRole !== filters.kind) {
    return false;
  }
  return true;
}

function resolveActivePayloads(payloads: RuntimeArtifactPayloadRecord[]): RuntimeArtifactPayloadRecord[] {
  const byLogicalRef = new Map<string, RuntimeArtifactPayloadRecord>();
  for (const payload of payloads) {
    if (payload.status !== 'active') {
      continue;
    }
    const key = `${payload.branchSlug}\\0${payload.taskId ?? ''}\\0${payload.logicalRef}`;
    const current = byLogicalRef.get(key);
    if (!current || payload.sequence > current.sequence || (payload.sequence === current.sequence && payload.createdAt > current.createdAt)) {
      byLogicalRef.set(key, payload);
    }
  }
  return Array.from(byLogicalRef.values()).sort((left, right) => right.createdAt.localeCompare(left.createdAt) || right.sequence - left.sequence);
}

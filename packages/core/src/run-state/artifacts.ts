import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { getEvidenceAttachmentPath, getLegacyArtifactPath, getRunRelativeArtifactPath, normalizeArtifactRootRelativePath } from '../runtime-paths.js';
import { readRuntimeRunState, recordRuntimeArtifactPayload, recordRuntimeEvidenceAttachment, resolveRuntimeArtifactPayload, runtimeScopedId, withRuntimeStore } from '../storage/runtime-store.js';
import { appendArtifactHashLedgerEntry } from './invocation-ledger.js';

export async function writeArtifact(projectRoot: string, runId: string, artifactRootRelativePath: string, content: string): Promise<{ absolutePath: string; runRelativePath: string }> {
  const normalized = normalizeArtifactRootRelativePath(artifactRootRelativePath);
  const runRelativePath = getRunRelativeArtifactPath(normalized);
  const runScope = await resolveRunScope(projectRoot, runId);
  const contentHash = hashDocumentContent(content);
  const physicalPayloadPath = uniquePhysicalPayloadPath(runRelativePath, runId, contentHash);
  const absolutePath = getEvidenceAttachmentPath(projectRoot, runScope.branchSlug, physicalPayloadPath);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, content, 'utf8');
  await appendArtifactHashLedgerEntry(projectRoot, {
    runId,
    artifactPath: runRelativePath,
    content,
    status: 'written'
  });
  await recordRuntimeArtifact(projectRoot, { runId, path: runRelativePath, content, status: 'written', taskId: runScope.taskId });
  await recordRuntimeArtifactPayload(projectRoot, {
    payloadId: runtimeScopedId(runId, runRelativePath, contentHash),
    runId,
    sourceRunId: runId,
    branchSlug: runScope.branchSlug,
    taskId: runScope.taskId,
    logicalRef: runRelativePath,
    physicalPayloadPath,
    artifactRole: artifactKind(runRelativePath),
    digest: contentHash,
    status: 'active',
    payload: { logicalRef: runRelativePath, physicalPayloadPath, artifactPath: runRelativePath, status: 'written' }
  });
  await recordRuntimeEvidenceAttachment(projectRoot, {
    branchSlug: runScope.branchSlug,
    runId,
    taskId: runScope.taskId,
    kind: artifactKind(runRelativePath),
    relativePath: physicalPayloadPath,
    contentHash,
    bytes: Buffer.byteLength(content, 'utf8'),
    payload: { logicalRef: runRelativePath, physicalPayloadPath, status: 'written' }
  });
  return { absolutePath, runRelativePath };
}

export async function recordRuntimeOnlyArtifact(projectRoot: string, runId: string, artifactRootRelativePath: string, content: string, _metadata: { logicalRef?: string; branch?: string; taskId?: string; artifactRole?: string } = {}): Promise<{ absolutePath: string; runRelativePath: string }> {
  return writeArtifact(projectRoot, runId, artifactRootRelativePath, content);
}

export async function recordStageEvidenceArtifact(projectRoot: string, runId: string, stageEvidenceRef: string, content: string, _metadata: { taskId?: string; artifactRole?: string } = {}): Promise<{ absolutePath: string; runRelativePath: string }> {
  return writeArtifact(projectRoot, runId, stageEvidenceRef, content);
}

export async function readArtifact(projectRoot: string, runId: string, artifactRootRelativePath: string): Promise<string> {
  const normalized = normalizeArtifactRootRelativePath(artifactRootRelativePath);
  const runRelativePath = getRunRelativeArtifactPath(normalized);
  const payload = await resolveRuntimeArtifactPayload(projectRoot, runId, runRelativePath);
  const runScope = await resolveRunScope(projectRoot, runId);
  const evidencePath = getEvidenceAttachmentPath(projectRoot, runScope.branchSlug, payload?.physicalPayloadPath ?? runRelativePath);
  if (payload) {
    return readFile(evidencePath, 'utf8');
  }
  try {
    return await readFile(evidencePath, 'utf8');
  } catch {
    return readFile(getLegacyArtifactPath(projectRoot, runId, normalized), 'utf8');
  }
}

function uniquePhysicalPayloadPath(logicalRef: string, runId: string, digest: string): string {
  const parsed = path.posix.parse(logicalRef.replace(/\\/g, '/'));
  const suffix = `${runId}-${digest.slice(0, 12)}`;
  return path.posix.join(parsed.dir, `${parsed.name}-${suffix}${parsed.ext}`);
}

export function artifactKind(artifactPath: string): string {
  const fileName = path.posix.basename(artifactPath.replace(/\\/g, '/'));
  if (fileName.startsWith('implement-')) {
    return 'implement';
  }
  if (fileName.startsWith('review-')) {
    return 'review';
  }
  if (fileName.startsWith('debug-')) {
    return 'debug';
  }
  if (fileName.startsWith('test-validation-')) {
    return 'test-validation';
  }
  if (fileName.startsWith('validation-')) {
    return 'validation';
  }
  if (fileName.startsWith('gap-report-')) {
    return 'gap-report';
  }
  if (fileName === 'sync-back-proposal.md') {
    return 'sync-back-proposal';
  }
  return 'artifact';
}

async function recordRuntimeArtifact(projectRoot: string, input: { runId: string; path: string; content: string; status: string; taskId?: string | null; agent?: string | null }): Promise<void> {
  const contentHash = hashDocumentContent(input.content);
  const now = new Date().toISOString();
  const payload = JSON.stringify({ path: input.path, status: input.status, taskId: input.taskId ?? null, agent: input.agent ?? null });
  await withRuntimeStore(projectRoot, ({ db }) => {
    db.prepare('INSERT OR REPLACE INTO artifacts (artifact_id, run_id, path, kind, task_id, agent, content_hash, bytes, status, created_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(runtimeScopedId(input.runId, input.path, contentHash), input.runId, input.path, artifactKind(input.path), input.taskId ?? null, input.agent ?? null, contentHash, Buffer.byteLength(input.content, 'utf8'), input.status, now, payload);
  });
}

async function resolveRunScope(projectRoot: string, runId: string): Promise<{ branchSlug: string; taskId: string | null }> {
  const state = await readRuntimeRunState(projectRoot, runId);
  return {
    branchSlug: state?.gitBranch ?? state?.partition ?? 'unscoped',
    taskId: state?.taskId ?? state?.currentTask ?? null
  };
}

function hashDocumentContent(raw: string): string {
  return createHash('sha256').update(raw.replace(/\r\n/g, '\n'), 'utf8').digest('hex');
}

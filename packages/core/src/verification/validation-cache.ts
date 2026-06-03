import { createHash } from 'node:crypto';
import type { SddTask, SddTaskModel } from '../sdd-docs/task-parser.js';

export type ValidationCacheUnsafeReason = 'env_unknown' | 'tool_version_unknown' | 'non_deterministic_command' | 'external_service_dependency' | 'source_closure_unknown';

export interface ValidationCacheKeyInput {
  branch: string;
  model: SddTaskModel;
  task: SddTask;
  command: string;
  argv: string[] | null;
  shell: boolean;
  validationScopeTaskIds: string[];
  acceptanceRefs: string[];
}

export interface ValidationCachePlan {
  cacheKey: string;
  normalizedCommand: string;
  cwd: string;
  envFingerprint: string;
  toolFingerprint: string;
  verifyContractHash: string | null;
  tasksContractHash: string | null;
  sourceClosureHash: string;
  targetClosureHash: string;
  unsafeReasons: ValidationCacheUnsafeReason[];
  eligible: boolean;
}

export function buildValidationCachePlan(input: ValidationCacheKeyInput): ValidationCachePlan {
  const normalizedCommand = normalizeCommand(input.command, input.argv);
  const envFingerprint = runtimeEnvFingerprint();
  const toolFingerprint = runtimeToolFingerprint();
  const sourceClosureHash = stableHash({
    branch: input.branch,
    sourceTaskIds: input.validationScopeTaskIds.slice().sort(),
    spec: input.model.documents.specContractHash ?? input.model.documents.specHash ?? null,
    plan: input.model.documents.planContractHash ?? input.model.documents.planHash ?? null,
    tasks: input.model.documents.tasksContractHash ?? input.model.documents.tasksHash ?? null,
    verify: input.model.documents.verifyContractHash ?? input.model.documents.verifyHash ?? null
  });
  const targetClosureHash = stableHash({
    acceptanceRefs: input.acceptanceRefs.slice().sort(),
    taskIds: input.validationScopeTaskIds.slice().sort()
  });
  const unsafeReasons = unsafeReasonsForCommand(input.command, input.task);
  const cacheKey = stableHash({
    contract: 'phase-8.26-validation-cache-key-v1',
    command: normalizedCommand,
    cwd: '.',
    envFingerprint,
    toolFingerprint,
    verifyContractHash: input.model.documents.verifyContractHash ?? null,
    tasksContractHash: input.model.documents.tasksContractHash ?? null,
    sourceClosureHash,
    targetClosureHash
  });
  return {
    cacheKey,
    normalizedCommand,
    cwd: '.',
    envFingerprint,
    toolFingerprint,
    verifyContractHash: input.model.documents.verifyContractHash ?? null,
    tasksContractHash: input.model.documents.tasksContractHash ?? null,
    sourceClosureHash,
    targetClosureHash,
    unsafeReasons,
    eligible: unsafeReasons.length === 0
  };
}

function unsafeReasonsForCommand(command: string, task: SddTask): ValidationCacheUnsafeReason[] {
  const normalized = command.trim().toLowerCase();
  const reasons: ValidationCacheUnsafeReason[] = [];
  if (!normalized || task.affectedFiles.length === 0) {
    reasons.push('source_closure_unknown');
  }
  if (/\b(date|time|random|uuid|sleep)\b/.test(normalized)) {
    reasons.push('non_deterministic_command');
  }
  if (/\b(curl|wget|ssh|scp|docker\s+pull|npm\s+install|pnpm\s+install|yarn\s+install)\b|https?:\/\//.test(normalized)) {
    reasons.push('external_service_dependency');
  }
  if (normalized.startsWith('manual:')) {
    reasons.push('non_deterministic_command');
  }
  return [...new Set(reasons)];
}

function normalizeCommand(command: string, argv: string[] | null): string {
  return argv ? JSON.stringify(argv) : command.trim().replace(/\s+/g, ' ');
}

function runtimeEnvFingerprint(): string {
  return stableHash({ platform: process.platform, arch: process.arch, nodeEnv: process.env.NODE_ENV ?? null });
}

function runtimeToolFingerprint(): string {
  return stableHash({ node: process.version });
}

function stableHash(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value), 'utf8').digest('hex');
}

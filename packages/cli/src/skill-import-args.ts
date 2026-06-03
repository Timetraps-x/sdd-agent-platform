import type { CapabilitySourceAllowedEvidenceType, RuntimeSkillImportRequest, RuntimeSkillImportSource } from '@sdd-agent-platform/core/router';
import { readOption, readRepeatedOptions } from './options.js';

export interface RuntimeSkillImportArgsResult {
  requests: RuntimeSkillImportRequest[];
  error?: string;
}

const IMPORT_USAGE = 'Usage: --import-skill <capability_id> --source project|user-global|external --source-ref <path-or-reference> --domain <domain>... --stage <stage>... [--name <name>] [--source-id <source_id>] [--attribution <text>] [--evidence <type>]...';

export function readRuntimeSkillImportArgs(args: string[], options: { dryRunFlag?: string } = {}): RuntimeSkillImportArgsResult {
  const capabilityId = readOption(args, '--import-skill');
  if (!capabilityId) {
    return { requests: [] };
  }

  const source = readImportSource(readOption(args, '--source'));
  const sourceRef = readOption(args, '--source-ref');
  const domains = readRepeatedOptions(args, '--domain');
  const stages = readRepeatedOptions(args, '--stage');
  if (!source || !sourceRef || domains.length === 0 || stages.length === 0) {
    return { requests: [], error: IMPORT_USAGE };
  }

  const evidenceTypes = readAllowedEvidenceTypes(readRepeatedOptions(args, '--evidence'));
  return {
    requests: [{
      capabilityId,
      source,
      sourceRef,
      sourceId: readOption(args, '--source-id') ?? undefined,
      name: readOption(args, '--name') ?? undefined,
      domains,
      stages,
      attribution: readOption(args, '--attribution') ?? undefined,
      allowedEvidenceTypes: evidenceTypes.length > 0 ? evidenceTypes : undefined,
      dryRun: options.dryRunFlag ? args.includes(options.dryRunFlag) : undefined,
      force: args.includes('--force')
    }]
  };
}

export function readImportSource(value: string | null): RuntimeSkillImportSource | null {
  if (value === 'project') {
    return 'project';
  }
  if (value === 'user-global' || value === 'user_global') {
    return 'user_global';
  }
  if (value === 'external') {
    return 'external';
  }
  return null;
}

export function readAllowedEvidenceTypes(values: string[]): CapabilitySourceAllowedEvidenceType[] {
  return values.filter((value): value is CapabilitySourceAllowedEvidenceType => value === 'none' || value === 'candidate_evidence' || value === 'command_output' || value === 'browser_snapshot' || value === 'design_context' || value === 'execution_record' || value === 'external_reference');
}

import { readLifecycleGraphAuthority, type LifecycleGraphAuthority } from '@sdd-agent-platform/core/lifecycle-graph';
import { getSddInstructions, renderSddInstructions, type SddInstructionPayload } from '@sdd-agent-platform/core/instructions';
import { readResolvedBranch } from '../args.js';
import { renderTextOrJson } from '../renderers/json.js';

export interface CliResult {
  exitCode: number;
  output?: string;
  error?: string;
}

type RuntimeInstructionPayload = SddInstructionPayload & {
  runtimeAuthority: RuntimeInstructionAuthority | null;
};

interface RuntimeInstructionAuthority {
  branch: string;
  status: LifecycleGraphAuthority['status'];
  route: {
    status: string;
    nextStage: string | null;
    canonicalCommand: string | null;
    routeReason: string;
  } | null;
  workOrders: Array<{
    stage: string;
    workOrderId: string;
    closureCommand: string;
    requiredOutputKinds: string[];
    requiredInputRefs: number;
  }>;
  diagnostics: Array<{
    kind: string;
    severity: string;
    message: string;
    recommendedCommand: string;
  }>;
  reasons: string[];
}

const RUNTIME_ACTIONS = new Set(['spec', 'plan', 'tasks', 'verifies', 'do', 'test', 'ship']);

export async function handleInstructionsCommand(projectRoot: string, command: string | undefined, subcommand: string | undefined, rest: string[]): Promise<CliResult | null> {
  if (command !== 'instructions') {
    return null;
  }

  const instructionArgs = [subcommand, ...rest].filter((item): item is string => Boolean(item));
  const action = instructionArgs.find((item) => !item.startsWith('--')) ?? 'overview';
  const payload = await runtimeInstructionPayload(projectRoot, action, instructionArgs);
  return {
    exitCode: 0,
    output: renderTextOrJson(instructionArgs, payload, renderRuntimeInstructions)
  };
}

async function runtimeInstructionPayload(projectRoot: string, action: string, args: string[]): Promise<RuntimeInstructionPayload> {
  const base = getSddInstructions(action);
  if (!RUNTIME_ACTIONS.has(action)) {
    return { ...base, runtimeAuthority: null };
  }
  const branch = await readResolvedBranch(projectRoot, args);
  const authority = await readLifecycleGraphAuthority(projectRoot, { branch });
  return {
    ...base,
    runtimeAuthority: {
      branch,
      status: authority.status,
      route: authority.route ? {
        status: authority.route.payload.status,
        nextStage: authority.route.payload.nextStage,
        canonicalCommand: authority.route.payload.canonicalCommand,
        routeReason: authority.route.payload.routeReason
      } : null,
      workOrders: authority.workOrders.map((workOrder) => ({
        stage: workOrder.payload.stage,
        workOrderId: workOrder.payload.workOrderId,
        closureCommand: workOrder.payload.closureCommand,
        requiredOutputKinds: workOrder.payload.requiredOutputKinds,
        requiredInputRefs: workOrder.payload.requiredInputRefs.length
      })),
      diagnostics: authority.diagnostics.map((diagnostic) => ({
        kind: diagnostic.payload.kind,
        severity: diagnostic.payload.severity,
        message: diagnostic.payload.message,
        recommendedCommand: diagnostic.payload.recommendedCommand
      })),
      reasons: authority.reasons
    }
  };
}

function renderRuntimeInstructions(payload: RuntimeInstructionPayload): string {
  if (!payload.runtimeAuthority) {
    return renderSddInstructions(payload);
  }
  const authority = payload.runtimeAuthority;
  const lines = [
    renderSddInstructions(payload),
    '',
    'Runtime authority:',
    `- branch=${authority.branch}`,
    `- status=${authority.status}`
  ];
  if (authority.route) {
    lines.push(`- route_status=${authority.route.status}`);
    lines.push(`- next_stage=${authority.route.nextStage ?? 'none'}`);
    lines.push(`- canonical_command=${authority.route.canonicalCommand ?? 'none'}`);
    lines.push(`- route_reason=${authority.route.routeReason}`);
  }
  if (authority.workOrders.length > 0) {
    lines.push('- work_orders:');
    for (const workOrder of authority.workOrders) {
      lines.push(`  - ${workOrder.stage}: ${workOrder.workOrderId}; closure=${workOrder.closureCommand}; outputs=${workOrder.requiredOutputKinds.join(',')}`);
    }
  }
  if (authority.diagnostics.length > 0) {
    lines.push('- diagnostics:');
    for (const diagnostic of authority.diagnostics) {
      lines.push(`  - ${diagnostic.severity}/${diagnostic.kind}: ${diagnostic.message}; repair=${diagnostic.recommendedCommand}`);
    }
  }
  if (authority.reasons.length > 0) {
    lines.push('- reasons:');
    lines.push(...authority.reasons.map((reason) => `  - ${reason}`));
  }
  return lines.join('\n');
}
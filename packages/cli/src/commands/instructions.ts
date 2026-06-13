import { getSddInstructions, renderSddInstructions } from '@sdd-agent-platform/core/instructions';
import { resolveSddContext } from '@sdd-agent-platform/core/sdd-docs';
import { readBranchContext } from '../args.js';
import { renderTextOrJson } from '../renderers/json.js';
import { renderStageEntryInstructions, resolveStageEntryPayload } from './stage-close.js';

export interface CliResult {
  exitCode: number;
  output?: string;
  error?: string;
}

export async function handleInstructionsCommand(projectRoot: string, command: string | undefined, subcommand: string | undefined, rest: string[]): Promise<CliResult | null> {
  if (command !== 'instructions') {
    return null;
  }

  const instructionArgs = [subcommand, ...rest].filter((item): item is string => Boolean(item));
  const action = instructionArgs.find((item) => !item.startsWith('--')) ?? 'overview';
  if (isStageInstruction(action)) {
    const context = await resolveSddContext(projectRoot, readBranchContext(instructionArgs));
    const payload = await resolveStageEntryPayload(projectRoot, action, context);
    return {
      exitCode: 0,
      output: renderTextOrJson(instructionArgs, payload, renderStageEntryInstructions)
    };
  }

  const payload = getSddInstructions(action);
  return {
    exitCode: 0,
    output: renderTextOrJson(instructionArgs, payload, renderSddInstructions)
  };
}

function isStageInstruction(action: string): action is 'spec' | 'plan' | 'tasks' {
  return action === 'spec' || action === 'plan' || action === 'tasks';
}

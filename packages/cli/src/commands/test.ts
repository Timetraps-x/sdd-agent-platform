import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { renderSddTestResult, renderValidationWaveResult, runSddTest, runValidationWave, type SddTestCommandInput } from '@sdd-agent-platform/core/verification';
import { parseSddBranch, type SddTask } from '@sdd-agent-platform/core/sdd-docs';
import { readBranchOption, readOptionalPositionalArgument, readResolvedBranch } from '../args.js';
import { hasHelpFlag, hasPreflightFlag, readOption, readPositiveIntegerOption, readRepeatedOptions } from '../options.js';
import { jsonOutput, wantsJson } from '../renderers/json.js';

export interface CliResult {
  exitCode: number;
  output?: string;
  error?: string;
}

export async function handleTestCommand(projectRoot: string, command: string | undefined, subcommand: string | undefined, rest: string[]): Promise<CliResult | null> {
  if (command !== 'test') {
    return null;
  }

  if (hasHelpFlag([subcommand, ...rest].filter((item): item is string => Boolean(item)))) {
    return {
      exitCode: 0,
      output: testUsage()
    };
  }

  if (subcommand === 'wave') {
    return handleTestWaveCommand(projectRoot, rest);
  }

  if (subcommand === 'batch') {
    return handleTestBatchCommand(projectRoot, rest);
  }

  if (subcommand !== 'task') {
    return {
      exitCode: 2,
      error: testUsage()
    };
  }

  const passthroughIndex = rest.indexOf('--');
  const cliArgs = passthroughIndex === -1 ? rest : rest.slice(0, passthroughIndex);
  const passthroughArgv = passthroughIndex === -1 ? [] : rest.slice(passthroughIndex + 1);
  const taskId = readOptionalPositionalArgument(cliArgs);
  if (!taskId) {
    return {
      exitCode: 2,
      error: testTaskUsage()
    };
  }

  if (hasPreflightFlag(cliArgs)) {
    return {
      exitCode: 0,
      output: wantsJson(cliArgs) ? jsonOutput({ contract: 'sdd-command-preflight-v1', command: 'test task', taskId, sideEffects: 'none', status: 'PASS' }, cliArgs) : `SDD command preflight PASS\ncommand=test task\ntask=${taskId}\nside_effects=none`
    };
  }

  const branch = readBranchOption(cliArgs);
  const explicitSingleTaskOverride = hasSingleTaskOverride(cliArgs, passthroughArgv);
  if (!explicitSingleTaskOverride) {
    const model = await parseSddBranch(projectRoot, await readResolvedBranch(projectRoot, cliArgs));
    const task = model.tasks.find((candidate) => candidate.id === taskId) ?? null;
    if (task && shouldValidateAsGroupedBoundary(task)) {
      const result = await runValidationWave(projectRoot, {
        branch,
        batchId: task.validationTiming === 'batch_end' ? task.validationBatch ?? undefined : undefined,
        wave: task.validationTiming === 'wave_end' ? task.wave ?? undefined : undefined,
        timeoutMs: readPositiveIntegerOption(cliArgs, '--timeout-ms') ?? undefined,
        approved: cliArgs.includes('--approved')
      });
      return {
        exitCode: result.status === 'PASS' ? 0 : 1,
        output: wantsJson(cliArgs) ? jsonOutput(result, cliArgs) : renderValidationWaveResult(result)
      };
    }
  }

  let commandInputs: SddTestCommandInput[];
  try {
    commandInputs = await readCommandInputs(projectRoot, cliArgs, passthroughArgv);
  } catch (error) {
    return {
      exitCode: 2,
      error: error instanceof Error ? error.message : String(error)
    };
  }

  const result = await runSddTest(projectRoot, {
    taskId,
    branch,
    runId: readOption(cliArgs, '--run') ?? undefined,
    commands: readRepeatedOptions(cliArgs, '--command'),
    commandInputs,
    timeoutMs: readPositiveIntegerOption(cliArgs, '--timeout-ms') ?? undefined,
    approved: cliArgs.includes('--approved')
  });
  return {
    exitCode: result.status === 'PASS' ? 0 : 1,
    output: wantsJson(cliArgs) ? jsonOutput(result, cliArgs) : renderSddTestResult(result)
  };
}

async function handleTestWaveCommand(projectRoot: string, rest: string[]): Promise<CliResult> {
  if (hasPreflightFlag(rest)) {
    return {
      exitCode: 0,
      output: wantsJson(rest) ? jsonOutput({ contract: 'sdd-command-preflight-v1', command: 'test wave', sideEffects: 'none', status: 'PASS' }, rest) : 'SDD command preflight PASS\ncommand=test wave\nside_effects=none'
    };
  }
  const result = await runValidationWave(projectRoot, {
    branch: readBranchOption(rest),
    wave: readPositiveIntegerOption(rest, '--wave') ?? undefined,
    taskIds: readRepeatedOptions(rest, '--task'),
    timeoutMs: readPositiveIntegerOption(rest, '--timeout-ms') ?? undefined,
    approved: rest.includes('--approved')
  });
  return {
    exitCode: result.status === 'PASS' ? 0 : 1,
    output: wantsJson(rest) ? jsonOutput(result, rest) : renderValidationWaveResult(result)
  };
}

async function handleTestBatchCommand(projectRoot: string, rest: string[]): Promise<CliResult> {
  const batchId = readOptionalPositionalArgument(rest);
  if (!batchId) {
    return {
      exitCode: 2,
      error: testBatchUsage()
    };
  }
  if (hasPreflightFlag(rest)) {
    return {
      exitCode: 0,
      output: wantsJson(rest) ? jsonOutput({ contract: 'sdd-command-preflight-v1', command: 'test batch', batchId, sideEffects: 'none', status: 'PASS' }, rest) : `SDD command preflight PASS\ncommand=test batch\nbatch=${batchId}\nside_effects=none`
    };
  }
  const result = await runValidationWave(projectRoot, {
    branch: readBranchOption(rest),
    batchId,
    timeoutMs: readPositiveIntegerOption(rest, '--timeout-ms') ?? undefined,
    approved: rest.includes('--approved')
  });
  return {
    exitCode: result.status === 'PASS' ? 0 : 1,
    output: wantsJson(rest) ? jsonOutput(result, rest) : renderValidationWaveResult(result)
  };
}

function hasSingleTaskOverride(cliArgs: string[], passthroughArgv: string[]): boolean {
  return Boolean(
    readOption(cliArgs, '--run')
    || readRepeatedOptions(cliArgs, '--command').length > 0
    || readRepeatedOptions(cliArgs, '--command-json').length > 0
    || readRepeatedOptions(cliArgs, '--command-file').length > 0
    || passthroughArgv.length > 0
  );
}

function shouldValidateAsGroupedBoundary(task: SddTask): boolean {
  return Boolean(task.validationBatch && !task.requiresVerifyBeforeNext && (task.validationTiming === 'batch_end' || task.validationTiming === 'wave_end'));
}


async function readCommandInputs(projectRoot: string, cliArgs: string[], passthroughArgv: string[]): Promise<SddTestCommandInput[]> {
  const commandInputs: SddTestCommandInput[] = readRepeatedOptions(cliArgs, '--command').map((command) => ({ command }));
  const commandJsonValues = readRepeatedOptions(cliArgs, '--command-json');
  for (const raw of commandJsonValues) {
    commandInputs.push(...parseCommandInputJson(raw));
  }
  const commandFiles = readRepeatedOptions(cliArgs, '--command-file');
  for (const file of commandFiles) {
    const absolutePath = path.isAbsolute(file) ? file : path.resolve(projectRoot, file);
    commandInputs.push(...parseCommandInputJson(await readFile(absolutePath, 'utf8')));
  }
  if (passthroughArgv.length > 0) {
    commandInputs.push({ argv: passthroughArgv });
  }
  return commandInputs;
}

function parseCommandInputJson(raw: string): SddTestCommandInput[] {
  const parsed = JSON.parse(raw) as unknown;
  const items = Array.isArray(parsed) && parsed.every((item) => typeof item === 'object' && item !== null && ('command' in item || 'argv' in item)) ? parsed : [parsed];
  return items.map(parseCommandInputValue);
}

function parseCommandInputValue(value: unknown): SddTestCommandInput {
  if (typeof value === 'string') {
    return { command: value };
  }
  if (!value || typeof value !== 'object') {
    throw new Error('Command JSON must be a string, an object, or an array of command objects.');
  }
  const record = value as { command?: unknown; argv?: unknown };
  if (record.argv !== undefined) {
    if (!Array.isArray(record.argv) || !record.argv.every((item) => typeof item === 'string')) {
      throw new Error('Command JSON argv must be an array of strings.');
    }
    return { argv: record.argv };
  }
  if (typeof record.command === 'string') {
    return { command: record.command };
  }
  throw new Error('Command JSON object must include command or argv.');
}

function testUsage(): string {
  return `${testTaskUsage()}\n${testWaveUsage()}\n${testBatchUsage()}`;
}

function testTaskUsage(): string {
  return 'Usage: sdd test task <task_id> [--branch <branch>] [--run <run_id>] [--approved] [--command <command>] [--command-json <json>] [--command-file <path>] [--timeout-ms <ms>] [--preflight] [--json] [-- <executable> [...args]]';
}

function testWaveUsage(): string {
  return 'Usage: sdd test wave [--branch <branch>] [--wave <n>] [--task <task_id>]... [--approved] [--timeout-ms <ms>] [--preflight] [--json]';
}

function testBatchUsage(): string {
  return 'Usage: sdd test batch <batch_id> [--branch <branch>] [--approved] [--timeout-ms <ms>] [--preflight] [--json]';
}

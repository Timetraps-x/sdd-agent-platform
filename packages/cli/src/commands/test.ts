import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { listVerifyValidationUnits, renderSddTestResult, renderValidationWaveResult, runSddTest, runValidationWave, type SddTestCommandInput, type VerifyValidationUnit } from '@sdd-agent-platform/core/verification';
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
    if (subcommand && !subcommand.startsWith('--')) {
      return handleTestValidationUnitCommand(projectRoot, subcommand, rest);
    }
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

async function handleTestValidationUnitCommand(projectRoot: string, validationInput: string, rest: string[]): Promise<CliResult> {
  const validationInputs = splitCommaSeparatedInputs(validationInput);
  if (validationInputs.length === 0) {
    return {
      exitCode: 2,
      error: testValidationUnitUsage()
    };
  }
  if (validationInputs.length > 1) {
    return handleTestValidationUnitBatchCommand(projectRoot, validationInputs, rest);
  }

  const binding = await resolveTestValidationUnitBinding(projectRoot, validationInputs[0], rest);
  const preflight = testValidationUnitPreflight(binding);
  if (hasPreflightFlag(rest) || binding.blockers.length > 0) {
    return {
      exitCode: preflight.status === 'PASS' ? 0 : 1,
      output: wantsJson(rest) ? jsonOutput(preflight, rest) : renderTestValidationUnitPreflight(preflight)
    };
  }
  const unit = binding.unit;
  if (!unit) {
    return {
      exitCode: 1,
      output: wantsJson(rest) ? jsonOutput(preflight, rest) : renderTestValidationUnitPreflight(preflight)
    };
  }
  const result = await runValidationWave(projectRoot, {
    branch: readBranchOption(rest),
    batchId: unit.validationUnitId,
    timeoutMs: readPositiveIntegerOption(rest, '--timeout-ms') ?? undefined,
    approved: rest.includes('--approved')
  });
  return {
    exitCode: result.status === 'PASS' ? 0 : 1,
    output: wantsJson(rest) ? jsonOutput(result, rest) : renderValidationWaveResult(result)
  };
}

type TestValidationUnitBindingSource = 'unit_id' | 'task_id' | 'task_title' | 'partial' | null;

interface TestValidationUnit extends VerifyValidationUnit {
  tasks: SddTask[];
}

interface TestValidationUnitBinding {
  requestedTarget: string;
  validationUnitId: string;
  unit: TestValidationUnit | null;
  source: TestValidationUnitBindingSource;
  blockers: string[];
}

interface TestValidationUnitPreflight {
  contract: 'sdd-command-preflight-v1';
  command: 'test validation-unit';
  requestedTarget: string;
  validationUnitId: string;
  binding: { source: Exclude<TestValidationUnitBindingSource, null>; taskIds: string[] } | null;
  sideEffects: 'none';
  status: 'PASS' | 'BLOCKED';
  blockers: string[];
}

interface TestValidationUnitBatchPreflight {
  contract: 'sdd-command-preflight-v1';
  command: 'test validation-unit';
  requestedTargets: string[];
  validationUnitIds: string[];
  bindings: Array<{ requestedTarget: string; validationUnitId: string; source: Exclude<TestValidationUnitBindingSource, null>; taskIds: string[] }>;
  sideEffects: 'none';
  status: 'PASS' | 'BLOCKED';
  blockers: string[];
}

async function handleTestValidationUnitBatchCommand(projectRoot: string, validationInputs: string[], rest: string[]): Promise<CliResult> {
  const bindings = await Promise.all(validationInputs.map((validationInput) => resolveTestValidationUnitBinding(projectRoot, validationInput, rest)));
  const blockers = bindings.flatMap((binding) => binding.blockers.map((blocker) => `${binding.requestedTarget}: ${blocker}`));
  const preflight = testValidationUnitBatchPreflight(validationInputs, bindings, blockers);
  if (hasPreflightFlag(rest) || blockers.length > 0) {
    return {
      exitCode: preflight.status === 'PASS' ? 0 : 1,
      output: wantsJson(rest) ? jsonOutput(preflight, rest) : renderTestValidationUnitBatchPreflight(preflight)
    };
  }

  const results: Array<Awaited<ReturnType<typeof runValidationWave>>> = [];
  for (const binding of bindings) {
    results.push(await runValidationWave(projectRoot, {
      branch: readBranchOption(rest),
      batchId: binding.unit?.validationUnitId,
      timeoutMs: readPositiveIntegerOption(rest, '--timeout-ms') ?? undefined,
      approved: rest.includes('--approved')
    }));
  }
  const payload = testValidationUnitBatchJsonPayload(validationInputs, bindings, results);
  return {
    exitCode: payload.status === 'PASS' ? 0 : 1,
    output: wantsJson(rest) ? jsonOutput(payload, rest) : results.map(renderValidationWaveResult).join('\n\n---\n\n')
  };
}

function testValidationUnitBatchPreflight(validationInputs: string[], bindings: TestValidationUnitBinding[], blockers: string[]): TestValidationUnitBatchPreflight {
  return {
    contract: 'sdd-command-preflight-v1',
    command: 'test validation-unit',
    requestedTargets: validationInputs,
    validationUnitIds: bindings.map((binding) => binding.validationUnitId),
    bindings: bindings.flatMap((binding) => binding.source && binding.unit ? [{
      requestedTarget: binding.requestedTarget,
      validationUnitId: binding.validationUnitId,
      source: binding.source,
      taskIds: binding.unit.taskIds
    }] : []),
    sideEffects: 'none',
    status: blockers.length > 0 ? 'BLOCKED' : 'PASS',
    blockers
  };
}

function testValidationUnitBatchJsonPayload(validationInputs: string[], bindings: TestValidationUnitBinding[], results: Array<Awaited<ReturnType<typeof runValidationWave>>>) {
  return {
    contract: 'sdd-test-validation-unit-batch-cli-result-v1',
    requestedTargets: validationInputs,
    validationUnitIds: bindings.map((binding) => binding.validationUnitId),
    status: results.every((result) => result.status === 'PASS') ? 'PASS' : 'FAIL',
    results
  };
}

function renderTestValidationUnitBatchPreflight(preflight: TestValidationUnitBatchPreflight): string {
  const bindings = preflight.bindings.length > 0 ? `\nbindings:\n${preflight.bindings.map((binding) => `- ${binding.source}:${binding.requestedTarget}->${binding.validationUnitId} tasks=${binding.taskIds.join(',')}`).join('\n')}` : '';
  const blockers = preflight.blockers.length > 0 ? `\nblockers=${preflight.blockers.length}\n${preflight.blockers.map((blocker) => `- ${blocker}`).join('\n')}` : '';
  return `SDD command preflight ${preflight.status}\ncommand=${preflight.command}\nvalidation_units=${preflight.validationUnitIds.join(',')}${bindings}\nside_effects=${preflight.sideEffects}${blockers}`;
}

async function resolveTestValidationUnitBinding(projectRoot: string, validationInput: string, args: string[]): Promise<TestValidationUnitBinding> {
  const branch = await readResolvedBranch(projectRoot, args);
  const model = await parseSddBranch(projectRoot, branch);
  const verifyUnits = await listVerifyValidationUnits(projectRoot, { branch });
  const verifyBlockers = verifyUnits.verifyContract.status === 'PASS' ? [] : [`verify.md contract is ${verifyUnits.verifyContract.status}; run /sdd:tasks before /sdd:test.`];
  const taskById = new Map(model.tasks.map((task) => [task.id, task]));
  const units: TestValidationUnit[] = verifyUnits.units.map((unit) => ({
    ...unit,
    tasks: unit.taskIds.map((taskId) => taskById.get(taskId)).filter((task): task is SddTask => Boolean(task))
  }));
  const normalizedInput = normalizeBindingText(validationInput);
  const byUnitId = units.filter((unit) => normalizeBindingText(unit.validationUnitId) === normalizedInput);
  if (byUnitId.length === 1) {
    return boundTestValidationUnit(validationInput, byUnitId[0], 'unit_id', verifyBlockers);
  }
  if (byUnitId.length > 1) {
    return ambiguousTestValidationUnit(validationInput, byUnitId, verifyBlockers);
  }
  const byTaskId = units.filter((unit) => unit.taskIds.some((taskId) => normalizeBindingText(taskId) === normalizedInput));
  if (byTaskId.length === 1) {
    return boundTestValidationUnit(validationInput, byTaskId[0], 'task_id', verifyBlockers);
  }
  if (byTaskId.length > 1) {
    return ambiguousTestValidationUnit(validationInput, byTaskId, verifyBlockers);
  }
  const byTaskTitle = units.filter((unit) => unit.tasks.some((task) => task.title && normalizeBindingText(task.title) === normalizedInput));
  if (byTaskTitle.length === 1) {
    return boundTestValidationUnit(validationInput, byTaskTitle[0], 'task_title', verifyBlockers);
  }
  if (byTaskTitle.length > 1) {
    return ambiguousTestValidationUnit(validationInput, byTaskTitle, verifyBlockers);
  }
  const partialMatches = units.filter((unit) => validationUnitSearchText(unit).includes(normalizedInput));
  if (partialMatches.length === 1) {
    return boundTestValidationUnit(validationInput, partialMatches[0], 'partial', verifyBlockers);
  }
  if (partialMatches.length > 1) {
    return ambiguousTestValidationUnit(validationInput, partialMatches, verifyBlockers);
  }
  return { requestedTarget: validationInput, validationUnitId: validationInput, unit: null, source: null, blockers: [...verifyBlockers, `Validation unit ${validationInput} was not found.`] };
}

function validationUnitSearchText(unit: TestValidationUnit): string {
  return normalizeBindingText([unit.validationUnitId, ...unit.tasks.flatMap((task) => [task.id, task.title ?? ''])].join(' '));
}

function boundTestValidationUnit(requestedTarget: string, unit: TestValidationUnit, source: Exclude<TestValidationUnitBindingSource, null>, blockers: string[] = []): TestValidationUnitBinding {
  return { requestedTarget, validationUnitId: unit.validationUnitId, unit, source, blockers };
}

function ambiguousTestValidationUnit(requestedTarget: string, units: TestValidationUnit[], blockers: string[] = []): TestValidationUnitBinding {
  return {
    requestedTarget,
    validationUnitId: requestedTarget,
    unit: null,
    source: null,
    blockers: [...blockers, `Validation unit ${requestedTarget} is ambiguous: ${units.map((unit) => unit.validationUnitId).join(', ')}.`]
  };
}

function testValidationUnitPreflight(binding: TestValidationUnitBinding): TestValidationUnitPreflight {
  return {
    contract: 'sdd-command-preflight-v1',
    command: 'test validation-unit',
    requestedTarget: binding.requestedTarget,
    validationUnitId: binding.validationUnitId,
    binding: binding.source && binding.unit ? { source: binding.source, taskIds: binding.unit.taskIds } : null,
    sideEffects: 'none',
    status: binding.blockers.length > 0 ? 'BLOCKED' : 'PASS',
    blockers: binding.blockers
  };
}

function splitCommaSeparatedInputs(value: string): string[] {
  return [...new Set(value.split(',').map((item) => item.trim()).filter((item) => item.length > 0))];
}

function renderTestValidationUnitPreflight(preflight: TestValidationUnitPreflight): string {
  const binding = preflight.binding ? `\nbinding=${preflight.binding.source}:${preflight.requestedTarget}->${preflight.validationUnitId}\ntasks=${preflight.binding.taskIds.join(',')}` : '';
  const blockers = preflight.blockers.length > 0 ? `\nblockers=${preflight.blockers.length}\n${preflight.blockers.map((blocker) => `- ${blocker}`).join('\n')}` : '';
  return `SDD command preflight ${preflight.status}\ncommand=${preflight.command}\nvalidation_unit=${preflight.validationUnitId}${binding}\nside_effects=${preflight.sideEffects}${blockers}`;
}

function normalizeBindingText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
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
  return `${testValidationUnitUsage()}\n${testTaskUsage()}\n${testWaveUsage()}\n${testBatchUsage()}`;
}

function testValidationUnitUsage(): string {
  return 'Usage: sdd test <validation_unit_id-or-validation_text>[,<validation_unit_id-or-validation_text>...] [--branch <branch>] [--approved] [--timeout-ms <ms>] [--preflight] [--json]';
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

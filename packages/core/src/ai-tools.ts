import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

export const SDD_VERSION = '0.3.0';
export const AI_ENTRY_CONTRACT = 'sdd-ai-entry-v1';
export const CLAUDE_CODE_TOOL_ID = 'claude-code';

export type AiToolId = typeof CLAUDE_CODE_TOOL_ID;
export type AiToolSelection = 'auto' | AiToolId | 'none';
export type AiEntryKind = 'skill' | 'command';
export type AiEntryStatus = 'created' | 'unchanged' | 'updated' | 'missing' | 'drifted' | 'user-modified' | 'foreign' | 'conflict' | 'skipped' | 'obsolete' | 'removed';

export interface AiToolEntryTemplate {
  id: string;
  kind: AiEntryKind;
  relativePath: string;
  title: string;
  body: string;
}

export interface ProjectedAiEntry {
  tool: AiToolId;
  id: string;
  kind: AiEntryKind;
  relativePath: string;
  content: string;
  hash: string;
  version: typeof SDD_VERSION;
  ownership: 'sdd-managed';
  sourceContract: typeof AI_ENTRY_CONTRACT;
}
export type ManagedAssetDriftStatus = 'current' | 'drifted' | 'user-modified' | 'foreign' | 'missing' | 'conflict' | 'skipped' | 'obsolete';

export interface ManagedAssetManifestEntry {
  path: string;
  artifactId: string;
  tool: AiToolId;
  version: typeof SDD_VERSION;
  hash: string;
  ownership: 'sdd-managed';
  driftStatus: ManagedAssetDriftStatus;
  sourceContract: typeof AI_ENTRY_CONTRACT;
  lastProjectedAt: string;
}
export interface AiEntryStatusReport {
  tool: AiToolId;
  id: string;
  kind: AiEntryKind;
  relativePath: string;
  status: AiEntryStatus;
  message: string;
  action?: string;
  manifest: ManagedAssetManifestEntry;
  driftStatus: ManagedAssetDriftStatus;
}

export interface AiProjectionResult {
  tool: AiToolId;
  entries: AiEntryStatusReport[];
}

export interface AiToolAdapter {
  id: AiToolId;
  displayName: string;
  entries(): AiToolEntryTemplate[];
}

export interface AiProjectionOptions {
  tool?: AiToolSelection;
  check?: boolean;
  force?: boolean;
}

export const claudeCodeAdapter: AiToolAdapter = {
  id: CLAUDE_CODE_TOOL_ID,
  displayName: 'Claude Code',
  entries() {
    return [
      {
        id: 'sdd',
        kind: 'skill',
        relativePath: '.claude/skills/sdd/SKILL.md',
        title: 'SDD Platform',
        body: `# SDD Platform

Use the local or globally installed \`sdd\` CLI as the source of truth for this repository's SDD workflow. This skill is the manual \`/sdd\` root intent router; do not treat this generated file as the workflow brain.

1. Accept the user's natural-language intent, then run \`sdd status\` first and report only workflow state, blocker/current task, and the recommended next command; do not paste or restate full status unless asked.
2. Run \`sdd instructions overview --json\` only when the next action is unclear or you need the full dynamic command contract.
3. Dynamic routing comes from CLI/core output, not this skill text; follow the recommended next command before choosing a projected command bundle (\`spec\`, \`plan\`, \`tasks\`, \`do\`, \`test\`, \`ship\`, or \`doctor\`). The \`tasks\` bundle covers \`tasks -> verifies\`; the \`test\` bundle covers \`test -> goal-verify\`.
4. If the intent is still ambiguous after status, ask one clarifying question before spec/plan/do/test/ship work.
5. For risky requests that mention state-machine, concurrency, database, SQL, security, API/schema, CI/build, or external unknowns, run \`sdd lifecycle decide --from-text <text> --branch <branch> --json\` before spec/plan work so the same risk signals become branch-scoped active lifecycle authority.
6. If status reports workflow_status=not_started, start the spec stage for the resolved Git branch partition; do not use \`sdd init\` as the workflow branch entry.
7. If status points to gaps, drift, or doctor/update work, handle that maintenance action before do/test/ship.
8. If status recommends a task, run \`sdd tasks inspect <task_id>\` and use the task Boundary and Acceptance before starting \`do\`.
9. If status recommends do, tasks, or test, follow the corresponding projected command bundle or its canonical CLI command instead of inferring completion from chat.
10. If status exposes projection drift, run \`sdd doctor\` and follow diagnostic/recovery guidance before resuming the ordinary happy path.
11. If the user asks to release or go online, run \`sdd ship close --branch <branch> --json\` for local readiness first; do not publish, push, tag, or create external release state without explicit confirmation.

Refresh this managed skill with \`sdd update\` when drift is reported.
`
      },

      commandEntry('sdd-doctor', '.claude/commands/sdd/doctor.md', 'doctor', 'Check project config, scoped run evidence, generated AI entry drift, and use sdd doctor fast|deep|recover for explicit diagnostic scope.'),
      {
        id: 'sdd-update',
        kind: 'command',
        relativePath: '.claude/commands/sdd/update.md',
        title: 'SDD update',
        body: `Refresh SDD-managed AI entries and re-import declared external/user-global/project skill capability metadata through the same idempotent update path used by init bootstrap. Use this for existing initialized projects when generated entries drift or a skill import needs dedupe/refresh.

Run:

\`\`\`bash
sdd update
sdd update --import-skill <capability_id> --source project|user-global|external --source-ref <path-or-reference> --domain <domain> --stage <stage>
\`\`\`

This command is maintenance only: it updates SDD-managed projections and non-authoritative skill capability metadata in .sdd/project.yml. It does not execute imported skills, grant lifecycle authority, close gates, or publish external state.
`
      },
      {
        id: 'sdd-spec',
        kind: 'command',
        relativePath: '.claude/commands/sdd/spec.md',
        title: 'SDD spec',
        body: `Create or refine the SDD spec document as the workflow partition entry, not a technical design. Omit --branch to use the current Git branch partition; pass --branch <name> only when intentionally writing another partition. Agent visibility: scout may gather bounded context; spec-reviewer may review objective, scope, acceptance, and risk gates; evidence lands in spec review artifacts.

Run:

\`\`\`bash
sdd status
sdd instructions spec --json
\`\`\`

Then create or refine \`specs/<partition>/spec.md\` with objective/customer value, problem/intent, users/actors, user stories or scenarios, in-scope/out-of-scope boundaries, functional and non-functional requirements, acceptance criteria with stable IDs such as AC-1, assumptions/dependencies, risks/hard gates, open questions, and lifecycle decision reference.

Repeated spec-stage revisions represent requirement revisions. If plan/tasks/run evidence already exists, status must expose stale downstream hash state before plan/tasks/do continues.

Do not design implementation in \`spec.md\`; stop before plan work when requirements, acceptance IDs, or risk gates are unclear.
`
      },
      {
        id: 'sdd-plan',
        kind: 'command',
        relativePath: '.claude/commands/sdd/plan.md',
        title: 'SDD plan',
        body: `Refine specs/<branch>/plan.md and .sdd/runs/<branch>/plan/*.md as agent-authored plan-stage evidence. Runtime close validates refs, hashes, contracts, and handoff state into .sdd/runtime.sqlite; it must not create or modify Markdown.

Run:

\`\`\`bash
sdd instructions plan --json
sdd plan close --branch <branch> --json
\`\`\`

Then write or refine \`specs/<branch>/plan.md\` as the technical bridge from approved spec to task-ready execution. Have planner/reviewer/plan-manager author \`.sdd/runs/<branch>/plan/*.md\` evidence, including \`plan-collaboration-contract-vN.md\`, before close.

Use PlantUML fences for diagrams when useful: component diagrams for impact surface, sequence/activity diagrams for workflows and concurrency, state diagrams for state-machine risk, and deployment/data diagrams when release or data topology matters. Stop before tasks when the technical solution is incomplete or has unresolved design gaps.

Do not let runtime author, repair, normalize, or migrate Markdown.`
      },
      {
        id: 'sdd-tasks',
        kind: 'command',
        relativePath: '.claude/commands/sdd/tasks.md',
        title: 'SDD tasks',
        body: `Use this generated command as the user-visible bundle for the \`tasks -> verifies\` runtime stages. First refine specs/<branch>/tasks.md and .sdd/runs/<branch>/tasks/*.md as agent-authored tasks-stage evidence, then continue to verifies through this bundle only after runtime/status targets that internal stage.

Run:

\`\`\`bash
sdd status
sdd instructions tasks --json
sdd tasks format
sdd tasks close --branch <branch> --json
sdd tasks close --branch <branch> --target verifies --json
\`\`\`

Workflow:

1. Write or refine \`specs/<branch>/tasks.md\` from the approved spec and plan. Include Delivery Map, implementation waves, validation batches/waves, review gate declarations, task blocks with acceptance_refs and plan_refs, affected_files, change_surface, implementation_wave, validation_batch, validation_timing, requires_verify_before_next, validation, risk, agent_fit, allowed_agents, required_artifacts, verification_availability, autonomy, plus companion sections for Boundary, Acceptance, Definition of Done, Evidence Expectations, and Implementation Notes.
2. Have task-planner/reviewer/tasks-manager author \`.sdd/runs/<branch>/tasks/*.md\` evidence, including \`tasks-collaboration-contract-vN.md\`, before \`sdd tasks close\`. Keep metadata inside the \`\`\`sdd-task fenced block and companion sections outside it.
3. Run \`sdd tasks close --branch <branch> --json\`; runtime validates refs/frontmatter/hashes/contracts and writes only SQLite.
4. If the fresh runtime handoff targets \`verifies\` inside this same bundle, have verification-designer/reviewer/verifies-manager author \`specs/<branch>/verify.md\` plus \`.sdd/runs/<branch>/verifies/*.md\` evidence, including \`verifies-collaboration-contract-vN.md\`.
5. Run \`sdd tasks close --branch <branch> --target verifies --json\`; runtime validates verifies-stage refs/contracts and returns the next legal route.

Do not implement code, run validation commands, silently advance to do, or let runtime author Markdown.`
      },
      {
        id: 'sdd-test',
        kind: 'command',
        relativePath: '.claude/commands/sdd/test.md',
        title: 'SDD test',
        body: `Use this generated command as the user-visible bundle for the \`test -> goal-verify\` runtime stages. Bind validation intent to an accepted verify.md validation unit, execute that unit, keep command summaries in runtime read models, have test-stage agents author .sdd/runs/<branch>/test/*.md evidence, then continue to goal verification through this bundle only after runtime/status targets that internal stage.

Run:

\`\`\`bash
sdd status
sdd instructions test --json
sdd test <validation_unit_id-or-validation_text> --branch <branch>
sdd test close --branch <branch> --json
sdd test close --branch <branch> --target goal-verify --json
\`\`\`

Workflow:

1. Confirm accepted \`verify.md\` exists for the selected branch; if missing or stale, return to verifies through the tasks bundle.
2. Use \`sdd test <validation_unit_id-or-validation_text> --branch <branch>\` as the normal entry; task id, validation batch id, and accepted task title/text are equivalent only when they bind to one verify.md validation unit.
3. Use \`sdd test task|batch|wave\` only for explicit low-level diagnostics, replay, or narrowed override flags such as \`--command\`, \`--run\`, \`--command-json\`, \`--command-file\`, or passthrough argv.
4. Have test-runner/reviewer/test-manager author \`.sdd/runs/<branch>/test/*.md\` evidence, including \`test-collaboration-contract-vN.md\`; PASS command output should not create log artifacts unless the validation contract explicitly needs stdout/stderr as primary evidence.
5. Run \`sdd test close --branch <branch> --json\`; runtime validates refs/frontmatter/hashes/contracts and writes only SQLite.
6. If the fresh runtime handoff targets \`goal-verify\` inside this same bundle, have goal-verifier/reviewer author \`.sdd/runs/<branch>/goal-verify/*.md\` evidence, then run \`sdd test close --branch <branch> --target goal-verify --json\` so runtime records truthAlignment before ship readiness.

Do not auto-fix failures, author or refresh \`verify.md\`, mutate \`tasks.md\`, commit, publish, or treat command success alone as semantic PASS.`
      },
      {
        id: 'sdd-do',
        kind: 'command',
        relativePath: '.claude/commands/sdd/do.md',
        title: 'SDD do',
        body: `Semantically bind /sdd:do or sdd do task input to one accepted task boundary, then run do-stage collaboration: implementer/reviewer/do-manager write .sdd/runs/<branch>/do/*.md evidence and runtime reconciles gate truth into SQLite.

Run:

\`\`\`bash
sdd status
sdd instructions do --json
sdd tasks inspect <bound_task_id>
\`\`\`

Workflow:

Use CLI/core output as the source of truth. Task id and accepted task title/text are equivalent when they bind to the same accepted task boundary. Agent evidence flow: implementer edits only inside the bound task boundary and writes \`.sdd/runs/<branch>/do/implementation-vN.md\`; code-reviewer writes \`.sdd/runs/<branch>/do/code-review-vN.md\`; do-manager writes \`.sdd/runs/<branch>/do/do-manager-vN.md\` as a closure request. Runtime reads these Markdown refs/hashes/frontmatter, validates the gate, and writes only SQLite projections/run state. This command entry does not authorize autonomous background execution.


1. Run \`sdd status\`, then let CLI/core bind the user request or recommended next command to exactly one accepted task boundary. Stop if binding is ambiguous, missing, stale, or boundary-expanding.
2. Run \`sdd instructions do --json\` and \`sdd tasks inspect <bound_task_id>\`; restate only the bound task Boundary, blocking gaps, and validation commands.
3. Work only inside the selected task boundary; do not expand scope without a checkpoint.
4. Implement within affected_files and capture changed file refs/hashes in \`.sdd/runs/<branch>/do/implementation-vN.md\` frontmatter.
5. Have code-reviewer write \`.sdd/runs/<branch>/do/code-review-vN.md\` against the implementation evidence hash, whether approved or blocked.
6. Have do-manager write \`.sdd/runs/<branch>/do/do-manager-vN.md\` as a closure request that references the reviewed implementation and review hash.
7. Run \`sdd do task <task_id-or-task-text> --branch <branch>\`; runtime must read \`.sdd/runs/<branch>/do/*.md\`, validate frontmatter/hash/review/manager closure, and write only SQLite projections/run state.
8. Report the run id, status, binding target, blocking gaps, accepted evidence refs, and next gate. If completed, proceed to \`sdd test <validation_unit_id-or-validation_text> --branch <branch>\` for verification.

Do not create worktrees, auto commit, mark missing evidence as PASS, or let runtime author Markdown artifacts.
`
      },
      {
        id: 'sdd-ship',
        kind: 'command',
        relativePath: '.claude/commands/sdd/ship.md',
        title: 'SDD ship',
        body: `Close ship readiness through agent-authored .sdd/runs/<branch>/ship/*.md evidence. Optional specs/<branch>/release.md is ship-agent authored, not runtime-authored.

Run:

\`\`\`bash
sdd status
sdd instructions ship --json
sdd ship close --branch <branch> --json
\`\`\`

Workflow:

1. Resolve the target branch/partition from \`sdd status\` or the user's explicit branch.
2. Confirm goal-verify has recorded aligned truthAlignment or validated reconciliation truth.
3. Have ship-manager/release agent author \`.sdd/runs/<branch>/ship/*.md\` evidence, including \`ship-collaboration-contract-vN.md\`; write \`specs/<branch>/release.md\` only as an explicit ship-agent artifact if needed.
4. Run \`sdd ship close --branch <branch> --json\`; runtime validates readiness refs/contracts/truthAlignment and writes only \`.sdd/runtime.sqlite\`.
5. Run generated-entry drift, current-run health, typecheck, test, build, and package dry-run gates when preparing a real package release.
6. Stop before publish, push, tag, deploy, or external release creation unless the user explicitly approves that separate action.

Do not skip failed gates, do not treat historical doctor debt as a release blocker unless it affects current evidence, and do not let runtime author release Markdown.`
      }
    ];
  }
};

export function getAiToolAdapters(selection: AiToolSelection = 'auto'): AiToolAdapter[] {
  if (selection === 'none') {
    return [];
  }
  if (selection === 'auto' || selection === CLAUDE_CODE_TOOL_ID) {
    return [claudeCodeAdapter];
  }
  return [];
}

export function projectAiToolEntries(options: AiProjectionOptions = {}): ProjectedAiEntry[] {
  return getAiToolAdapters(options.tool).flatMap((adapter) =>
    adapter.entries().map((entry) => renderProjectedEntry(adapter, entry))
  );
}

export async function applyAiToolEntries(projectRoot: string, options: AiProjectionOptions = {}): Promise<AiProjectionResult[]> {
  const results: AiProjectionResult[] = [];
  for (const adapter of getAiToolAdapters(options.tool)) {
    const entries: AiEntryStatusReport[] = [];
    const templates = adapter.entries();
    const projectedEntries = templates.map((template) => renderProjectedEntry(adapter, template));
    const expectedPaths = new Set(projectedEntries.map((projected) => normalizeRelativePath(projected.relativePath)));
    for (const projected of projectedEntries) {
      entries.push(await applyEntry(projectRoot, projected, options.check === true, options.force === true));
    }
    entries.push(...await inspectObsoleteManagedEntries(projectRoot, adapter, templates, expectedPaths, options.check === true, options.force === true));
    results.push({ tool: adapter.id, entries });
  }
  return results;
}

export async function checkAiToolEntryDrift(projectRoot: string, options: AiProjectionOptions = {}): Promise<AiProjectionResult[]> {
  return applyAiToolEntries(projectRoot, { ...options, check: true });
}

export function summarizeAiProjectionStatus(results: AiProjectionResult[]): 'PASS' | 'WARN' | 'FAIL' {
  const statuses = results.flatMap((result) => result.entries.map((entry) => entry.status));
  if (statuses.some((status) => status === 'foreign' || status === 'conflict' || status === 'drifted' || status === 'user-modified' || status === 'missing' || status === 'obsolete')) {
    return 'FAIL';
  }
  if (statuses.some((status) => status === 'skipped')) {
    return 'WARN';
  }
  return 'PASS';
}

function commandEntry(id: string, relativePath: string, action: string, summary: string): AiToolEntryTemplate {
  return {
    id,
    kind: 'command',
    relativePath,
    title: `SDD ${action}`,
    body: `${summary}\n\nRun:\n\n\`\`\`bash\nsdd instructions ${action} --json\n\`\`\`\n\nThen follow the returned CLI/core instruction payload.\n`
  };
}

function workflowCommandEntry(id: string, relativePath: string, action: string, summary: string, helperCommand: string): AiToolEntryTemplate {
  return {
    id,
    kind: 'command',
    relativePath,
    title: `SDD ${action}`,
    body: `${summary}\n\nRun:\n\n\`\`\`bash\nsdd instructions ${action} --json\n${helperCommand}\n\`\`\`\n\nUse the helper command output as the canonical format reference. Keep harness metadata such as change_surface, implementation_wave, validation_batch, validation_timing, requires_verify_before_next, agent_fit, verification_availability, autonomy, allowed_agents, and required_artifacts inside the fenced sdd-task block; keep companion sections such as #### Boundary and #### Acceptance outside the fence. Then follow the returned CLI/core instruction payload.\n`
  };
}

function renderProjectedEntry(adapter: AiToolAdapter, entry: AiToolEntryTemplate): ProjectedAiEntry {
  const hash = hashManagedBody(entry.body);
  const frontmatter = [
    '---',
    'sdd_managed: true',
    `sdd_contract: ${AI_ENTRY_CONTRACT}`,
    `sdd_version: "${SDD_VERSION}"`,
    `sdd_tool: ${adapter.id}`,
    `sdd_artifact_kind: ${entry.kind}`,
    `sdd_artifact_id: ${entry.id}`,
    'sdd_source: sdd-agent-platform',
    `sdd_hash: sha256:${hash}`,
    '---'
  ].join('\n');

  return {
    tool: adapter.id,
    id: entry.id,
    kind: entry.kind,
    relativePath: entry.relativePath,
    content: `${frontmatter}\n\n${entry.body}`,
    hash,
    version: SDD_VERSION,
    ownership: 'sdd-managed',
    sourceContract: AI_ENTRY_CONTRACT
  };
}

async function applyEntry(projectRoot: string, projected: ProjectedAiEntry, checkOnly: boolean, force: boolean): Promise<AiEntryStatusReport> {
  const absolutePath = path.join(projectRoot, projected.relativePath);
  const existing = await readFile(absolutePath, 'utf8').catch((error: unknown) => {
    if (isNodeError(error) && error.code === 'ENOENT') {
      return null;
    }
    throw error;
  });

  if (existing === null) {
    if (!checkOnly) {
      await mkdir(path.dirname(absolutePath), { recursive: true });
      await writeFile(absolutePath, projected.content, 'utf8');
      return statusReport(projected, 'created', 'Managed AI entry created.');
    }
    return statusReport(projected, 'missing', 'Managed AI entry is missing.', 'Run sdd update.');
  }

  const current = inspectManagedEntry(existing);
  if (!current.managed) {
    return statusReport(projected, 'foreign', 'Target path exists but is not managed by sdd.', 'Move the file or choose another entry path before running sdd update.');
  }

  if (current.contract !== AI_ENTRY_CONTRACT) {
    return statusReport(projected, 'conflict', `Managed AI entry contract mismatch: ${current.contract ?? 'missing'}.`, 'Review the file before running sdd update.');
  }

  if (current.version === SDD_VERSION && current.hash === projected.hash && current.bodyHash === projected.hash) {
    return statusReport(projected, 'unchanged', 'Managed AI entry is current.');
  }

  if (current.bodyHash !== current.hash && (checkOnly || !force)) {
    return statusReport(projected, 'user-modified', 'Managed AI entry has user modifications outside the recorded hash.', 'Review manually; sdd update will not overwrite user-modified entries by default.');
  }

  if (!checkOnly) {
    await writeFile(absolutePath, projected.content, 'utf8');
    return statusReport(projected, 'updated', 'Managed AI entry refreshed.');
  }

  return statusReport(projected, 'drifted', 'Managed AI entry template drifted from the platform projection.', 'Run sdd update.');
}

async function inspectObsoleteManagedEntries(
  projectRoot: string,
  adapter: AiToolAdapter,
  templates: AiToolEntryTemplate[],
  expectedPaths: Set<string>,
  checkOnly: boolean,
  force: boolean
): Promise<AiEntryStatusReport[]> {
  const reports: AiEntryStatusReport[] = [];
  for (const absolutePath of await listManagedEntryCandidatePaths(projectRoot, templates)) {
    const relativePath = normalizeRelativePath(path.relative(projectRoot, absolutePath));
    if (expectedPaths.has(relativePath)) {
      continue;
    }

    const existing = await readFile(absolutePath, 'utf8');
    const current = inspectManagedEntry(existing);
    if (!current.managed || current.contract !== AI_ENTRY_CONTRACT || current.tool !== adapter.id) {
      continue;
    }

    const obsolete = obsoleteProjectedEntry(adapter, relativePath, current);
    if (current.bodyHash !== current.hash && !force) {
      reports.push(statusReport(obsolete, 'user-modified', 'Obsolete managed AI entry has user modifications.', 'Review manually; sdd update will not remove user-modified obsolete entries by default.'));
      continue;
    }

    if (checkOnly) {
      reports.push(statusReport(obsolete, 'obsolete', 'Managed AI entry is no longer projected.', 'Run sdd update to remove the obsolete entry.'));
      continue;
    }

    await unlink(absolutePath);
    reports.push(statusReport(obsolete, 'removed', 'Obsolete managed AI entry removed.'));
  }
  return reports;
}

async function listManagedEntryCandidatePaths(projectRoot: string, templates: AiToolEntryTemplate[]): Promise<string[]> {
  const directories = new Set<string>();
  for (const template of templates) {
    const directory = normalizeRelativePath(path.dirname(template.relativePath));
    directories.add(directory);
    if (directory.startsWith('.claude/commands/')) {
      directories.add('.claude/commands');
    }
    if (directory.startsWith('.claude/skills/')) {
      directories.add('.claude/skills');
    }
  }
  const files = new Set<string>();
  for (const directory of directories) {
    await collectFiles(path.join(projectRoot, directory), files);
  }
  return [...files];
}

async function collectFiles(directory: string, files: Set<string>): Promise<void> {
  const entries = await readdir(directory, { withFileTypes: true }).catch((error: unknown) => {
    if (isNodeError(error) && error.code === 'ENOENT') {
      return [];
    }
    throw error;
  });
  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await collectFiles(absolutePath, files);
    } else if (entry.isFile()) {
      files.add(absolutePath);
    }
  }
}

function obsoleteProjectedEntry(
  adapter: AiToolAdapter,
  relativePath: string,
  current: { hash: string | null; bodyHash: string; kind: string | null; artifactId: string | null }
): ProjectedAiEntry {
  return {
    tool: adapter.id,
    id: current.artifactId ?? path.basename(relativePath, path.extname(relativePath)),
    kind: current.kind === 'skill' ? 'skill' : 'command',
    relativePath,
    content: '',
    hash: current.hash ?? current.bodyHash,
    version: SDD_VERSION,
    ownership: 'sdd-managed',
    sourceContract: AI_ENTRY_CONTRACT
  };
}

function normalizeRelativePath(relativePath: string): string {
  return relativePath.replace(/\\/g, '/');
}

function inspectManagedEntry(content: string): { managed: boolean; contract: string | null; version: string | null; hash: string | null; bodyHash: string; tool: string | null; kind: string | null; artifactId: string | null } {
  const body = content.replace(/^---\n[\s\S]*?\n---\n\n?/, '');
  return {
    managed: /^sdd_managed:\s*true\s*$/m.test(content),
    contract: readFrontmatterScalar(content, 'sdd_contract'),
    version: readFrontmatterScalar(content, 'sdd_version')?.replace(/^"|"$/g, '') ?? null,
    hash: readFrontmatterScalar(content, 'sdd_hash')?.replace(/^sha256:/, '') ?? null,
    bodyHash: hashManagedBody(body),
    tool: readFrontmatterScalar(content, 'sdd_tool'),
    kind: readFrontmatterScalar(content, 'sdd_artifact_kind'),
    artifactId: readFrontmatterScalar(content, 'sdd_artifact_id')
  };
}

function readFrontmatterScalar(content: string, key: string): string | null {
  const match = content.match(new RegExp(`^${key}:\\s*["']?([^"'\\n]+)["']?\\s*$`, 'm'));
  return match?.[1]?.trim() ?? null;
}

function hashManagedBody(body: string): string {
  return createHash('sha256').update(body, 'utf8').digest('hex');
}

function statusReport(projected: ProjectedAiEntry, status: AiEntryStatus, message: string, action?: string): AiEntryStatusReport {
  return {
    tool: projected.tool,
    id: projected.id,
    kind: projected.kind,
    relativePath: projected.relativePath,
    status,
    message,
    action,
    manifest: manifestEntry(projected, status),
    driftStatus: driftStatusFor(status)
  };
}

function manifestEntry(projected: ProjectedAiEntry, status: AiEntryStatus): ManagedAssetManifestEntry {
  return {
    path: projected.relativePath,
    artifactId: projected.id,
    tool: projected.tool,
    version: projected.version,
    hash: `sha256:${projected.hash}`,
    ownership: projected.ownership,
    driftStatus: driftStatusFor(status),
    sourceContract: projected.sourceContract,
    lastProjectedAt: new Date().toISOString()
  };
}

function driftStatusFor(status: AiEntryStatus): ManagedAssetDriftStatus {
  if (status === 'unchanged' || status === 'created' || status === 'updated' || status === 'removed') {
    return 'current';
  }
  return status;
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}

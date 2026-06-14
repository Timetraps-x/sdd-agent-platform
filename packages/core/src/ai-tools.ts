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
3. Dynamic routing comes from CLI/core output, not this skill text; follow the recommended next command before choosing a projected command bundle (\`spec\`, \`plan\`, \`tasks\`, \`execute\`, \`ship\`, or \`doctor\`). The fixed public lifecycle is \`/sdd:spec -> /sdd:plan -> /sdd:tasks -> /sdd:execute -> /sdd:ship\`.
4. If the intent is still ambiguous after status, ask one clarifying question before spec/plan/tasks/execute/ship work.
5. Treat risk, domain, collaboration, and validation depth as signals inside the fixed lifecycle stages; do not expose removed lifecycle-decision commands as public happy-path commands.
6. If status reports workflow_status=not_started, start the spec stage for the resolved Git branch partition; do not use \`sdd init\` as the workflow branch entry.
7. If status points to gaps, drift, or doctor/update work, handle that maintenance action before execute/ship.
8. If status recommends a task, run \`sdd tasks inspect <task_id>\` and use the task Boundary and Acceptance before starting \`/sdd:execute\`.
9. If status recommends implementation or validation lane work, report it as /sdd:execute lane work instead of exposing removed implementation or validation surfaces as public lifecycle stages.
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
        body: `Enter the SDD spec stage through the runtime projection and hand off to spec-manager. Do not treat this generated command as permission to directly draft a full spec.md from prompt text, and do not write subagent results as runtime primary evidence.

Run:

\`\`\`bash
sdd status
sdd instructions spec --json
sdd spec close --branch <branch> --json
\`\`\`

Use the JSON payload's \`specStageWorkOrderHandoff\` as the required handoff to \`spec-manager\`. If the handoff is missing, follow the runtime authority repair reason instead of writing \`specs/<partition>/spec.md\`.

Spec-manager owns the content chain: surface request -> reframed problem -> real intent -> scope boundary -> acceptance criterion -> evidence target. It may use scout for knowable evidence and spec-reviewer for pressure review of changelog-only specs, hidden user decisions, weak acceptance evidence, and plan/task leakage, but those side logs do not become runtime primary truth.

Final spec.md V3 contains Problem Reframing / Intent Discovery, Change Delta, Scope, Requirements with reasoning, Acceptance Criteria / Evidence Targets, Definitions / Rules, Planning Constraints / Signals, Open Questions / Ambiguity Ledger, and Close Quality Evidence. It is the semantic contract for plan/tasks and the only runtime primary spec artifact.

Scout, review, and manager outputs may exist as internal side logs, but runtime spec close accepts final \`specs/<partition>/spec.md\` ref/hash plus boundary facts, not those side logs as required evidence.

Do not include legacy lifecycle metadata, runtime gate metadata, candidate/analyzer handoff wording, implementation plan, task list, validation plan, or subagent trace in \`spec.md\`. If blocking user decisions remain before plan, spec-manager must ask the user before producing a close-ready final spec.md. After final spec.md V3 is ready, run \`sdd spec close --branch <branch> --json\`.`
      },
      {
        id: 'sdd-plan',
        kind: 'command',
        relativePath: '.claude/commands/sdd/plan.md',
        title: 'SDD plan',
        body: `Enter the plan stage through projection-backed PlanStageWorkOrderHandoff. Plan-manager produces final \`specs/<branch>/plan.md\` V3 as an AI-ready Technical Design / Detailed Design artifact for tasks.

Run:

\`\`\`bash
sdd status
sdd instructions plan --json
sdd plan close --branch <branch> --json
\`\`\`

Use the JSON payload's \`planStageWorkOrderHandoff\` as the required handoff to \`plan-manager\`. If the handoff is missing, follow the runtime authority repair reason instead of planning from latest \`specs/<partition>/spec.md\`.

Plan-manager owns technical design synthesis through the chain: code/data fact -> design implication -> technical decision -> risk control -> validation scenario. It verifies the accepted spec ref/hash, builds a concrete implementation map, resolves scout gaps, defines interface/API/schema mappings, state/data/failure/rollback model, risk controls, scenario validation matrix, and task-stage constraints.

Use \`plan-scout\` only as bounded evidence-to-plan input when code/data/domain facts are missing. Use \`plan-review-agent\` to detect \`TOO_THIN_FOR_TASKS\`, \`DENSE_BUT_SHALLOW\`, vague mappings, missing risk controls, weak validation hooks, and task-list leakage. Side logs are never runtime primary truth.

Final plan.md V3 should contain Upstream Spec Trace, Planning Problem / Strategy Framing, Current Implementation Map, Target Design Overview, Change Topology / Responsibility Boundaries, Interface / API / Schema Design, State / Data / Concurrency Design, Key Design Decisions, Alternatives Considered, Risk Controls, Validation Strategy, Rollout / Rollback / Compatibility, Task-stage Constraints, Open Questions / User Decisions, and Plan Close Quality Evidence.

Plan side logs and professional agent findings may exist as optional internal audit material, but runtime plan close accepts final \`specs/<branch>/plan.md\` ref/hash plus boundary facts, not .sdd/runs side logs as required evidence. Tasks-stage must consume accepted spec and accepted plan refs/hashes only.

Do not include task graph, task units, task decomposition, code diff, validation results, runtime gate metadata, candidate/analyzer wording, or subagent trace in \`plan.md\`. Do not let runtime author, repair, normalize, or migrate Markdown. If blocking design decisions remain before tasks, ask the user before producing a close-ready final plan.md.`
      },
      {
        id: 'sdd-tasks',
        kind: 'command',
        relativePath: '.claude/commands/sdd/tasks.md',
        title: 'SDD tasks',
        body: `Enter the tasks stage through projection-backed TasksStageWorkOrderHandoff. Tasks-manager produces final \`specs/<branch>/tasks.md\` V2 as AI-ready Implementation Tickets / Execution Playbook for \`/sdd:execute\`, not as a thin parser contract or backlog.

Run:

\`\`\`bash
sdd status
sdd instructions tasks --json
sdd tasks format
sdd tasks close --branch <branch> --json
\`\`\`

Use the JSON payload's \`tasksStageWorkOrderHandoff\` as the required handoff to \`tasks-manager\`. If the handoff is missing, follow the runtime authority repair reason instead of slicing from latest spec.md or plan.md.

Workflow:

1. Verify opened \`specs/<partition>/spec.md\` and \`specs/<partition>/plan.md\` content hashes match \`tasksStageWorkOrderHandoff.acceptedSpecRef\` and \`acceptedPlanRef\`.
2. Build coverage across requirements, acceptance criteria, plan decisions, risks, and non-goals.
3. Write or refine \`specs/<branch>/tasks.md\` using the chain: plan decision -> work-unit boundary -> dependency / rollback rationale -> internal execution sequence -> completion evidence -> one-to-one validation task -> failure route.
4. Do not mechanically split by file type. If backend Java, SQL, XML/Dubbo wiring, UI/config, or other surfaces are one rollback unit, keep them in one implementation task and write ordered internal steps for execute.
5. Every implementation task must hand off to exactly one validation task, and every validation task must validate exactly one implementation task; split broad validation scenarios into per-task checks instead of many-to-one mappings.
6. Use \`task-slicer\` when rollback unit, dependency unlock, validation closure, shared writable ownership, or parallelism safety is unclear.
7. Use \`task-review-agent\` to detect \`TOO_THIN_FOR_EXECUTE\`, \`CHECKLIST_TASKS\`, \`SCHEMA_FIRST_TASKS\`, \`BOUNDARY_CONFLICT\`, \`VALIDATION_INSUFFICIENT\`, oversized-without-sequence, many-to-one validation, scope expansion, missing expected results, and missing failure routes.
8. Each implementation task must include readable work-unit context, upstream trace, allowed and forbidden modification boundaries, rollback unit, internal sequence when broad, dependency rationale, completion evidence, one-to-one validation handoff, and failure route; \`sdd-task\` metadata supports routing but cannot replace task substance.
9. Run \`sdd tasks close --branch <branch> --json\`; accepted tasks ref/hash is handed off to execute and materialized into a minimal task routing/read model.

Do not implement code, run validation commands, silently advance to execute, expose removed verification routes as public lifecycle stages, write candidate/analyzer wording or obligation/projection payloads into tasks.md, or let runtime author Markdown.`
      },
      {
        id: 'sdd-execute',
        kind: 'command',
        relativePath: '.claude/commands/sdd/execute.md',
        title: 'SDD execute',
        body: `Use this generated command for the public /sdd:execute stage. Execute consumes an accepted tasks.md ref/hash, materializes TaskUnitProjection/ExecutionLaneProjection/TaskDependencyGraphProjection through \`sdd execute --branch <branch> --json\`, then coordinates implementation and validation boards. It may read spec.md and plan.md only as shallow constraints for ambiguity, acceptance mapping, and goal validation; it must not reread them to invent task semantics.

Run:

\`\`\`bash
sdd status
sdd instructions execute --json
sdd execute --branch <branch> --json
\`\`\`

Workflow:

1. Confirm status routes to execute or that the active public stage is execute.
2. Use \`sdd execute --branch <branch> --json\` as the runtime entry: it must reject missing/stale tasks handoff, and when the handoff is fresh it materializes task projections from the accepted tasks ref/hash before implementation.
3. Route implementation, review, and debug work through the implementation board; route validation, checkpoint, evidence-judgment, and goal-validation work through the validation board.
4. Load agent-team capability only for ready task routes from agentRouting; defer blocked tasks until dependencies clear and invalid tasks until contract repair.
5. Keep implementation, review, validation, checkpoint, and evidence-judgment inside /sdd:execute; execute closure is sdd execute close --branch <branch> --json.
6. Optional execute side evidence may be registered through runtime commands, but execute close validates accepted tasks ref/hash and materialized projections rather than fixed Markdown evidence files.
7. Report implementation and validation board state as execute lane state, not as separate public lifecycle stages.

Do not treat /sdd:cmd, CLI help, or this generated entry as a stage agent command menu; AgentAssignment.allowedCommands must come from runtime CommandObligation.`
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
2. Confirm execute has accepted implementation, validation, checkpoint, and evidence-judgment evidence for the branch.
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
    body: `${summary}\n\nRun:\n\n\`\`\`bash\nsdd instructions ${action} --json\n\`\`\`\n\nRead projectionRender.nextAction plus projectionRender.allowedCommands from the returned CLI/core instruction payload. Do not treat allowedCommands as a free-choice stage agent menu, and do not use diagnostic-only commands as the happy path.\n`
  };
}

function workflowCommandEntry(id: string, relativePath: string, action: string, summary: string, helperCommand: string): AiToolEntryTemplate {
  return {
    id,
    kind: 'command',
    relativePath,
    title: `SDD ${action}`,
    body: `${summary}\n\nRun:\n\n\`\`\`bash\nsdd instructions ${action} --json\n${helperCommand}\n\`\`\`\n\nRead projectionRender.nextAction plus projectionRender.requiredCommands[].command/effectKind/status from the returned CLI/core instruction payload. Use the helper command output only as a canonical format reference; it is not workflow authority and allowedCommands is not a free-choice stage agent menu. Keep only stable V2 anchors such as taskClass, unitType, dependencies, wave, affectedAreas, validationHandoff, validatesImplementationTasks, routingHints, sourceRequirements, sourceAcceptanceCriteria, and planRefs inside fenced sdd-task blocks; put task rationale, scope, done criteria, validation scope, pass criteria, and failure routing in readable prose outside the fence. Then follow the returned CLI/core instruction payload.\n`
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

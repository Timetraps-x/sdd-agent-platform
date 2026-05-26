export function helpText(topic?: string): string {
  if (topic === 'advanced') {
    return advancedHelpText();
  }
  if (topic === 'workflow') {
    return workflowHelpText();
  }
  return `sdd Phase 2 platform CLI

Common workflow:
  sdd init [--force] [--ai <mode>] [--scaffold-docs] [--json]
  sdd status [--branch <branch>] [--json|--compact-json]
  sdd statusline [--branch <branch>] [--json|--compact-json]
  sdd tasks inspect <task_id> [--branch <branch>] [--json|--compact-json]
  sdd tasks route <task_id> [--branch <branch>] [--approved] [--json|--compact-json]
  sdd do task <task_id> [--approved] [options]
  sdd test task <task_id> [--branch <branch>] [--run <run_id>] [--command <command>] [--timeout-ms <ms>] [--json|--compact-json]
  sdd test wave [--branch <branch>] [--wave <n>] [--task <task_id>]... [--approved] [--json|--compact-json]
  sdd test batch <batch_id> [--branch <branch>] [--approved] [--json|--compact-json]
  sdd subagents run <task_id> [--agent <agent>]... [--branch <branch>] [--run <run_id>] [--timeout-seconds <n>] [--approved] [--json|--compact-json]
  sdd ship [--branch <branch>] [--dry-run] [--json|--compact-json]
  sdd doctor [fast|deep] [--latest-only] [--all-runs] [--json|--compact-json]
  sdd doctor recover [--branch <branch>] [--json|--compact-json]

Diagnostic / recovery / compatibility:
  sdd verifies write [--branch <branch>] [--force] [--json|--compact-json]
  sdd verify task <task_id> [--branch <branch>] [--run <run_id>] [--json|--compact-json]
  sdd sync-back inspect [<run_id>] [--task <task_id>] [--branch <branch>] [--json|--compact-json]
  sdd sync-back apply [<run_id>] [--task <task_id>] [--branch <branch>] [--approved] [--json|--compact-json]

Evidence helpers:
  sdd run create
  sdd run list [--json]
  sdd run inspect <run_id> [--json|--compact-json]
  sdd run index rebuild|inspect|query [options] [--json|--compact-json]
  sdd artifact template <path> --task <task_id> --agent <agent> [--run <run_id> --write]
  sdd artifact validate <run_id> <path> [--task <task_id>] [--agent <agent>] [--json|--compact-json]
  sdd evidence summary <run_id> [--task <task_id>] [--json|--compact-json]
  sdd context build --task <task_id> --mode do|verify|sync-back|doctor [--agent <agent>] [--branch <branch>] [--profile brief|normal|forensic] [--json|--compact-json]

Generated AI entries:
  sdd update [--check] [--force] [--ai <mode>]
  sdd instructions [action] [--json|--compact-json]

More help:
  sdd help workflow     Show core workflow options.
  sdd help advanced     Show platform/agent/runtime commands.

Notes:
  sdd init is project-level setup; workflow partition docs are created/refined by the spec/plan/tasks stages.
  init --branch is legacy starter-doc scaffolding; prefer sdd status --branch and the current recommended next command for workflow partitions.
`;
}

export function workflowHelpText(): string {
  return `sdd workflow help

Core path:
  1. sdd spec --branch <branch>
  2. sdd plan --branch <branch>
  3. sdd tasks --branch <branch>  # owns tasks.md and verify.md contract authoring
  4. sdd do task <task_id> [--branch <branch>]  # sequential implementation evidence
  5. sdd test task <task_id> [--branch <branch>]  # strict/task_end or explicit override
  6. sdd test batch <batch_id> [--branch <branch>]  # batch_end accumulated tasks
  7. sdd test wave [--branch <branch>] [--wave <n>]  # wave_end or verify-selected wave
  8. decision card if workflow policy requires human review
  9. sdd ship --branch <branch> [--dry-run]

Diagnostic/recovery only:
  sdd verifies write --branch <branch> [--force]
  sdd verify task <task_id> [--branch <branch>] [--run <run_id>]
  sdd sync-back inspect|apply [<run_id>] --task <task_id> [--branch <branch>]

JSON:
  --json prints readable JSON; --compact-json prints one-line JSON for logs and scripts.
`;
}

export function advancedHelpText(): string {
  return `sdd advanced help

Runtime/catalog:
  sdd agent-runtime inspect|validate [--json]
  sdd agent-capabilities list|validate [--json]
  sdd command-team inspect|validate|decide [--json]
  sdd skill-capabilities list|inspect [--json]
  sdd capability-sources list|inspect [--json]
  sdd external-packs inspect <source_id> [--json]
  sdd team-mode inspect [--task <id>] [--team-mode [auto|force|off]] [--no-team-mode] [--json]
  sdd progress [--branch <branch>] [--json|--compact-json]

Harness/platform:
  sdd workflow list|inspect|validate [--json]
  sdd agents list|inspect|validate [--json]
  sdd query-status inspect|validate [--json]
  sdd eval inspect|validate [--json]
  sdd learning inspect|validate [--json]
  sdd context-pack inspect|validate [--json]
  sdd capabilities list|inspect [--json]
  sdd governance inspect|evaluate [options]
  sdd plugins list|inspect [--json]
  sdd queue list|inspect [options]
  sdd state-machine inspect [--json]
  sdd workers list|inspect [--json]

Execution/isolation:
  sdd background run|inspect [options]
  sdd subagents run <task_id> [--agent <agent>]... [--branch <branch>] [--json|--compact-json]
  sdd worker-runtime claim|heartbeat|status|inspect [options]
  sdd isolation inspect <task_id> [options]
  sdd graph inspect [--branch <branch>] [--json]
  sdd wave inspect|run|executor [options]
  sdd worktree create|inspect|keep|remove [options]

Foreground subagents:
  Runs synchronously and collects non-authoritative evidence artifacts only; it does not approve, sync-back, or ship.

Legacy init partition option:
  sdd init --branch <branch> creates starter docs for that branch, but normal workflow partitioning belongs to sdd status --branch plus the spec/plan/tasks stages.
`;
}

export function taskFormatText(): string {
  return `# Canonical sdd-task format

\`\`\`sdd-task
id: T1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
plan_refs:
  - "§4 Target Design Overview"
affected_files:
  - path/to/file
change_surface: frontend_only | backend_only | full_stack | docs_only | config_only | unknown
implementation_wave: wave-1
validation_batch: validation-batch-1
validation_timing: task_end | batch_end | wave_end
requires_verify_before_next: true | false
validation:
  - command string
risk:
  - state-machine
agent_fit:
  - scout
  - implementer
  - reviewer
  - validator
verification_availability:
  - unit:command string
  - build:command string
autonomy: full_sdd_with_checkpoint
allowed_agents:
  - scout
  - implementer
  - reviewer
  - validator
required_artifacts:
  - artifacts/review-T1.md
  - artifacts/validation-T1.md
\`\`\`

Put contract metadata inside the fenced block: acceptance_refs, plan_refs, affected_files, change_surface, implementation_wave, validation_batch, validation_timing, requires_verify_before_next, agent_fit, verification_availability, autonomy, allowed_agents, and required_artifacts. Companion sections such as #### Boundary, #### Acceptance, and #### Implementation Notes must stay outside the fenced sdd-task metadata block. Frontend-only tasks must not declare Maven/Gradle backend build validation; batch_end and wave_end validation require validation_batch.

#### Boundary

Allowed implementation scope. Explicitly list forbidden scope when relevant.

#### Acceptance

- Verifiable acceptance item.

#### Implementation Notes

Reserved for explicit diagnostic/recovery sync-back notes and artifact links.
`;
}

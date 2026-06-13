# Phase 9.10 Spec — Historical Full Stage Chain Runtime Closure

## Goal

Make the historical full Phase 9 9-stage chain observable, replayable, and explainable through runtime-owned projections without turning stage-local automation into an autonomous scheduler. Phase 9.11+ supersedes this active topology with an 8-stage chain plus truthAlignment/reconciliation.

Historical baseline:

```text
LLM/stage-manager authored Markdown
  specs/<branch>/spec.md
  specs/<branch>/plan.md
  specs/<branch>/tasks.md
  specs/<branch>/verify.md
  runs/<branch>/<stage>/*.md
  source refs inside task boundary

runtime close sequence
  spec close
  plan close
  tasks close
  verifies close
  do task <task_id>
  test close
  goal-verify close
  sync-back close
  ship close

runtime-owned truth
  accepted refs/hashes
  validated StageCollaborationContract projections
  StageRuntimeDecision projections
  StageOutcome projections
  StageHandoffPacket projections
  final ship readiness projection
```

Runtime remains the only SQLite writer and must not create or modify Markdown.

## In scope

- Historical full-chain observation contract for `spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> sync-back -> ship`.
- Expected per-stage close health:
  - `spec`: `ready_for_plan`
  - `plan`: `ready_for_tasks`
  - `tasks`: `ready_for_verifies`
  - `verifies`: `ready_for_do`
  - `do`: `ready_for_test`
  - `test`: `ready_for_goal_verify`
  - `goal-verify`: `ready_for_sync_back`
  - `sync-back`: `ready_for_ship`
  - `ship`: `ship_ready`
- Chain-level summary derived from SQLite projections plus accepted refs/hashes.
- CLI/adapter output hardening so new happy path names `runs/<branch>/<stage>/*.md`, not legacy artifact paths.
- Markdown immutability verification for runtime close.

## Out of scope

- Autonomous multi-stage scheduler.
- Runtime-authored Markdown.
- Persisting Markdown bodies in SQLite.
- Giving code graph, LLM rationale, Orchestrator, stage-manager, reviewer, or skill output lifecycle authority.
- External publish/deploy/release side effects.

## Acceptance criteria

- AC-1: A clean project with LLM-authored historical full-chain artifacts closes all nine stage boundaries to final `ship_ready`; Phase 9.15 owns active 8-stage validation.
- AC-2: Each stage records a validated `StageCollaborationContract` projection and rejects ready closure if that contract is missing or invalid.
- AC-3: Each stage output includes accepted refs/hashes and closure projection refs sufficient to reconstruct the chain from SQLite.
- AC-4: Runtime close creates or mutates no Markdown; repeated close over the same authored chain has zero Markdown hash diffs.
- AC-5: Historical Phase 9.10 happy path does not require `.sdd/runs/<branch>/evidence/artifacts` or `artifacts/*.md` evidence semantics; Phase 9.11+ must also remove sync-back from active happy-path semantics.
- AC-6: Chain summary reports missing/stale/rejected stages as runtime state instead of fabricating downstream readiness.

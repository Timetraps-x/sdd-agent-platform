# Phase 8.20 Tasks — Host Subagent Timeout UX and Background Fallback Hardening

## PHASE8.20-1 — Expose foreground host invocation progress and timeout state

```sdd-task
id: PHASE8.20-1
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-1
  - AC-6
affected_files:
  - packages/core/src/execution/foreground-subagents.ts
  - packages/cli/src/renderers/execution.ts
  - packages/cli/src/commands/cli-regression.test.ts
validation:
  - node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
risk:
  - workflow-ux
  - host-runtime
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Boundary

Expose progress and diagnostic state only. Do not change subagent authority or workflow gate semantics.

### Acceptance

- Foreground subagent output shows host started, waiting, timeout, and next action states.
- JSON output carries bounded host wait metadata.
- Output states clearly that foreground subagents are non-authoritative evidence only.

## PHASE8.20-2 — Add graceful timeout and forced-kill host process policy

```sdd-task
id: PHASE8.20-2
status: pending
wave: 1
depends_on: []
acceptance_refs:
  - AC-2
  - AC-3
affected_files:
  - packages/core/src/execution/host-invocation.ts
  - packages/core/src/execution/foreground-subagents.ts
  - packages/core/src/execution/foreground-subagents.test.ts
validation:
  - node --test --import tsx packages/core/src/execution/foreground-subagents.test.ts
risk:
  - process-lifecycle
  - runtime-state
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Boundary

Only harden host process lifecycle. Do not alter artifact ingestion contract or host prompt semantics except for metadata needed to report timeout handling.

### Acceptance

- Timeout uses graceful termination followed by forced kill after a bounded grace period.
- Host invocation metadata records timeout, signal, termination mode, and captured stderr/stdout sizes.
- `TIMED_OUT` artifacts remain valid `sdd-result` artifacts and are ingested as terminal diagnostic evidence.

## PHASE8.20-3 — Keep timed-out subagent evidence out of workflow authority

```sdd-task
id: PHASE8.20-3
status: pending
wave: 2
depends_on:
  - PHASE8.20-1
  - PHASE8.20-2
acceptance_refs:
  - AC-4
  - AC-5
affected_files:
  - packages/core/src/workflow-state/latest-eligible-run.ts
  - packages/core/src/workflow-state/resolve.ts
  - packages/core/src/router/route-sdd-task.ts
  - packages/core/src/execution/foreground-subagents.ts
  - packages/core/src/execution/foreground-subagents.test.ts
validation:
  - node --test --import tsx packages/core/src/execution/foreground-subagents.test.ts packages/core/src/workflow-state/resolve.test.ts packages/core/src/router/route-sdd-task.test.ts
risk:
  - workflow-gate
  - evidence-policy
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Boundary

Preserve existing non-authoritative boundary. Do not make subagent timeout a hard global workflow failure for unrelated low-risk tasks.

### Acceptance

- Timed-out/failed subagent runs remain rejected by latest eligible selection.
- Direct/compact route guidance does not default to blocking foreground host subagents.
- High-risk route guidance can recommend background/resident worker advisory evidence without granting stage authority.

## PHASE8.20-4 — Add bounded real-host eval and docs guidance

```sdd-task
id: PHASE8.20-4
status: pending
wave: 3
depends_on:
  - PHASE8.20-1
  - PHASE8.20-2
  - PHASE8.20-3
acceptance_refs:
  - AC-7
affected_files:
  - docs/user-guide.md
  - docs/ai-readme.md
  - .claude/commands/sdd/do.md
  - .claude/skills/sdd/SKILL.md
  - packages/cli/src/help.ts
validation:
  - npm run typecheck
  - npm test
risk:
  - documentation
  - workflow-ux
allowed_agents:
  - implementer
  - reviewer
  - validator
```

### Boundary

Document behavior and add eval coverage. Do not make real host eval mandatory for default CI or deterministic Phase 8 coverage.

### Acceptance

- Docs explain foreground wait vs background/resident worker options.
- Bounded real-host eval reports PASS, TIMED_OUT, or ENV_BLOCKED without hanging the whole suite.
- Existing Phase 8.1-8.19 deterministic coverage remains unchanged.

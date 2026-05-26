# Phase 8.20 Validation — Host Subagent Timeout UX and Background Fallback Hardening

## Planned validation

This phase is planned only. No runtime fix is implemented in the current pass.

## Required checks when implemented

- Focused host invocation tests cover:
  - valid host output with one `sdd-result` block;
  - host command unavailable;
  - host timeout with graceful termination;
  - host timeout with forced kill after grace period;
  - timeout artifact ingestion and runtime projection recording.
- Workflow authority tests cover:
  - timed-out subagent result is not latest eligible;
  - timed-out subagent result cannot satisfy validation PASS;
  - timed-out subagent result cannot satisfy sync-back apply or ship readiness;
  - low-risk route guidance does not default to mandatory foreground host subagent.
- CLI UX tests cover:
  - text output includes host wait/timeout state;
  - JSON output includes bounded host metadata and next action;
  - deep-read refs and summary refs remain separated.
- Real-host smoke is optional and bounded:
  - if host returns a valid artifact, record completed evidence;
  - if host times out, record `TIMED_OUT` evidence and mark the smoke as environment/runtime timeout, not workflow PASS;
  - if host is unavailable, report ENV_BLOCKED.

## Validation commands

```powershell
npm run typecheck
node --test --import tsx packages/core/src/execution/foreground-subagents.test.ts packages/core/src/workflow-state/resolve.test.ts packages/core/src/router/route-sdd-task.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm test
```

## Completion evidence placeholder

- Pending implementation.
- Pending focused test evidence.
- Pending bounded real-host smoke report.

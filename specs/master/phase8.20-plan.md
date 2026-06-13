# Phase 8.20 Plan — Host Subagent Timeout UX and Background Fallback Hardening

## Implementation approach

1. Add host invocation progress states to foreground subagent runtime.
   - Record host invocation start, waiting, timeout-pending, terminated, and force-killed events.
   - Keep existing `sdd-result` wrapping for host failures and timeouts.

2. Harden process termination.
   - On timeout, send graceful termination first.
   - After a short grace period, force-kill still-running host processes.
   - Persist both signals in host invocation metadata.

3. Improve CLI/status UX.
   - Render foreground subagent wait/timeout state clearly in text output.
   - Include bounded JSON fields for timeoutSeconds, elapsedSeconds, timedOut, terminationMode, and nextAction.
   - Make `status`/`run inspect` expose that the workflow is not passed and the artifact is diagnostic only.

4. Add routing guidance for foreground vs background/resident workers.
   - Keep low-risk direct/compact paths from being blocked by default real host subagents.
   - Recommend background/resident worker for high-risk advisory evidence when long-running model work is expected.

5. Validate with focused deterministic tests and one bounded real-host eval.
   - Use injected host command tests for completed, timeout, unavailable-command, and forced-kill paths.
   - Keep the real-host eval short and report environment BLOCKED/TIMED_OUT without failing Phase 8.1-8.19 coverage.

## Files likely affected

- `packages/core/src/execution/host-invocation.ts`
- `packages/core/src/execution/foreground-subagents.ts`
- `packages/cli/src/renderers/execution.ts`
- `packages/cli/src/commands/execution.ts`
- `packages/core/src/execution/*test.ts`
- `packages/cli/src/commands/cli-regression.test.ts`
- `.claude/commands/sdd/do.md`
- `.claude/commands/sdd/tasks.md`
- `.claude/skills/sdd/SKILL.md`
- `docs/user-guide.md`
- `docs/ai-readme.md`

## Validation commands

```powershell
npm run typecheck
node --test --import tsx packages/core/src/execution/foreground-subagents.test.ts packages/core/src/execution/background-executor.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm test
```

Optional real-host smoke, only when the environment is available:

```powershell
node D:\project\temp-sdd\node_modules\sdd-agent-platform\packages\cli\dist\main.js subagents run LOW --branch feature --agent reviewer --timeout-seconds 60 --approved --compact-json
```

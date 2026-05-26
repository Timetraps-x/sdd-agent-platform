# Phase 8.15 Validation — Agent-Team Evidence / Proposal / LLM Advisor Substrate

## Status

COMPLETED — Phase 8.15 agent-team evidence, proposal, and LLM advisor substrate are implemented and validated after post-review alignment.

## Required validation layers

### 1. Authority boundary

Expected coverage:

- RoleResult rejects lifecycle transition fields.
- stage owner and final gate decider cannot be an agent/team/subagent record.
- direct profile can run without mandatory team activation.

### 2. Fan-in evidence substrate

Expected coverage:

- FanInEvidenceSet references role results, durable gaps, proposals, advisor assessments, and canonical evidence.
- fan-in construction does not decide PASS/BLOCKED.

### 3. LLM advisor advisory-only behavior

Expected coverage:

- advisor assessments persist as advisory.
- advisor pass-like output cannot override hard failures.
- missing advisor does not block direct profile hard-check-only flows.

### 4. UX visibility

Expected coverage:

- status/doctor/task evidence view display stage team, role result, advisor, proposal, and gap state.

## Alignment closure

- Runtime-store write boundaries validate fan-in evidence so callers cannot bypass builder authority checks or persist `gateInputOnly=false`.
- Advisor assessment records include validity and confidence metadata for Phase 8.16 policy consumption without creating false PASS.

## Commands

```powershell
node --test --import tsx packages/core/src/execution/stage-team-runtime.test.ts
node --test --import tsx packages/core/src/storage/runtime-store.test.ts
node --test --import tsx packages/core/src/verification/single-task-loop.test.ts
node --test --import tsx packages/core/src/doctor/doctor.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run typecheck
```

## Executed validation — 2026-05-22

```powershell
node --test --import tsx packages/core/src/config/init-project.test.ts packages/core/src/planning/task-graph.test.ts packages/core/src/planning/wave-plan.test.ts packages/core/src/router/route-sdd-task.test.ts packages/core/src/execution/background-executor.test.ts packages/core/src/execution/resident-worker.test.ts packages/core/src/execution/wave-executor.test.ts packages/core/src/governance/policy.test.ts
node --test --import tsx packages/core/src/sync-back/sync-back.test.ts packages/core/src/verification/single-task-loop.test.ts
node --test --import tsx packages/cli/src/commands/cli-regression.test.ts
npm run typecheck
npm test
```

Results:

- execution/planning/router/governance focused regression: 42/42 PASS.
- sync-back and single-task-loop focused regression: 22/22 PASS.
- CLI regression: 40/40 PASS.
- `npm run typecheck`: PASS.
- `npm test`: PASS.

Coverage notes:

- agent/team/subagent outputs remain durable evidence/proposal/advisory inputs only.
- advisor invalidity/high concern/low confidence feeds deterministic policy instead of overriding hard checks.
- direct profile flows remain runnable without mandatory team activation when hard checks pass.

## Completion rule

Phase 8.15 passes because agent-team/advisor output is durable, queryable, and useful as gate input without gaining lifecycle authority.

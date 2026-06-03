# Phase 9.10 Validation — Historical Full Stage Chain Runtime Closure

## Baseline real LLM validation

Clean project:

```text
temp-sdd/real-llm-fullchain-20260530-001/project
```

LLM/stage-manager authored surfaces:

```text
specs/master/spec.md
specs/master/plan.md
specs/master/tasks.md
specs/master/verify.md
packages/app/login.ts
runs/master/spec/*.md
runs/master/plan/*.md
runs/master/tasks/*.md
runs/master/verifies/*.md
runs/master/do/*.md
runs/master/test/*.md
runs/master/goal-verify/*.md
runs/master/sync-back/*.md
runs/master/ship/*.md
```

Task boundary used for do-stage replay:

```text
LOGIN-1
```

## Historical runtime close sequence observed

```text
sdd spec close --branch master --compact-json      -> ready_for_plan
sdd plan close --branch master --compact-json      -> ready_for_tasks
sdd tasks close --branch master --compact-json     -> ready_for_verifies
sdd verifies close --branch master --compact-json  -> ready_for_do
sdd do task LOGIN-1 --branch master --compact-json -> completed / ready_for_test
sdd test close --branch master --compact-json      -> ready_for_goal_verify
sdd goal-verify close --branch master --compact-json -> ready_for_sync_back
sdd sync-back close --branch master --compact-json -> ready_for_ship
sdd ship close --branch master --compact-json      -> ship_ready
```

Every close registered a validated stage collaboration contract:

```text
runs/master/spec/spec-collaboration-contract-v1.md
runs/master/plan/plan-collaboration-contract-v1.md
runs/master/tasks/tasks-collaboration-contract-v1.md
runs/master/verifies/verifies-collaboration-contract-v1.md
runs/master/do/do-collaboration-contract-v1.md
runs/master/test/test-collaboration-contract-v1.md
runs/master/goal-verify/goal-verify-collaboration-contract-v1.md
runs/master/sync-back/sync-back-collaboration-contract-v1.md
runs/master/ship/ship-collaboration-contract-v1.md
```

## Markdown immutability observation

After the successful historical full-chain close, the same nine runtime commands were re-run with a Markdown snapshot around them.

Observed result:

```json
{
  "repeatedCloseCommands": 9,
  "markdownFilesBefore": 51,
  "markdownFilesAfter": 51,
  "markdownHashDiffs": 0,
  "legacySddRunMarkdownFiles": 0,
  "legacySddRunMarkdownRefs": []
}
```

This validates the core Phase 9 boundary: runtime close may write SQLite projections/events, but it did not create or mutate Markdown.

## Automated checks observed after Phase 9.10 read-model hardening

```text
node --test --import tsx packages/core/src/stage-collaboration.test.ts
# pass 64 / fail 0

node --test --import tsx packages/core/src/instructions.test.ts
# pass 1 / fail 0

node --test --test-name-pattern "CLI stage close|CLI do task exposes Phase 6 route|CLI status renders context source" --import tsx packages/cli/src/commands/cli-regression.test.ts
# pass 3 / fail 0

npm run build
# pass
```

Additional Phase 9.10 regression coverage now includes:

```text
full-stage chain diagnostic reports missing projections before stage closure
full-stage chain diagnostic summarizes ready chain from runtime projections
runtime close replay does not create or mutate Markdown files
CLI status renders full_stage_chain summary and compact JSON without legacy artifact path semantics
```

## Phase 9.10 validation result

Phase 9.10 preserves the real 9-stage full-chain baseline while adding reproducible chain-level summary/read-model coverage and a repeated-close Markdown immutability regression. The chain summary is derived from SQLite projections plus refs/hashes and reports missing/ready chain state without relying on runtime-authored Markdown. Phase 9.11–9.15 supersede the active topology with an 8-stage chain plus truthAlignment/reconciliation.

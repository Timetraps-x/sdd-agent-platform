# Phase 9.16 — Command Bundle Routing and Intra-Entry Stage Automation

## 定位

Phase 9.16 aligns user-visible `/sdd:*` command projections with the active 8-stage runtime topology without adding extra slash commands.

Runtime stages remain:

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
```

User-visible command bundles are:

```text
/sdd:spec  -> spec
/sdd:plan  -> plan
/sdd:tasks -> tasks -> verifies
/sdd:do    -> do
/sdd:test  -> test -> goal-verify
/sdd:ship  -> ship
```

A bundle is not workflow truth. Runtime stages, handoffs, truthAlignment, accepted evidence, and ship readiness remain SQLite/runtime truth. The bundle only decides which projected command entry should drive or resume a legal runtime stage.

## 依赖

- Phase 9.11 active topology removed `sync-back`.
- Phase 9.12 exposes truthAlignment.
- Phase 9.13 hardens accepted evidence selection and append-only rerun semantics.
- Phase 9.14 gates ship on aligned/reconciled truth.
- Phase 9.15 validates the clean 8-stage chain through real CLI usage.

## 范围

- Define command bundle routing for `/sdd:tasks` and `/sdd:test`.
- Add a bundle plan/read model with `bundle`, `targetRuntimeStage`, `resumeMode`, `canonicalCommand`, and internal auto-advance metadata.
- Update status/next-intent routing so accepted `test` evidence routes to `goal-verify` before ship readiness.
- Update generated Claude Code slash command entries so `/sdd:tasks` documents `tasks close` then `verifies close`, and `/sdd:test` documents `test` then `goal-verify close`.
- Update CLI instructions/help/workflow gate descriptions away from legacy `artifacts/*.md` and `.sdd/runs/<branch>/evidence/artifacts` happy-path semantics.
- Validate with real package install, `sdd init`, generated `/sdd:*` entries, and real LLM-style authored stage evidence in a clean temp project.

## 非目标

- Do not add user-visible `/sdd:verifies` or `/sdd:goal-verify` entries.
- Do not collapse `verifies` into `tasks` or `goal-verify` into `test` as runtime stages.
- Do not allow stage managers to cross runtime-stage boundaries on their own.
- Do not reintroduce `sync-back` as an active stage or generated command.
- Do not restore legacy run-relative `artifacts/*.md` as the new do/test evidence surface.
- Do not let runtime create or mutate Markdown.

## 交付物

- `../phase9.16-spec.md`
- `../phase9.16-plan.md`
- `../phase9.16-tasks.md`
- `../phase9.16-validation.md`
- Bundle-aware status/instruction/generated-entry/runtime routing changes.
- Real install/init/generated slash-entry validation evidence.

## 验收标准

- `/sdd:tasks` is the only user-visible bundle for both `tasks` and `verifies`.
- `/sdd:test` is the only user-visible bundle for both `test` and `goal-verify`.
- Internal substage closure is exposed through bundle commands: `sdd tasks close --target verifies` and `sdd test close --target goal-verify`, not standalone normal happy-path commands.
- Status/next intent exposes target runtime stage and canonical CLI command instead of skipping `goal-verify` or inventing `/sdd:goal-verify`.
- Bundle-internal continuation happens only after a runtime handoff is ready, fresh, and inside the same bundle.
- Cross-bundle movement still returns to Orchestrator.
- Generated `/sdd:*` entries and `sdd instructions do --json` do not expose `.sdd/runs/<branch>/evidence/artifacts`, generic `artifacts/*.md`, or sync-back happy-path semantics.
- Real install/init/generated slash-entry validation runs in a clean temp project and records the observed outputs.

## 可被下游引用的产物

- Command bundle routing contract.
- Generated entry projection expectations for `/sdd:tasks` and `/sdd:test`.
- Real validation evidence proving CLI instructions, generated slash commands, and runtime stage close behavior stay aligned.

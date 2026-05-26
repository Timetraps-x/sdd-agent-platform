# Phase 8.13 Plan — Workflow Document Ownership and UX Repartition

## Implementation strategy

1. Update generated AI tool and Claude Code projection so `/sdd:syncback` is removed or marked obsolete/advanced from normal workflow entries.
2. Update root `/sdd` routing, `instructions.ts`, CLI help, and workflow renderers to use document ownership and completion consolidation language.
3. Change `/sdd:test` full workflow behavior so missing/stale/invalid `verify.md` blocks instead of silently writing it.
4. Preserve low-level CLI compatibility for sync-back, verify, and verifies commands.
5. Update README/user guide/AI README/command IA docs and CLI regression expectations.

## Likely files

- `packages/core/src/ai-tools.ts`
- `packages/core/src/instructions.ts`
- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/verification/test-runtime.ts`
- `packages/cli/src/help.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/commands/cli-regression.test.ts`
- `.claude/skills/sdd/SKILL.md`
- `.claude/commands/sdd/tasks.md`
- `.claude/commands/sdd/test.md`
- `.claude/commands/sdd/sync-back.md`
- `README.md`
- `docs/user-guide.md`
- `docs/ai-readme.md`
- `docs/architecture/command-information-architecture.md`
- `templates/tasks-template.md`

## Compatibility strategy

- Keep CLI paths stable for scripts and old runs.
- If a managed `/sdd:sync-back` projection exists, `sdd update` should remove or mark it obsolete.
- Provide explicit compat/recovery command for verify refresh rather than hidden `/sdd:test` mutation.

## Validation plan

- CLI regression for generated entries and help grouping.
- Test-runtime regression for strict verify behavior.
- Status/next-intent regression for no happy-path sync-back recommendation.
- Smoke low-level `sdd sync-back inspect` compatibility.

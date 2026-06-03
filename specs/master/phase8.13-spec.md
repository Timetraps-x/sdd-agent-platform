# Phase 8.13 Spec — Workflow Document Ownership and UX Repartition

## Goal

Make the normal SDD workflow reflect the post-8.12 ownership model: `/sdd:tasks` owns task and verification design contracts, `/sdd:test` consumes them, and `/sdd:syncback` is no longer a normal user-facing happy-path step.

## Requirements

- `/sdd:tasks` is the normal UX owner for `tasks.md`, `verify.md`, implementation wave declarations, validation wave declarations, and review gate declarations.
- `verify.md` remains authored by the `verification-designer` role and independent from task planning and implementation authority.
- Full workflow `/sdd:test` must block on missing, stale, or invalid `verify.md`; it must not silently generate or refresh it.
- Low-level `sdd sync-back inspect|apply`, `sdd verifies *`, and `sdd verify task` remain available for diagnostic, recovery, replay, and compatibility.
- Normal help, instructions, status next-intent, and generated slash projections must not recommend `/sdd:syncback` as the happy path after PASS.

## Acceptance criteria

- AC-1: Normal `/sdd` and generated Claude Code entries do not expose `/sdd:syncback` as the next workflow stage.
- AC-2: `sdd sync-back inspect|apply` remains stable and documented as low-level diagnostic/recovery/replay CLI.
- AC-3: Full workflow `/sdd:test` returns BLOCKED for missing/stale/invalid `verify.md` and points back to `/sdd:tasks` or an explicit recovery command.
- AC-4: `/sdd:tasks` docs/instructions identify `verify.md`, wave declarations, and review gate declarations as stage outputs.
- AC-5: help/docs/instructions separate normal workflow commands from diagnostic/compatibility commands.

## Out of scope

- Semantic hashes, durable gaps, agent-team substrate, hybrid workflow-gate, validation wave runtime, semantic writeback, and Phase 10 graph signals.

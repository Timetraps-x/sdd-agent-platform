# Phase 8.18 Spec — Workflow UX Consolidation, Migration, and Phase 10 Readiness

## Goal

Consolidate the post-8.12 workflow UX and migration boundary so normal users follow `/sdd:spec` → `/sdd:plan` → `/sdd:tasks` → `/sdd:do` → `/sdd:test` → decision card if needed → `/sdd:ship`, while legacy diagnostics and Phase 10 graph signals remain compatible and non-authoritative.

## Requirements

- Freeze normal UX around `/sdd:spec`, `/sdd:plan`, `/sdd:tasks`, `/sdd:do`, `/sdd:test`, decision cards, and `/sdd:ship`.
- Classify `sdd verifies *`, `sdd verify task`, and `sdd sync-back inspect|apply` as diagnostic / compatibility / recovery / replay commands.
- Update README, user guide, AI README, command IA, architecture docs, help, instructions, generated entries, and status next-intent to reflect the consolidated flow.
- Provide compatibility/migration checks for old `verify.md`, old `tasks.md`, old `runs.state_json.syncBack`, old sync-back proposal payloads, legacy sidecars, old managed `/sdd:sync-back` projection, and schema mismatch diagnostics.
- Validate direct-safe, full SDD, validation wave, blocked run selector, formatting-only doc drift, semantic task change, advisor high concern, hard fail override prevention, old sync-back replay, and durable gap lifecycle cases.
- Record Phase 10 readiness: code graph signals are optional advisory inputs only and cannot replace Phase 8 gate truth.

## Acceptance criteria

- AC-1: Normal UX no longer recommends `/sdd:syncback`, while low-level sync-back inspect/apply can still replay/repair diagnostic state.
- AC-2: `/sdd:test` does not silently generate `verify.md`.
- AC-3: Formatting-only markdown changes do not cause verify stale or latest eligible hard rejection.
- AC-4: Semantic task changes correctly stale/block verify and gate eligibility.
- AC-5: Blocked runs are not selected by latest eligible for apply.
- AC-6: Hard failures cannot be overridden by LLM advisor output.
- AC-7: Durable gap lifecycle is visible through status, doctor, explain/recover, and task evidence view.
- AC-8: Phase 8.3-8.12 baseline tests and real cases remain green.
- AC-9: Phase 10 readiness states graph signals are optional advisory inputs only.

## Out of scope

- Implementing Phase 10 graph providers, dashboards, vector retrieval, runtime compaction, or retention scoring.
- Removing low-level diagnostic CLI.
- Automatically upgrading old imported state to authoritative PASS.
- Adding new foundation beyond consolidation, migration, and readiness checks.

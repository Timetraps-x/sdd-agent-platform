# Phase 8.10 Spec — Workflow UX and AI Host Adapter Contract

## Goal

Make SDD workflow UX reliable across Claude Code, Codex, OpenCode, and future AI coding hosts by separating host-neutral workflow intent from host-specific projections.

## Requirements

- Core emits next stage, next intent, canonical command, gate/inspection semantics, evidence requirement, and blocking reason.
- Host adapters project that intent into Claude Code, Codex, OpenCode, or unsupported/future adapter states.
- Inspection/navigation commands default to exit 0 when project state was successfully inspected.
- Gate/execution commands keep non-zero for blocked/fail.
- Text output consistently uses result, Why, Next, and evidence/gap hints.

## Acceptance criteria

- AC-1: Missing plan/tasks in `sdd status` is a state with exit 0, not a command failure.
- AC-2: `sdd test task` FAIL/BLOCKED remains non-zero.
- AC-3: `sdd ship --dry-run` BLOCKED remains non-zero.
- AC-4: Core next output is host-neutral and adapters carry host-specific projection.
- AC-5: Why/Next output avoids misleading failure narration.

## Out of scope

- Making Claude Code slash commands the core truth.
- Guessing Codex/OpenCode behavior without research.
- Changing validation/ship gate semantics.

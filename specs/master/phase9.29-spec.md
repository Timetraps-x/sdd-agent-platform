# Phase 9.29 Spec — Advisory NextIntent and Status Projection

## Goal

Persist nextIntent as advisory projection shared by status, instructions, slash commands, and CLI renderers.

## Scope

- Define `NextIntentProjection` with primary and alternatives.
- Define recommended, allowed, and blocked candidate semantics.
- Define status fast path and deterministic stale recompute path.
- Define projection UX contract across status/instructions/slash/CLI.

## Non-goals

- Do not make nextIntent mandatory ordering.
- Do not expose internal `verifies` or `goal-verify` as user commands.
- Do not skip readiness/gate checks during execution.

## Acceptance criteria

- AC-1: nextIntent is stored as advisory SQLite projection.
- AC-2: Executing an allowed non-primary action is not blocked only because it is not recommended.
- AC-3: Projection UX fields are shared across user-facing entries.

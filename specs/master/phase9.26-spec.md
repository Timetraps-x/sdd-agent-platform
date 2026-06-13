# Phase 9.26 Spec — Contract Projections and Stale Cascade

## Goal

Compile task and validation contracts into runtime projections with unit-level freshness.

## Scope

- Define `TaskOrchestrationProjection` from submitted `tasks.md` refs/content/hash.
- Define `ValidationUnitProjection` from submitted `verify.md` refs/content/hash.
- Add projection metadata: input refs, input hash, schema version, projector version, generated time.
- Define stale cascade for document hash, task hash, validation unit hash, evidence pointer, and projector version changes.

## Non-goals

- Do not replace authored Markdown contracts.
- Do not force full lifecycle rerun for every whole-document hash change.
- Do not use LLM parsing on the status/do/test hot path.

## Acceptance criteria

- AC-1: Projections can be deterministically rebuilt.
- AC-2: Unit-level hash changes stale only affected runtime frontiers.
- AC-3: status/do/test have projection-first design.

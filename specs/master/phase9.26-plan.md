# Phase 9.26 Plan — Contract Projections and Stale Cascade

## Approach

Turn submitted task and validation contracts into deterministic runtime projections with unit-level hash invalidation.

## Steps

1. Define task projection schema and source metadata.
2. Define validation unit projection schema and source metadata.
3. Define hash fields and projector/schema versioning.
4. Define stale cascade from document, unit, evidence, and projector changes.
5. Define deterministic rebuild and blocked-on-uncomputable behavior.

## Constraints

- Do not store full Markdown body as runtime truth.
- Do not ask LLM to parse docs on status/do/test hot paths.
- Do not force full reruns when unchanged unit hashes remain compatible.

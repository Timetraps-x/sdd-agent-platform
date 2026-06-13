# Phase 9.26 Validation — Contract Projections and Stale Cascade

## Validation approach

Validate projection and invalidation design before implementation.

## Required checks

- Confirm task and validation projection schemas include source refs/hash and version metadata.
- Confirm stale cascade is defined for document, unit, evidence, and projector changes.
- Confirm hot-path status/do/test does not rely on LLM Markdown parsing.
- Confirm unchanged unit hashes can preserve unaffected evidence.

## Pass criteria

- PASS when projection contracts and stale cascade are complete enough for implementation.
- FAIL if whole-document hash changes imply unconditional full rerun.

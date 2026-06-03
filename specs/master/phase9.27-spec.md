# Phase 9.27 Spec — Evidence Graph and Selection Pointer Authority

## Goal

Unify evidence registration and accepted evidence selection so downstream gates consume selected evidence only.

## Scope

- Define `EvidenceRecord` and evidence statuses.
- Define selection pointer freshness and stale detection.
- Define accepted/rejected/superseded/quarantined/stale behavior.
- Define pollution prevention for repeated do/test correction runs.

## Non-goals

- Do not delete historical evidence files.
- Do not let raw directory scanning satisfy gates.
- Do not reintroduce legacy artifact flags.

## Acceptance criteria

- AC-1: Downstream gates consume accepted selection pointers, not latest files.
- AC-2: Selection pointers carry enough hash/version metadata for freshness checks.
- AC-3: Non-consumable evidence statuses cannot satisfy gates.

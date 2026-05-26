# Phase 8.3 Spec — Professional Capability Domain Contract

## Goal

Define professional capability domains as first-class SDD contracts so the platform can reason about which professional skills a task requires across the full lifecycle without hardcoding business-specific gates.

## Required domains

- `solution-design`
- `architecture-design`
- `backend-engineering`
- `frontend-engineering`
- `db-data-engineering`
- `testing-quality-engineering`
- `security-engineering`
- `performance-engineering`
- `observability-engineering`
- `release-engineering`
- `ui-ux-product-design`

Existing workflow/meta domains remain valid and separate from professional domains.

## Requirements

- Each domain has stable id, stage scope, input/output expectations, authority, routing tags, material policy, provenance, and evidence expectation.
- Professional capability decisions may guide routing, material selection, review requirements, and evidence planning.
- Professional capability decisions must not own lifecycle risk, stage completion, sync-back apply, or ship readiness.
- Catalog validation must fail closed on duplicate ids, missing material packs, invalid authority, or missing required professional domain coverage.

## Acceptance criteria

- AC-1: All 11 professional domains are represented in core contracts/catalog.
- AC-2: Existing workflow/meta capability domains remain compatible.
- AC-3: Validation detects missing required domain coverage.
- AC-4: Professional domains are advisory/evidence-planning by default.
- AC-5: Tests cover catalog validity and invalid catalog cases.

## Out of scope

- Baseline pack content beyond minimal contract hooks.
- External skill/source adapter policy.
- Capability routing runtime.
- Evidence PASS semantics.

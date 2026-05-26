# Phase 8.4 Spec — SDD-native Baseline Capability Packs

## Goal

Provide thin, useful, SDD-native baseline packs for every required professional domain so routing and review can rely on project-owned contracts rather than host-specific prompt blobs.

## Requirements

- Each required professional domain has at least one baseline pack.
- Each pack declares summary, trigger stages, trigger keywords, load policy, source/provenance, context budget, expected outputs, and forbidden uses.
- Packs follow progressive disclosure: metadata is always visible; details are loaded only when triggered.
- Packs borrow Claude Code skill design principles but are not emitted as Claude Code skill projections by default.

## Baseline pack principles

- Thin entrypoint.
- Section-loadable material.
- Explicit invocation boundary.
- Evidence/review oriented output.
- No lifecycle authority.

## Acceptance criteria

- AC-1: All 11 required domains have baseline packs.
- AC-2: No baseline pack grants final risk, stage completion, sync-back, or ship authority.
- AC-3: Catalog validation catches missing pack references and missing provenance.
- AC-4: CLI/JSON output remains compact.

## Out of scope

- External source ingestion.
- Host adapter projection.
- Execution of any external skill/tool.

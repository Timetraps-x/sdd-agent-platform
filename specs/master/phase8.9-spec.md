# Phase 8.9 Spec — Capability Visibility in Status, Doctor and Ship

## Goal

Expose professional capability health, source safety, evidence readiness, and release-critical gaps through status, doctor, and ship without bloating default output.

## Requirements

- Status shows compact capability health, active domains, selected packs, source/quarantine warnings, evidence readiness, and next action.
- Doctor checks baseline coverage, invalid sources, missing provenance, quarantine misuse, stale capability decisions, and adapter compatibility.
- Ship dry-run checks release-critical capability gaps for security, performance, observability, release, DB/data, and UI/UX when relevant.
- Existing projects without capability projections remain absent-safe.

## Acceptance criteria

- AC-1: Status compactly reports capability health.
- AC-2: Doctor surfaces capability/source/adapter issues.
- AC-3: Ship blocks release-critical gaps without accepting non-authoritative external output as pass.
- AC-4: JSON keeps machine-readable diagnostics.

## Out of scope

- Host-specific adapter projection.
- Status as a gate command.
- Auto-fixing external sources.

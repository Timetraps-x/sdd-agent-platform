# Phase 8.9 Plan — Capability Visibility in Status, Doctor and Ship

## Implementation strategy

1. Add compact capability health to project status.
2. Add doctor checks for required domain coverage, unsafe sources, missing provenance, quarantine misuse, stale capability decisions, and adapter compatibility.
3. Add ship dry-run checks for release-critical capability gaps.
4. Keep absent-safe behavior for older projects.

## Likely files

- `packages/core/src/status/project-status.ts`
- `packages/core/src/doctor/checks/registries.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/core/src/lifecycle/ship.ts`
- `packages/cli/src/commands/status.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/renderers/doctor.ts`

## Validation plan

- status tests for absent-safe and populated capability diagnostics
- doctor tests for source/catalog issues
- ship tests for release-critical gaps

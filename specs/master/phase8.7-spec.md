# Phase 8.7 Spec — Capability Evidence Boundaries and Test Runtime

## Goal

Connect capability outputs to `sdd test task` evidence classification without allowing advisory or external output to become PASS by itself.

## Requirements

- Capability-related outputs are classified as accepted, candidate, quarantined, diagnostic, or blocked.
- `sdd test task` distinguishes command evidence, acceptance coverage, capability candidate evidence, and quarantined external output.
- Professional domain evidence expectations are visible for security, performance, observability, release, DB/data, testing, frontend/backend, and UI/UX.
- Missing provenance, missing acceptance refs, or quarantine prevents accepted evidence status.

## Acceptance criteria

- AC-1: Capability output without acceptance mapping does not PASS.
- AC-2: External output without provenance does not PASS.
- AC-3: Quarantined output is visible but not accepted.
- AC-4: Test JSON/text exposes evidence classification.

## Out of scope

- Changing the main test command execution model.
- Sync-back apply policy.
- Treating design notes or reviews as runtime command evidence.

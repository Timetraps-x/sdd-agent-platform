# Phase 9.27 Validation — Evidence Graph and Selection Pointer Authority

## Validation approach

Validate accepted evidence authority design before implementation.

## Required checks

- Confirm evidence statuses and selection pointer freshness are defined.
- Confirm downstream gates consume accepted selection pointers.
- Confirm rejected/superseded/quarantined/stale evidence cannot satisfy gates.
- Confirm appended correction runs preserve old evidence as audit-only unless reselected.

## Pass criteria

- PASS when selection pointer authority is explicit and stale-aware.
- FAIL if any downstream path can consume latest raw files without selection.

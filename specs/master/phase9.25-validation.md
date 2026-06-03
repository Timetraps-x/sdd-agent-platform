# Phase 9.25 Validation — Runtime Current-State Authority

## Validation approach

Validate the state authority design before implementation.

## Required checks

- Confirm lifecycle/task/validation state contracts are documented.
- Confirm stage-manager/agent-team cannot directly write authority state.
- Confirm consumability requires accepted evidence and fresh gate state.
- Confirm nextIntent is not treated as current state.

## Pass criteria

- PASS when current-state contracts and transition authority are explicit.
- FAIL if any doc treats manager recommendation or nextIntent as authoritative state.

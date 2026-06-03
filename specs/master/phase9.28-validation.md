# Phase 9.28 Validation — Manager, Team, Context, and Capability Contracts

## Validation approach

Validate manager/team/runtime/skill boundary design before implementation.

## Required checks

- Confirm manager authority and forbidden actions are explicit.
- Confirm agent-team outputs are candidate evidence only.
- Confirm skills/materials are capability resources, not workflow authority.
- Confirm context packs include source refs/hash and scoped inputs.

## Pass criteria

- PASS when the contracts prevent authority drift back to prompts or subagent declarations.
- FAIL if manager/team/skill can mark gate pass or accepted evidence directly.

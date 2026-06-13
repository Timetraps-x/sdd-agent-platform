# Phase 9.28 Plan — Manager, Team, Context, and Capability Contracts

## Approach

Make stage-manager and agent-team behavior runtime-guided without letting runtime author semantic content.

## Steps

1. Define `StageManagerContract` and forbidden authority.
2. Define `AgentTeamPlan` and selected agent/skill/material projections.
3. Define do/test context pack fields and source hash requirements.
4. Define capability registry inputs and routing outputs.
5. Define host registration path for Markdown evidence.

## Constraints

- Do not hardcode one universal team for every task.
- Do not let skills/materials own gates or state.
- Do not let context packs omit source refs/hash.

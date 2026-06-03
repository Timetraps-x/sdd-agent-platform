# Phase 9.28 Spec — Manager, Team, Context, and Capability Contracts

## Goal

Turn the agreed manager/team/runtime/skill boundaries into runtime contracts and context-pack interfaces.

## Scope

- Define `StageManagerContract`.
- Define `AgentTeamPlan`.
- Define do/test `RuntimeContextPack`.
- Define `CapabilityRegistry` and selection inputs.
- Define host registration boundary for agent-authored `.md` evidence.

## Non-goals

- Do not make runtime write evidence content.
- Do not make skills/materials workflow authority.
- Do not require fixed team membership for every task.

## Acceptance criteria

- AC-1: Manager/team/capability contracts restrict workflow authority.
- AC-2: Context packs carry source refs/hash and scoped execution inputs.
- AC-3: Agent-team outputs remain candidate evidence until runtime accepts them.

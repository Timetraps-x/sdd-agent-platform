# Phase 9.28 — Manager, Team, Context, and Capability Contracts

## 定位

Encode the already-agreed boundary between stage-manager, agent-team, runtime, host, and skills/materials into runtime contracts.

## 依赖

- Phase 9.25 current-state authority.
- Phase 9.26 task/validation projections.
- Phase 9.27 evidence selection authority.

## 范围

- Define `StageManagerContract`.
- Define `AgentTeamPlan`.
- Define `RuntimeContextPack` for do and test.
- Define `CapabilityRegistry` and selection inputs.
- Define host registration boundary for agent-authored Markdown evidence.

## 非目标

- Do not make runtime choose LLM strategy or write evidence content.
- Do not make skills/materials workflow authority.
- Do not require fixed hardcoded team membership for every task.

## 交付物

- `../phase9.28-spec.md`
- `../phase9.28-plan.md`
- `../phase9.28-tasks.md`
- `../phase9.28-validation.md`

## 验收标准

- Manager/team/capability contracts explicitly restrict workflow authority.
- do/test context packs include source refs/hash and enough scoped context to avoid reading full Markdown on the hot path.
- Agent-team outputs remain candidate evidence until runtime gate/selection accepts them.

## 可被下游引用的产物

- Stage manager authority contract.
- Agent team planning contract.
- Runtime context pack schema.
- Capability registry contract.

# Phase 9.17 — Lifecycle/Risk Entry Authority

## 定位

Phase 9.17 freezes the authority boundary for lifecycle and risk decisions after command bundle routing is aligned.

Only `/sdd` and `/sdd:spec` may create or re-decide a `LifecycleRiskDecision`. Other `/sdd:*` entries perform stage-local semantic binding against the active lifecycle and route back to lifecycle decision when the user input changes goal, scope, risk, or acceptance truth.

## 依赖

- Phase 9.16 command bundles are aligned with runtime stages.
- Phase 9.12–9.14 provide truthAlignment, reconciliation, and ship-gate runtime projections.
- User-confirmed boundary: stage entries such as `/sdd:do T1` and `/sdd:do 做登录` resolve task intent into the active lifecycle; they do not run full lifecycle/risk decision.

## 范围

- Define lifecycle/risk authority entries: `/sdd` and `/sdd:spec`.
- Define stage-local entries: `/sdd:plan`, `/sdd:tasks`, `/sdd:do`, `/sdd:test`, and `/sdd:ship`.
- Define `route_to_lifecycle_decision` when a stage entry detects new or changed goal/scope/risk/acceptance.
- Persist lifecycle/risk decisions and re-decision audit state as runtime SQLite projections/events.
- Keep Markdown for durable semantic intent/evidence such as `spec.md`, `plan.md`, `tasks.md`, `verify.md`, and `runs/<branch>/<stage>/*.md`.

## 非目标

- Do not make every `/sdd:*` entry run full risk analysis.
- Do not let stage entries silently change the active lifecycle graph.
- Do not store mutable gap/risk/lifecycle state as rewritten Markdown.
- Do not introduce a separate authoritative Orchestrator process; Claude Code main LLM acts as host conductor while runtime remains authority.

## 交付物

- `../phase9.17-spec.md`
- `../phase9.17-plan.md`
- `../phase9.17-tasks.md`
- `../phase9.17-validation.md`
- Entry authority contract for lifecycle/risk decision and stage-local re-entry.

## 验收标准

- `/sdd` and `/sdd:spec` are the only documented lifecycle/risk decision entries.
- Stage-local entries bind user text to existing workflow objects or route back to lifecycle decision.
- A detected goal/scope/risk/acceptance change produces a traceable runtime route decision instead of local mutation.
- Runtime persists lifecycle/risk authority state in SQLite projections/events.
- Generated entry/instruction text keeps stage entries lightweight and does not reintroduce legacy evidence surfaces.

## 可被下游引用的产物

- Lifecycle/risk entry authority rule.
- Stage-local entry non-authority rule.
- `route_to_lifecycle_decision` handoff expectation for Phase 9.18 routing.

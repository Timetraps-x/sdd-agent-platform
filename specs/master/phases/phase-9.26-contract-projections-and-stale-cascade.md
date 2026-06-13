# Phase 9.26 — Contract Projections and Stale Cascade

## 定位

Compile `tasks.md` and `verify.md` into runtime read models so hot-path status/do/test no longer relies on full Markdown parsing or LLM interpretation.

## 依赖

- Phase 9.25 current-state authority.
- Existing task parser and verify contract model.

## 范围

- Define `TaskOrchestrationProjection`.
- Define `ValidationUnitProjection`.
- Define projection metadata: input refs, input hash, schema version, projector version, generated time.
- Define hash invalidation and stale cascade from document/task/validation/evidence changes.
- Define deterministic rebuild behavior when projection freshness fails.

## 非目标

- Do not replace authored Markdown contracts.
- Do not make runtime author or patch `tasks.md` / `verify.md`.
- Do not require every document hash change to trigger full lifecycle rerun.

## 交付物

- `../phase9.26-spec.md`
- `../phase9.26-plan.md`
- `../phase9.26-tasks.md`
- `../phase9.26-validation.md`

## 验收标准

- Task and validation projections can be regenerated deterministically from submitted refs/content/hash.
- Unit-level hash changes invalidate only affected runtime frontiers.
- `sdd status`, `sdd do`, and `sdd test` have a projection-first path.

## 可被下游引用的产物

- Task projection contract.
- Validation unit projection contract.
- Stale cascade matrix.

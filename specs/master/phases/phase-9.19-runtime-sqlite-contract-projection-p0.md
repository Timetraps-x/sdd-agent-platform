# Phase 9.19 — Runtime SQLite Contract Projection P0

## 定位

Phase 9.19 defines the P0 runtime contract/projection model in SQLite while keeping human/agent-authored semantic contracts and evidence in Markdown.

Contract is a logical boundary, not a file-format rule.

## 依赖

- Phase 9.12 truthAlignment projection.
- Phase 9.13 evidence selection foundation.
- Phase 9.17 lifecycle/risk authority.
- User-confirmed storage boundary: mutable runtime state belongs in SQLite; durable semantic intent/evidence belongs in Markdown.

## 范围

- Define P0 SQLite projections for runtime-owned mutable state.
- Confirm runtime as the only SQLite writer.
- Confirm runtime never authors or mutates Markdown.
- Define minimal projections for stage runs, evidence refs, accepted evidence sets, selection pointers, gates, gaps/blockers, lifecycle decisions, route bindings, truthAlignment, truthReconciliation, nextIntent, and audit events.
- Define rebuild/idempotency expectations from Markdown refs/hashes and runtime audit state where applicable.

## 非目标

- Do not DB-ize full Markdown bodies or LLM rationale.
- Do not turn canonical docs into SQLite-only data.
- Do not introduce broad migration machinery beyond the P0 projection boundary.
- Do not weaken hash/ref freshness checks.

## 交付物

- `../phase9.19-spec.md`
- `../phase9.19-plan.md`
- `../phase9.19-tasks.md`
- `../phase9.19-validation.md`
- Runtime SQLite projection P0 contract.

## 验收标准

- Markdown and SQLite responsibilities are explicitly separated.
- Runtime-owned mutable state is modeled as SQLite events/projections.
- Human/agent semantic contracts remain Markdown refs with hashes.
- Same accepted Markdown input and runtime events produce idempotent read-model output.
- Hash/ref mismatch blocks close or marks stale; runtime does not rewrite Markdown to repair it.

## 可被下游引用的产物

- Markdown-vs-SQLite contract boundary.
- P0 SQLite projection inventory.
- Idempotent runtime projection expectations.

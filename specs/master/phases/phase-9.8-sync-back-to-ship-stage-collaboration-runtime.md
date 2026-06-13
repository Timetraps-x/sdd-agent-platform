# Phase 9.8 — Superseded Sync-Back-to-Ship Baseline

## 定位

Phase 9.8 曾将 artifact/runtime 模式扩展到 sync-back 阶段，并在 Phase 9.10 的真实 LLM 9-stage baseline 中验证 `goal-verify -> sync-back -> ship` 可以闭合到 `ship_ready`。该结果保留为历史基线。

Phase 9.11 起，`sync-back` 不再是 AI coding happy-path stage。它的责任被拆成 truthAlignment runtime projection、truthReconciliation decision、accepted evidence selection pointer 和 ship gate。

## 依赖

- Phase 9.7 历史 `goal-verify -> sync-back` handoff projection。
- Phase 9.10 真实 LLM full-chain validation。
- Phase 9.12/9.13 将接管 sync-back 的一致性与回写责任。

## 范围

- 保留 sync-back stage 的历史 design/validation provenance。
- 明确 `runs/<branch>/sync-back/*.md` 只属于历史 Phase 9.8/9.10 baseline，不是后续 active happy-path evidence surface。
- 明确 runtime 仍只注册 refs/hashes/projections，不生成或修改 Markdown。
- 将 canonical truth 与 accepted reality 的一致性责任迁移到 truthAlignment/truthReconciliation，而不是继续暴露 `sdd sync-back close` 作为正常下一步。

## 非目标

- 不再将 sync-back 作为 active lifecycle stage。
- 不再要求 ship 消费 `sync-back -> ship` handoff。
- 不让 runtime 写或修改 canonical Markdown；后续 reconciliation 文档仍由 owner-stage agent/stage-manager authored evidence 承载。
- 不恢复 `.sdd/runs/<branch>/evidence/artifacts` 或 `artifacts/*.md` 作为新入口语义。

## 交付物

- `../phase9.8-spec.md`
- `../phase9.8-plan.md`
- `../phase9.8-tasks.md`
- `../phase9.8-validation.md`
- Historical runtime contract/code changes for sync-back-stage registration and closure.

## 验收标准

- Historical ready case remains documented with validated `StageCollaborationContract(sync-back)`, role-separated `runs/<branch>/sync-back/*.md`, and SQLite projections from the Phase 9.10 baseline.
- Phase 9.11 removes sync-back from active topology, generated instructions, status next route, and normal CLI close happy path.
- Phase 9.12/9.13 preserve the underlying responsibility through truthAlignment/truthReconciliation projections and evidence selection pointers.
- Runtime does not create or modify Markdown.

## 下游引用

- Phase 9.12 truthAlignment and Phase 9.13 truthReconciliation replace sync-back as the active consistency mechanism.
- Phase 9.14 ship gate consumes aligned/reconciled truth instead of `sync-back -> ship` handoff.

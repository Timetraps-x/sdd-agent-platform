# Phase 9.10 — Historical Full Stage Chain Runtime Closure

## 定位

Phase 9.10 把 Phase 9.1–9.9 已落地的单 stage closure 串成可验证的历史 9-stage runtime path：`spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> sync-back -> ship`。目标不是新增自动 scheduler，而是把每个 stage 的 runtime closure、handoff、accepted refs/hashes、validated StageCollaborationContract、SQLite projection 和 CLI/adapter entrypoint 形成一条可复现的 baseline。

本 phase 以真实 LLM full-chain validation 为进入条件：LLM/stage-manager 写 `specs/<branch>/*.md` 与 `runs/<branch>/<stage>/*.md`，runtime close 只读取 refs/frontmatter/hash/contracts 并写 `.sdd/runtime.sqlite`。Phase 9.11 起，该 baseline 被 8-stage topology + truthAlignment/reconciliation supersede，但其 validation evidence 保留。

## 依赖

- Phase 9.1–9.9 stage-local collaboration runtime 已实现并通过真实 LLM chain validation。
- `StageWorkOrder` ID 对同一 branch scope 稳定，不能依赖 close 时刻的 `generatedAt`。
- `StageCollaborationContract` 已覆盖 historical spec/plan/tasks/verifies/do/test/goal-verify/sync-back/ship，并注册到 SQLite。
- 新 Phase 9 happy path 已使用 `runs/<branch>/<stage>/*.md`，不再依赖 `.sdd/runs/<branch>/evidence/artifacts` 或 `artifacts/*.md` 语义。

## 范围

- 定义 historical full-stage chain 的 runtime observation contract：每个 stage close 的 expected health、accepted ref/hash、validated collaboration contract、handoff projection 与 final ship readiness。
- 增加链路级验证/回归入口，证明 historical close sequence 可从 clean project 重放到 `ship_ready`。
- 增加链路级 read model 或 summary output，能从 SQLite projections + refs/hashes 解释当前 stage chain 状态，而不是读取 runtime-authored Markdown。
- 硬化 CLI/adapter entrypoint，使 `sdd <stage> close` 与 `sdd do task <task>` 的输出不泄漏旧 artifact path 作为新 happy-path 语义。
- 固化 runtime Markdown immutability check：重复 close 不创建、不修改任何 `.md`。
- 将 real LLM validation evidence 写入 phase validation 文档，作为 Phase 9.11–9.15 拆除 sync-back stage 的对照基线。

## 非目标

- 不实现无用户/Orchestrator 介入的 autonomous full-chain scheduler。
- 不让 runtime 生成、修复、迁移或规范化 Markdown。
- 不把 SQLite 变成 Markdown body store；SQLite 只保存 refs、hashes、status、gate metadata、projection。
- 不恢复 `.sdd/runs/<branch>/evidence/artifacts` 或 `artifacts/*.md` 为新 Phase 9 happy path。
- 不引入 Phase 10 code graph signal authority。

## 交付物

- `../phase9.10-spec.md`
- `../phase9.10-plan.md`
- `../phase9.10-tasks.md`
- `../phase9.10-validation.md`
- Full-chain runtime/read-model/CLI hardening changes, if the implementation gaps in the tasks require code changes.

## 验收标准

- Clean historical full-chain validation can replay `spec close`, `plan close`, `tasks close`, `verifies close`, `do task`, `test close`, `goal-verify close`, `sync-back close`, and `ship close` to `ship_ready`.
- Every historical stage registers at least one validated `StageCollaborationContract` projection.
- Every non-ship historical stage records the expected handoff projection to the next stage; ship records final readiness with no downstream handoff.
- Accepted refs use `specs/<branch>/*.md`, source refs inside task boundary, or `runs/<branch>/<stage>/*.md`; no new happy-path output requires `.sdd/runs/<branch>/evidence/artifacts` or `artifacts/*.md`.
- Re-running close over the same chain changes SQLite as needed but leaves Markdown file set and hashes unchanged.
- A chain summary can be derived from SQLite projections plus refs/hashes and reports stale/missing/rejected stages without reading runtime-authored Markdown.

## 下游引用

- Phase 9.11–9.15 supersede the active topology with an 8-stage chain and truthAlignment/reconciliation gate, using this phase as the historical validation baseline.
- Phase 10 code graph signals may consume final accepted refs/hashes as advisory inputs only after active 8-stage validation passes.

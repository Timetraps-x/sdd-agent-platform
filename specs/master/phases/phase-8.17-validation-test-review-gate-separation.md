# Phase 8.17 Validation / Test / Review Gate Separation

## 1. 定位

Phase 8.17 在 hybrid workflow-gate runtime 成型后，重整 `/sdd:test`、validation waves、goal verify 和 review gates 的职责。目标是让 `/sdd:test` 成为严格的 `verify.md` 消费者、validation wave runner、acceptance evidence mapper 和 workflow-gate caller，而不是 `verify.md` author 或 task runtime ledger writer。

## 2. 依赖

- depends_on: Phase 8.16 Hybrid Workflow Gate Runtime
- blocks: Phase 8.18 Workflow UX Consolidation, Migration, and Phase 10 Readiness
- required_by: Phase 8.18

## 3. 范围

- 将 `sdd test task` 建模为 one-task validation wave wrapper。
- 增加或增强 `sdd test wave`，按 `tasks.md` / `verify.md` 中的 validation wave declarations 批量验证多个 task。
- 引入 `ValidationWavePlan`、`ValidationWaveRun`、`ValidationEnvironmentSession` 和 `AcceptanceEvidenceMap`。
- 支持 validation environment session reuse；第一版可先记录 orchestration/evidence-level session，不强制长期 shell pooling。
- 将 command outputs、artifacts、screenshots/logs 等映射到 task + acceptance refs。
- 将 LLM evidence sufficiency assessment 作为 advisory input，runtime policy 产生最终 `runtime_judgment`。
- Review gates 消费 FanInEvidenceSet、DurableGap、LLM advisor assessments、ValidationWaveRun 和 WorkflowGateEvidencePacket，最终由 WorkflowGateDecision 记录结果。
- Validation PASS 不等于 task completed；task completion/consolidation 由 gate policy 和后续 semantic writeback 决定。

## 4. 非目标

- 不生成或刷新 `verify.md` 作为 full workflow 默认行为。
- 不把 validation wave PASS 写入 `tasks.md`。
- 不恢复普通 `/sdd:syncback` UX。
- 不让 advisor 决定 final PASS。
- 不做 semantic writeback apply 的最终迁移收口。

## 5. 交付物

- `specs/master/phase8.17-spec.md`
- `specs/master/phase8.17-plan.md`
- `specs/master/phase8.17-tasks.md`
- `specs/master/phase8.17-validation.md`
- validation wave runtime
- validation environment session record
- acceptance evidence map
- test/wave CLI integration
- review gate runtime wiring to WorkflowGateDecision

## 6. 验收标准

- `/sdd:test` 缺失或 stale `verify.md` 时 BLOCKED，不静默生成。
- 多 task 可进入同一 validation wave，并复用同一 environment session record。
- validation evidence 能映射回 task + acceptance refs。
- LLM sufficiency 可产生 warning/blocking advisory，但不能单独 PASS。
- failed session reuse 产生 BLOCKED 或 explicit fallback，不制造 fake evidence。
- Review gate 通过 WorkflowGateDecision 输出 final status。

## 7. 可被下游引用的产物

- validation wave runtime contract
- validation environment session contract
- acceptance evidence map contract
- strict `/sdd:test` gate contract
- review gate runtime consumption pattern

# Phase 8.8 Sync-back Capability Gate

## 1. 定位

Phase 8.8 让 sync-back inspect/apply 消费 professional capability readiness 和 evidence boundary。sync-back 仍然是 SDD workflow authority 的写回动作，不能被 capability suggestion 或 external skill output 直接触发。

本阶段目标是让用户在写回任务完成态前看清：哪些专业能力已经满足、哪些只是候选证据、哪些外部来源被隔离、哪些风险仍需审批。

## 2. 依赖

- depends_on: Phase 8.7 Capability Evidence Boundaries and Test Runtime
- blocks: Phase 8.9 Capability Visibility in Status, Doctor and Ship
- required_by: Phase 8.9

## 3. 范围

- `sdd sync-back inspect` 增加 capability readiness：required domains satisfied/missing、evidence accepted/candidate/quarantined、approval requirement、stale capability decision。
- `sdd sync-back apply` 只接受 accepted runtime evidence 和 apply policy。
- capability suggestion 可以进入 proposal explanation，但不能直接修改 tasks status。
- high-risk / review-required 任务继续需要 reviewer checkpoint 或 explicit approval。
- expected policy block 输出结构化 Why/Next，而不是 raw error。

## 4. 非目标

- 不放宽 sync-back apply policy。
- 不让 branch/global ship readiness 替代 task-scoped apply readiness。
- 不让外部 source 或 subagent 拥有写回 authority。
- 不实现 status/doctor/ship 全局可见性；那属于 Phase 8.9。

## 5. 交付物

- `specs/master/phase8.8-spec.md`
- `specs/master/phase8.8-plan.md`
- `specs/master/phase8.8-tasks.md`
- `specs/master/phase8.8-validation.md`
- sync-back capability readiness model
- sync-back inspect/apply tests for accepted/candidate/quarantined evidence

## 6. 验收标准

- missing required capability evidence 会 WARN/BLOCK，取决于 policy。
- quarantined external evidence 不能让 apply ready。
- accepted evidence + policy pass 才能写回 task completion。
- blocked apply 输出 Why/Next。
- sync-back apply 成功后不无条件推荐 ship，而是回到 workflow status 或下一步 intent。

## 7. 可被下游引用的产物

- `specs/master/phases/phase-8.8-sync-back-capability-gate.md`
- `specs/master/phase8.8-spec.md`
- `specs/master/phase8.8-plan.md`
- `specs/master/phase8.8-tasks.md`
- `specs/master/phase8.8-validation.md`
- sync-back capability readiness contract

# Phase 8.16 Hybrid Workflow Gate Runtime

## 1. 定位

Phase 8.16 建立 hybrid workflow-gate runtime：确定性 hard checks 负责机械安全和不可绕过约束，LLM advisor 负责语义评估，runtime policy synthesizer 产生最终 `WorkflowGateDecision`。目标是在不退回 prompt-only workflow 的前提下，让 gate 对 evidence sufficiency、gap severity、semantic writeback 和 recovery target 更聪明。

## 2. 依赖

- depends_on: Phase 8.15 Agent-Team Evidence / Proposal / LLM Advisor Substrate
- blocks: Phase 8.17 Validation / Test / Review Gate Separation
- required_by: Phase 8.17, Phase 8.18

## 3. 范围

- 定义 `WorkflowGateEvidencePacket`，冻结 gate 可消费的 scope、documents、task、runtime、latest eligible、evidence、durable gaps、sync_back_decisions、FanInEvidenceSet、advisor assessments 和 hard check results。
- 实现 deterministic hard checks：schema health、missing/stale docs、contract hash mismatch、blocked/failed/archived run、latest eligible rejection、payload missing/digest drift、required artifact missing、validation failure、dependency blocker、authority violation、sync_back_decisions divergence 等。
- 实现 advisory assessment consumption：semantic evidence sufficiency、scope drift、risk understatement、gap classification、semantic writeback classification、human decision card explanation、recovery target suggestion。
- 实现 runtime policy synthesis，输出 `WorkflowGateDecision`：PASS / WARN / BLOCKED / HUMAN_REQUIRED / ADVISORY_ONLY。
- 保证 synthesis monotonic：hard BLOCKED 不可被 LLM override；human approval 不能由 RoleResult 满足；LLM invalid/low confidence 根据 gate policy 升级为 HUMAN_REQUIRED 或 BLOCKED。
- 将 gate decision 写入 runtime 并接入 task evidence view、status、doctor 和后续 test/sync-back/ship consumers。

## 4. 非目标

- 不做 validation wave runner。
- 不执行 semantic writeback apply。
- 不让 LLM 或 agent-team 成为 final decision owner。
- 不改变 specs 文档内容。
- 不实现 Phase 10 code graph signals。

## 5. 交付物

- `specs/master/phase8.16-spec.md`
- `specs/master/phase8.16-plan.md`
- `specs/master/phase8.16-tasks.md`
- `specs/master/phase8.16-validation.md`
- workflow gate evidence packet contract
- hard check normalizer
- LLM advisor result consumer
- workflow gate policy synthesizer
- `WorkflowGateDecision` runtime record / renderer visibility

## 6. 验收标准

- hard block beats LLM pass-like recommendation。
- blocked run remains rejected despite advisor confidence。
- advisor high concern escalates to HUMAN_REQUIRED or BLOCKED according to policy。
- direct profile can run hard-check-only。
- human-required cannot be satisfied by RoleResult。
- WorkflowGateDecision persists final decision with input hash, hard blocks, advisor summary, allowed/forbidden next actions, and `decided_by=runtime_policy`。

## 7. 可被下游引用的产物

- hybrid workflow-gate contract
- gate evidence packet contract
- deterministic hard-check vocabulary
- LLM advisor synthesis policy
- `WorkflowGateDecision` read model

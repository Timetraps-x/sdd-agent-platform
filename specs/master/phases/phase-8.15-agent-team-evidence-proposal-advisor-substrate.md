# Phase 8.15 Agent-Team Evidence / Proposal / LLM Advisor Substrate

## 1. 定位

Phase 8.15 把 agent-team 从一次性并行咨询模式升级为 runtime 可追踪的 evidence/proposal/advisory substrate，但不授予 lifecycle authority。agent、subagent、team 和 LLM advisor 只能产出 evidence、review、gap、proposal、diagnostic 或 advisory assessment；最终阶段裁决仍由后续 hybrid workflow-gate runtime 产生。

本阶段为 review gate、validation wave、semantic writeback 和 recovery 准备结构化输入。

## 2. 依赖

- depends_on: Phase 8.14 Semantic Hashes and Durable Gap Substrate
- blocks: Phase 8.16 Hybrid Workflow Gate Runtime
- required_by: Phase 8.16, Phase 8.17, Phase 8.18

## 3. 范围

- 定义 `StageTeamSession`、`RoleAssignment`、`RoleResult`、`FanInEvidenceSet` 和 LLM advisor assessment contract。
- 将 RoleResult 限定为 evidence / review / gap / proposal / diagnostic / gate_assessment 等非终局输出。
- 为 RoleResult 添加 authority ceiling，并禁止携带 `stage_passed`、`task_completed`、`sync_back_approved`、`ship_ready`、`final_pass` 等 lifecycle transition 字段。
- 将 `FanInEvidenceSet` 定义为 gate input，而不是 gate decision。
- 增加 LLM advisor 输出形态：evidence sufficiency、gap classification、semantic drift/writeback classification、risk escalation、recovery suggestion。
- 按 lifecycle profile 定义可选 team shape：direct 默认无 team，compact 可选 advisor/full reviewer，full/research/recover 启用更强 evidence roles。
- 接入 status/doctor/task evidence view，展示 active team sessions、role results、advisor findings、open gaps。

## 4. 非目标

- 不做 final gate decision。
- 不执行 validation waves。
- 不 apply sync-back 或 semantic writeback。
- 不实现 autonomous multi-agent write workflow。
- 不允许 agent-team 直接修改 production code 或拥有 stage lifecycle。

## 5. 交付物

- `specs/master/phase8.15-spec.md`
- `specs/master/phase8.15-plan.md`
- `specs/master/phase8.15-tasks.md`
- `specs/master/phase8.15-validation.md`
- stage-agent-team contracts and helpers
- command-team runtime role/advisor profile extensions
- role result authority validation
- fan-in evidence set persistence / visibility
- LLM advisor assessment advisory payload contract

## 6. 验收标准

- RoleResult 中出现 lifecycle transition 字段时校验失败。
- subagent/team 不能成为 stage owner 或 workflow-gate final decider。
- FanInEvidenceSet 能引用 role results、durable gaps、proposal payloads 和 advisor assessments。
- LLM advisor assessment 被记录为 advisory，不可覆盖 hard fail。
- status/doctor 能显示 stage team evidence/gap/proposal/advisor 状态。
- direct profile 不强制启动 team，compact/full/research/recover 具有可解释 team shape。

## 7. 可被下游引用的产物

- stage agent-team evidence substrate contract
- role authority ceiling contract
- fan-in evidence set contract
- LLM advisor advisory assessment contract

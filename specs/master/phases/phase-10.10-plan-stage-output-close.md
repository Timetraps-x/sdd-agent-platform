# Phase 10.10 — Plan-stage Output Close

## 定位

Phase 10.10 沉淀 `/sdd:plan -> plan-manager -> plan.md V2 -> runtime accepted -> tasks` 的最小闭环。它修复 plan-stage 仍被 legacy planner/spec-reviewer/checkpoint 语义牵引的问题。

## 范围

- `/sdd:plan` 通过 projection-backed `PlanStageWorkOrderHandoff` 进入 `plan-manager`。
- `plan-manager` 只消费 runtime accepted spec ref/hash 与必要项目上下文。
- professional plan subagents 只提供 side input，不能写 final `plan.md`。
- `plan-review-agent` 在 final draft 后提供质量信号。
- Runtime close 记录 final plan ref/hash，并产生 `plan -> tasks` accepted handoff。

## 不变量

- accepted spec ref/hash 是 plan-stage 唯一上游 truth。
- `PlanAgentResult` 是 manager 内部消息，不是 runtime primary evidence。
- latest `plan.md` 不是 accepted truth。
- `plan-manager` / `plan-review-agent` 不能声明 runtime accepted。
- tasks 只消费 accepted spec + accepted plan refs/hashes。

## Phase execution docs

- `../phase10.10-plan.md`

## 验收入口

- generated `/sdd:plan` command 与 `sdd instructions plan --json` 明确 manager + review-agent quality signal。
- `sdd plan close --branch <branch> --json` 校验 final `plan.md` ref/hash、section close declaration、review signal 与 runtime truth owner。
- close 后 `plan -> tasks` handoff 不包含 PlanAgentResult、side logs 或 latest-file shortcut。

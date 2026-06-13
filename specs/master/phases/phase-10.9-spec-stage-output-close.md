# Phase 10.9 — Spec-stage Output Close

## 定位

Phase 10.9 沉淀 `/sdd:spec -> spec-manager -> spec.md V2 -> runtime accepted -> plan` 的最小闭环，作为 10.10 plan-stage 与 10.11 tasks-stage output-centered close 的上游前置。

## 范围

- `/sdd:spec` 通过 projection-backed `SpecStageWorkOrderHandoff` 进入 `spec-manager`。
- `spec-manager` 合成 final `specs/<branch>/spec.md` V2。
- `spec-review-agent` 只提供 close 前质量信号，不声明 accepted truth。
- Runtime close 记录 final spec ref/hash，并产生 `spec -> plan` accepted handoff。

## 不变量

- `SpecAgentResult` 是 manager 内部消息，不是 runtime primary evidence。
- latest `spec.md` 不是 accepted truth。
- Runtime Kernel close 后的 accepted spec ref/hash 才是 plan/tasks 上游 truth。
- plan/tasks 不消费 subagent payload、warnings 或 stage 内部 trace。

## Phase execution docs

- `../phase10.9-plan.md`

## 验收入口

- generated `/sdd:spec` command、`sdd instructions spec --json`、`sdd spec close --branch <branch> --json` 使用同一 runtime projection。
- close 后 `spec -> plan` handoff 只暴露 accepted spec ref/hash。

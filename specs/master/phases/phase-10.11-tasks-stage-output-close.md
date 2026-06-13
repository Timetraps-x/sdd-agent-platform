# Phase 10.11 — Tasks-stage Output Close

## 定位

Phase 10.11 沉淀 `/sdd:tasks -> tasks-manager -> tasks.md V2 -> runtime accepted -> execute` 的最小闭环。它修复 tasks-stage 仍被 legacy planner/spec-reviewer、task block/checkpoint 或 `tasks -> verifies -> do` 语义牵引的问题。

## 范围

- `/sdd:tasks` 通过 projection-backed `TasksStageWorkOrderHandoff` 进入 `tasks-manager`。
- `tasks-manager` 只消费 runtime accepted spec + plan refs/hashes。
- tasks-stage subagents 只提供拆分、排序、验证规划等 side input。
- `task-review-agent` 在 final draft 后提供质量信号。
- Runtime close 记录 final tasks ref/hash，并产生 `tasks -> execute` accepted handoff 与最小 task routing/read model。

## 不变量

- accepted spec + accepted plan refs/hashes 是 tasks-stage 唯一上游 truth。
- `TasksAgentResult` 是 manager 内部消息，不是 runtime primary evidence。
- latest `tasks.md` 不是 accepted truth。
- `tasks-manager` / `task-review-agent` 不能声明 runtime accepted。
- execute 只消费 accepted tasks ref/hash + minimal routing/read model。

## Phase execution docs

- `../phase10.11-plan.md`

## 验收入口

- generated `/sdd:tasks` command 与 `sdd instructions tasks --json` 明确 manager + review-agent quality signal。
- `sdd tasks close --branch <branch> --json` 校验 final `tasks.md` ref/hash、implementation/validation 分离、dependency/handoff、review signal 与 runtime truth owner。
- close 后公开路线是 `tasks -> execute`，不恢复 legacy `tasks -> verifies -> do`。

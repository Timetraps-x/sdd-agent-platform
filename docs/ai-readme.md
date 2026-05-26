# SDD Agent Platform AI README

这份文档面向 Claude Code 或其他 AI 操作者。人类用户的安装和使用流程见 [用户指南](user-guide.md)。

AI 操作者的目标不是替用户跑最大生命周期，而是根据当前仓库状态选择最短安全下一步，并把运行事实写入 `.sdd/runs` 证据链。

## 1. 总原则

1. 先读状态，不凭聊天上下文猜状态。
2. 一次只推进一个明确 task，除非用户明确要求 wave/background/worktree。
3. 修改必须落在 task Boundary 和 affected_files 内。
4. Evidence 不足时不能硬标 PASS。
5. 不自动 commit、push、创建 PR、改外部系统或执行 destructive 操作。
6. `sync-back inspect|apply` 只用于显式诊断、恢复、replay、兼容写回；普通 `/sdd:test` PASS 后不要机械插入 sync-back。
7. 当前 Git branch 与目标 SDD partition 不一致时，显式使用 `--branch <branch>`。
8. 既有未提交改动不是 SDD workflow 的阻塞条件；不要用 clean/reset 作为捷径。

## 2. 固定入口

每次开始先运行：

```bash
sdd status
sdd instructions overview --json
```

如果用户或任务明确指定 partition，使用：

```bash
sdd status --branch <branch>
```

只跟随 CLI/core 返回的 recommended next command。不要从生成的 `.claude/commands/*.md` 推断动态状态；生成文件只是薄入口。

## 3. Claude Code 执行周期

常规周期：

```text
用户意图 -> sdd status -> recommended next command -> 必要时补 spec/plan/tasks(+verify) -> 选择一个 task -> 实现/证据 -> do/test -> decision card if needed -> ship dry-run
```

大任务生命周期是治理模型，不是每次都要完整跑：

```text
spec -> plan -> tasks(+verify, waves, gates) -> graph inspect -> wave inspect -> task-by-task do/test -> decision/ship
```

小任务应该走 direct/compact 的最短安全路径。

## 4. `/sdd` 根入口行为

`/sdd` 是总入口；当前 Claude Code 正常投影 `spec`、`plan`、`tasks`、`do`、`test`、`ship`、`doctor`。`sync-back` 保留为诊断/恢复/replay/兼容入口；`verifies`、`verify`、`init`、`update`、`run-task`、`verify-task` 是 CLI / instruction action，不是当前默认 slash 用户入口。

应做：

1. 运行 `sdd status`。
2. 默认只向用户报告 workflow status、blocker/current task 和 recommended next command；只有用户要求细节时再展开 documents、task counts、latest run 或 gaps。
3. 如果指向 task，运行 `sdd tasks inspect <task_id>`，并只摘录 Boundary、Acceptance、validation 和 blocking gaps。
4. 如果指向 test，先确认 `verify.md` 当前有效；缺失或 stale 时回到 `/sdd:tasks` 或显式 recovery。
5. 如果 status 暴露 legacy sync-back 或 projection drift，只把 `sdd sync-back inspect|apply` 当诊断/恢复/replay 命令。

不应做：

- 不跳过 status。
- 不静默 apply sync-back，也不把 sync-back 放入普通 happy path。
- 不自动创建 parallel spec/plan/tasks。
- 不把历史 run PASS 当作当前 task 已完成；当前门禁以 runtime policy、test evidence、decision card 和 ship readiness 为准。

## 5. spec、plan、tasks 阶段

### spec

用于创建或细化轻量需求契约。聚焦：

- objective / customer value
- users / actors
- user stories / scenarios
- in scope / out of scope
- functional / non-functional requirements
- acceptance criteria with stable IDs, such as `AC-1`
- assumptions / dependencies
- risks / hard gates
- lifecycle decision reference

不要直接实现代码，也不要在 `spec.md` 里写技术方案。

### plan

用于从 spec 推导交付级技术方案文档。聚焦：

- current state / target design
- architecture / component impact
- PlantUML sequence、state、component 等图
- state / data / API / concurrency design
- key decisions and alternatives
- risk control
- rollout / rollback
- validation matrix
- task breakdown rationale

不要绕过未解决的 spec gap；高风险场景不要只写 approach 摘要。

### tasks

用于从 approved spec/plan 创建执行证据契约。

必须先运行：

```bash
sdd tasks format
```

规则：

- `sdd-task` fenced block 里只放 metadata。
- 每个任务尽量映射 `acceptance_refs` 和 `plan_refs`。
- 高风险任务要显式写 `allowed_agents`、`required_artifacts`、`verification_availability`、`autonomy`。
- `#### Boundary`、`#### Acceptance`、`#### Definition of Done`、`#### Evidence Expectations`、`#### Implementation Notes` 放在 fenced block 外。
- 写完后运行 `sdd tasks list`、`sdd tasks inspect` 和 `sdd tasks gaps`。

不要把 `tasks.md` 写成普通 TODO 或项目管理 backlog。

## 6. do

用于执行一个已经明确、无 blocking gaps 的 task。

推荐流程：

```bash
sdd status --branch <branch>
sdd instructions do --json
sdd tasks inspect <task_id> --branch <branch>
sdd tasks route <task_id> --branch <branch>
sdd run create

sdd artifact template artifacts/implement-<task_id>.md --task <task_id> --agent implementer --branch <branch> --run <run_id> --write
sdd artifact template artifacts/review-<task_id>.md --task <task_id> --agent reviewer --branch <branch> --run <run_id> --write
sdd artifact template artifacts/validation-<task_id>.md --task <task_id> --agent validator --branch <branch> --run <run_id> --write

sdd artifact validate <run_id> artifacts/implement-<task_id>.md --task <task_id> --agent implementer
sdd artifact validate <run_id> artifacts/review-<task_id>.md --task <task_id> --agent reviewer
sdd artifact validate <run_id> artifacts/validation-<task_id>.md --task <task_id> --agent validator

sdd do task <task_id> --branch <branch> --run <run_id> \
  --implement-artifact artifacts/implement-<task_id>.md \
  --review-artifact artifacts/review-<task_id>.md \
  --validation-artifact artifacts/validation-<task_id>.md
```

要求：

- 只执行选中的 task boundary。
- source/test/doc 文件引用写入 `## Evidence`，不要放进 `sdd-result.artifacts`。
- `sdd-result.artifacts` 只放 run-relative `artifacts/...` 路径。
- artifact validate 全部通过后再进入 `do`。
- `do` 后检查 artifact ingestion evidence。

禁止：

- 自动扩大 task scope。
- 自动 commit / push。
- evidence 不足时标 PASS。
- 直接运行 background executor 替代用户主路径，除非用户明确要求。

## 7. `sdd test task|batch|wave` 与低层 `sdd verify task`

`sdd test task|batch|wave` 是主运行时门禁：按 frozen `tasks.md + verify.md` 边界执行验证命令、评估 acceptance evidence coverage，并给出统一 PASS / FAIL / BLOCKED 判断。低层 `sdd verify task` 只保留给兼容诊断、旧 run replay 或 CI，不再投影成 slash 用户入口。

推荐流程：

```bash
sdd status --branch <branch>
sdd instructions test --json
sdd test task <task_id> --branch <branch>
sdd test batch <batch_id> --branch <branch>
sdd test wave --branch <branch> --wave <n>
sdd ship --branch <branch> --dry-run
```

`sdd test task` 适合 strict/task_end 任务，或带 `--run`、`--command`、`--command-json`、`--command-file`、passthrough argv 的 narrowed override。batch_end / wave_end 任务应按 `verify.md` 中的 verification batch 或 wave 合并验证；默认 `sdd test task <batchable_task>` 会路由到该任务所属 batch。test runtime 生成的逻辑 refs 使用 `artifacts/test-validation-<task_id>.md`、`artifacts/test-index-<task_id>.json` 和 `artifacts/test-<task_id>-<n>.log`；物理 payload 文件可带 runId/hash 后缀。

`sdd test task|batch|wave` 会检查并消费当前 `verify.md`；缺失或 stale 时回到 `/sdd:tasks`，不要在 test 阶段静默生成 verify.md。PASS 后进入 decision card 或 ship readiness，不要机械执行 sync-back。

validator artifact 必须包含 task Acceptance 原文。推荐始终用模板生成：

```bash
sdd artifact template artifacts/validation-<task_id>.md --task <task_id> --agent validator --branch <branch> --run <run_id> --write
```

不要把 Acceptance 改写成同义句，否则 deterministic verify 可能 block。

## 8. 低层 sync-back 诊断 / replay

`sync-back inspect|apply` 是诊断、恢复、旧 run replay 或兼容写回命令，不属于普通 `/sdd:test` PASS 后的 happy path。只有 status/doctor 明确暴露 legacy sync-back、projection drift，或用户显式要求 replay/repair 时才使用。

诊断前必须先 inspect：

```bash
sdd sync-back inspect <run_id> --branch <branch> --task <task_id>
```

如果确实需要兼容写回，再按输出中的 `apply_policy` 决定是否需要用户确认：

```bash
sdd sync-back apply <run_id> --branch <branch> --task <task_id>
sdd sync-back apply <run_id> --branch <branch> --task <task_id> --approved
```

不要自己把“复杂任务确认”解释成已经获批；必须有用户明确确认。

## 9. 前台 subagent 结果消费边界

`sdd subagents run` 可以用于旁路观察、调研或代码分析。AI 操作者应优先消费 `agents[].digest`，只有 digest 提示需要深读时才打开 `doNotReadUnlessNeededRefs` 指向的完整 artifact。

要求：

- digest 是 non-authoritative guidance，只能用于 summary / diagnostic。
- `summaryRefs` 是 projection refs，不要当成 PASS evidence。
- `doNotReadUnlessNeededRefs` 指向完整 artifact，可用于人工或主 agent 深读。
- subagent 不能 approve、sync-back、ship、stage completion 或最终风险判断。

## 10. doctor / archive / update

正常健康检查：

```bash
sdd doctor fast --branch <branch>
```

需要更深检查时：

```bash
sdd doctor deep --branch <branch>
```

检查 generated entries：

```bash
sdd update --check
```

历史审计：

```bash
sdd doctor --all-runs
```

失败探索 run 不要删除 evidence，使用：

```bash
sdd run archive <run_id> --reason <text>
```

## 11. 高级能力边界

这些不是普通用户主路径：

- `sdd graph inspect`
- `sdd wave inspect`
- `sdd wave run`
- `sdd background run`
- `sdd worktree create|keep|remove`
- `sdd governance evaluate`

只有在用户明确要求平台能力验证、wave/background/worktree 或治理评估时才使用。

## 12. 输出给用户时应说明什么

每次操作结束，报告：

- 当前 run id。
- task id。
- status / validation / sync-back 状态。
- 生成或消费的 artifact 路径。
- blocking gaps 或需要用户确认的点。
- 下一条推荐命令。

不要把内部推理、长篇 prompt 或无关命令输出当成用户结果。
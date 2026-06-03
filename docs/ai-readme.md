# SDD Agent Platform AI README

这份文档面向 Claude Code 或其他 AI 操作者。人类用户的安装和使用流程见 [用户指南](user-guide.md)。

AI 操作者的目标不是替用户跑最大生命周期，而是根据当前仓库状态选择最短安全下一步，让 agent/stage-manager 写 `.sdd/runs/<branch>/<stage>/*.md` 阶段证据，并让 runtime 只写 `.sdd/runtime.sqlite` projections。

## 1. 总原则

1. 先读状态，不凭聊天上下文猜状态。
2. 一次只推进一个明确 task，除非用户明确要求 wave/background/worktree。
3. 修改必须落在 task Boundary 和 affected_files 内。
4. Evidence 不足时不能硬标 PASS。
5. 不自动 commit、push、创建 PR、改外部系统或执行 destructive 操作。
6. stage 间跳转必须跟随 Orchestrator + runtime 路由；stage 内可自动自修但不能无限循环。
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
用户意图 -> sdd status -> recommended next command -> 必要时补 spec/plan/tasks/verifies -> 选择一个 task -> do/test -> goal-verify/truthAlignment -> ship dry-run
```

大任务生命周期是治理模型，不是每次都要完整跑：

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
```

小任务应该走 direct/compact 的最短安全路径。

## 4. `/sdd` 根入口行为

`/sdd` 是总入口；当前 Claude Code 正常投影 `spec`、`plan`、`tasks`、`do`、`test`、`ship`、`doctor`。`verifies`、`verify`、`init`、`update`、`run-task`、`verify-task` 是 CLI / instruction action，不是当前默认 slash 用户入口。

应做：

1. 运行 `sdd status`。
2. 默认只向用户报告 workflow status、blocker/current task 和 recommended next command；只有用户要求细节时再展开 documents、task counts、latest run 或 gaps。
3. 如果指向 task，运行 `sdd tasks inspect <task_id>`，并只摘录 Boundary、Acceptance、validation 和 blocking gaps。
4. 如果指向 test，先确认 `verify.md` 当前有效；缺失或 stale 时回到 `/sdd:tasks` 或显式 verifies reconciliation。
5. 如果 status 暴露 truthAlignment drift 或 projection drift，按 owner stage 路由回最小受影响阶段，不要跳过当前 gate。

不应做：

- 不跳过 status。
- 不把旧 stage 或兼容写回放入普通 happy path。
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
- 高风险任务要显式写 `allowed_agents`、`evidence_expectations`、`verification_availability`、`autonomy`；不要写固定 `required_artifacts` 清单。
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
sdd do task <task_id> --branch <branch>
```

do-stage evidence 由 implementer / reviewer / do-manager 写入，例如：

```text
.sdd/runs/<branch>/do/implementation-v1.md
.sdd/runs/<branch>/do/code-review-v1.md
.sdd/runs/<branch>/do/do-manager-v1.md
```

要求：

- 只执行选中的 task boundary。
- do-stage evidence 由 `do-manager + LLM` 根据 runtime work order 选择；不要把示例文件名理解成固定 required artifact 清单。
- implementer/reviewer/do-manager 写 `.sdd/runs/<branch>/do/*.md`，并在 frontmatter 中声明 contract、target/review refs、verdict/recommendation 等可校验字段；runtime 计算并投影 hashes，不要求 LLM 手写维护 hash truth。
- source/test/doc 文件引用写入 do-stage evidence 正文或 frontmatter refs；不要再生成默认 PASS logs、standalone test-index 或 derived summaries，也不要用 `sdd-result.artifacts` 作为 Phase 9 gate truth。
- runtime 只读取 refs/frontmatter，计算 hashes，并写 `.sdd/runtime.sqlite` projection；不生成、不修改 Markdown evidence。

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

`sdd test task` 适合 strict/task_end 任务，或带 `--command`、`--command-json`、`--command-file`、passthrough argv 的 narrowed override。batch_end / wave_end 任务应按 `verify.md` 中的 verification batch 或 wave 合并验证；默认 `sdd test task <batchable_task>` 会路由到该任务所属 batch。Phase 9 test-stage evidence 由 `test-manager + LLM` 根据 runtime work order 选择，常见形态是 agent/stage-manager 写 `.sdd/runs/<branch>/test/test-execution-vN.md`、`.sdd/runs/<branch>/test/validation-vN.md`、`.sdd/runs/<branch>/test/test-manager-vN.md`。runtime 将 test_runs/test_steps、acceptance maps 和 gate decision 写入 `.sdd/runtime.sqlite`；PASS command output 默认不生成 log artifact，只有当前消费者需要时才保留最小 digest/read model，FAIL/BLOCKED/TIMEOUT 才保留完整诊断 payload。

`sdd test task|batch|wave` 会检查并消费当前 `verify.md`；缺失或 stale 时回到 `/sdd:tasks` 或 verifies reconciliation，不要在 test 阶段静默生成 verify.md。PASS 后进入 goal-verify；truthAlignment aligned 后才进入 ship readiness。

validation evidence 应保留 task Acceptance 原文或稳定 refs；不要把 Acceptance 改写成同义句，否则 deterministic verify 可能 block。

## 8. truthAlignment / reconciliation

goal-verify 后 runtime 汇总 accepted reality 与 declared SDD truth 的一致性。aligned 时继续 ship；drift/update_required 时由 Orchestrator 按 owner stage 路由回 `spec`、`plan`、`tasks` 或 `verifies` 做最小范围 reconciliation。

不要创建或执行 removed stage，也不要把文档 catch-up 当成 runtime 直接写 Markdown；agent/stage-manager 负责 Markdown evidence，runtime 只登记 refs/hash/projection。

不要自己把“复杂任务确认”解释成已经获批；必须有用户明确确认。

## 9. 前台 subagent 结果消费边界

`sdd subagents run` 可以用于旁路观察、调研或代码分析。AI 操作者应优先消费 `agents[].digest`，只有 digest 提示需要深读时才打开 `doNotReadUnlessNeededRefs` 指向的完整 artifact。

要求：

- digest 是 non-authoritative guidance，只能用于 summary / diagnostic。
- `summaryRefs` 是 projection refs，不要当成 PASS evidence。
- `doNotReadUnlessNeededRefs` 指向完整 artifact，可用于人工或主 agent 深读。
- subagent 不能 approve、ship、stage completion 或最终风险判断。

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
- status / validation / truthAlignment 状态。
- 生成或消费的 artifact 路径。
- blocking gaps 或需要用户确认的点。
- 下一条推荐命令。

不要把内部推理、长篇 prompt 或无关命令输出当成用户结果。
# Runs / runtime.sqlite Workflow Memory 方案

## 1. 结论

`runs` 要解决的不是“把一次工作流的所有中间产物铺到文件系统”，而是 SDD 工作流的 **workflow memory** 问题：运行可恢复、过程可审计、证据可追溯、sync-back 可判定、历史可检索、上下文可压缩。

最终边界：

```text
runtime.sqlite = structured authoritative workflow memory
branch evidence files = immutable/verifiable payload memory
context/memory = curated project/user semantic memory
projections/indexes/cache = rebuildable retrieval memory
```

P0 的实施重点是修正 runs 混乱和 runtime 边界，不做完整 memory 平台化。

## 2. 当前要解决的问题

当前 `.sdd/runs` 混乱来自几类边界未收敛：

1. **结构化事实和 payload 混存**：agent execution、team session、worker runtime 这类可结构化事实仍可能以 per-run JSON sidecar 形式存在。
2. **artifact 固定名覆盖**：branch evidence 下如果继续使用 `validation-T1.md` 这类固定名，多轮返工仍会互相覆盖。
3. **latest eligible run 未算法化**：不同命令可能各自理解“latest”，导致 status、verify、sync-back 结果不一致。
4. **namespace 混用**：`branch`、`partition`、`branchSlug`、`spec namespace` 没有严格区分，容易把路径投影当逻辑身份。
5. **sync-back proposal 身份不清**：proposal markdown、run state、artifact metadata、apply decision 如果没有主从关系，会在 SQLite 内部制造多套真相。
6. **P0/P1 混杂**：当前 bugfix 目标和未来 promoted memory/vector/retention 能力应分层推进。

## 3. Memory 分层模型

| Memory 类型 | SDD 含义 | 权威存放 | 是否可参与 gate | 说明 |
|---|---|---|---|---|
| Working memory | 当前命令、当前 task、当前 run、当前阶段 | 进程内 + `runtime.sqlite.runs` 必要字段 | 部分 | 只保存恢复运行所需的最小状态 |
| Episodic / audit memory | run 中发生了什么、谁做了什么、结果如何 | `runtime.sqlite` | 是 | 运行事实、事件、agent/tool 活动、policy 决策 |
| Artifact / blob memory | evidence payload，如 markdown/log/screenshot/API response | `.sdd/runs/<branchSlug>/evidence/**` + SQLite metadata | payload 经 accepted 后可作为证据 | 文件是内容载体，SQLite 记录身份、hash、状态 |
| Semantic / project memory | 稳定项目知识、用户偏好、验证习惯 | P0：`context/memory/**` | 否，除非被当前验证重新确认 | 只做上下文辅助，不替代当前 workflow truth |
| Retrieval / projection memory | FTS、vector、run-index、context package、evidence summary | projection/cache/index，可重建 | 否 | 只用于查找和展示，不作为真相 |

### 3.1 Semantic memory 的 P0 权威规则

P0 不引入 `promoted_facts` 作为新的长期 memory 权威源。

- `context/memory/**` 仍是项目/用户语义记忆的唯一人类可维护权威入口。
- `runtime.sqlite` 在 P0 只承载 workflow memory，不承载长期 project memory truth。
- 未来如果引入 `promoted_facts`，必须单独设计“SQLite canonical + file export projection”或“file canonical + SQLite index”二选一，不能双写双真相。

## 4. 命名空间权威规则

必须区分逻辑身份和路径投影。

| 名称 | 含义 | 是否逻辑权威 | 用途 |
|---|---|---|---|
| `partition` / `spec namespace` | SDD workflow 文档与任务的逻辑命名空间 | 是 | 查询 tasks/verify、latest eligible run、sync-back scope |
| `rawBranch` / `gitBranch` | Git 当前或绑定分支事实 | 是，但不是唯一 workflow identity | 记录运行上下文、风险判断、doctor 提示 |
| `branchSlug` | path-safe 文件路径投影 | 否 | 生成 `.sdd/runs/<branchSlug>/...` 物理路径 |
| `specDir` | workflow docs 物理目录 | 否 | 文档读写位置 |
| `currentGitBranch` | 当前工作树 Git 分支 | 否，运行时事实 | status/doctor 展示和 mismatch 检测 |

P0 规则：

1. workflow 查询的主键使用 `projectRoot + partition + taskId`。
2. `branchSlug` 只用于文件路径，不参与 logical equality。
3. `rawBranch/currentGitBranch` 可作为上下文和安全检查输入，但不能替代 `partition`。
4. 禁止从 `.sdd/runs/<branchSlug>` 目录名反推当前有效 workflow state。

## 5. P0 runtime.sqlite 目标职责

`runtime.sqlite` 是 P0 的结构化权威层。P0 必须覆盖或收敛以下对象：

```text
runtime.sqlite
├─ runs                         # run identity/status/scope/doc hashes/current task
├─ attempts                     # retry/attempt lineage
├─ events                       # append-only runtime event ledger
├─ activities                   # tool/agent invocation ledger
├─ agent_executions             # replaces per-run agent-executions JSON sidecars
├─ team_sessions                # replaces per-run team-sessions JSON sidecars
├─ worker_runtimes              # replaces per-run worker-runtimes JSON sidecars
├─ artifacts                    # logical artifact metadata: path/kind/task/agent/hash/status
├─ evidence_attachments         # physical payload refs: file path/hash/bytes/mime/kind
├─ artifact_ingestions          # accepted/rejected/quarantined ingestion records
├─ evidence_claims              # acceptance/evidence claims linked to task/AC/ref
├─ policy_decisions             # gate/apply/evidence policy outcomes
├─ test_runs                    # test/API/browser validation records
├─ test_steps                   # per-step validation details
├─ sync_back_decisions          # canonical proposal/apply metadata and digest authority
└─ projections                  # rebuildable read models, not truth
```

P0 不要求实现：

- `promoted_facts`；
- vector index；
- graph index；
- access log；
- retention scoring；
- full memory promotion pipeline。

这些属于 P1+。

### 5.1 SQLite 中必须结构化的事实

- run scope：`projectRoot`、`partition`、`rawBranch`、`taskId`、document hashes；
- lifecycle decision：direct/spec/plan/task/do/test/sync-back/ship 路径；
- agent execution：profile、category、host、capabilities、artifacts、result status；
- team session：chief/member、mode、waves、messages、artifacts、status；
- worker runtime：worker id、lease、task、status、heartbeat；
- artifact metadata：logical path、physical ref、hash、producer、task、agent、role；
- evidence claim：acceptance ref、source artifact、claim status；
- policy decision：policy id、input hash、decision、reason、blocking status；
- sync-back decision：source run/task、proposal path/digest、apply policy、apply result；
- projection freshness：producer version、input hash、stale reason。

### 5.2 SQLite 不应存的内容

- 大段 raw stdout/stderr；
- 图片、截图、PDF、trace 文件；
- 完整 markdown artifact 正文；
- 外部网页全文；
- 大型 browser snapshot；
- 可由权威表重建的缓存文件正文。

这些应作为 evidence payload 存文件，SQLite 只保存 metadata、hash 和引用。

## 6. 文件系统目标职责

文件系统只保存 payload，不承载结构化运行对象树。

目标形态：

```text
.sdd/
├─ runtime.sqlite
├─ run-index.json                         # 可重建本地索引，非权威
├─ cache/                                 # 可重建缓存，非权威
└─ runs/
   └─ <branchSlug>/
      └─ evidence/
         ├─ artifacts/
         │  ├─ implement-T1-<runId>-<digest>.md
         │  ├─ review-T1-<runId>-<digest>.md
         │  ├─ validation-T1-<runId>-<digest>.md
         │  └─ sync-back-proposal-T1-<runId>-<digest>.md
         ├─ attachments/
         │  ├─ command-output-<runId>-<digest>.log
         │  ├─ browser-snapshot-<runId>-<digest>.json
         │  ├─ screenshot-<runId>-<digest>.png
         │  └─ api-response-<runId>-<digest>.json
         └─ reports/
            └─ optional-human-readable-report-<runId>-<digest>.md
```

### 6.1 Artifact 唯一命名规则

所有 evidence payload 必须唯一命名，不能用 task 固定名覆盖历史。

这里必须区分两层身份：

- **logical artifact ref**：任务/verify contract 中稳定声明的角色型引用；
- **physical payload path**：某次 run 真实写出的唯一文件。

稳定 logical ref 示例：

```text
artifacts/implement-T1.md
artifacts/review-T1.md
artifacts/validation-T1.md
artifacts/sync-back-proposal-T1.md
```

唯一 physical payload 示例：

```text
artifacts/implement-T1-20260521-001-a1b2c3.md
artifacts/review-T1-20260521-001-d4e5f6.md
artifacts/validation-T1-20260521-002-9f8e7d.md
artifacts/sync-back-proposal-T1-20260521-002-ab12cd.md
```

SQLite 负责维护 logical ref 到 payload 的映射：

```text
partition + taskId + logicalArtifactRef + artifactRole
  -> attachment payload(s)
  -> sourceRunId + digest + sequence + status
```

同一 `runId + taskId + artifactRole` 可以存在多个 payload。SQLite 必须用 `sequence/createdAt/supersedes/status` 标记它们，默认只能有一个 `active accepted` payload，其余必须是 `candidate`、`rejected` 或 `superseded`。

用户界面可以展示为 `T1 validation accepted`，tasks/verify 仍可使用稳定 logical ref，但底层 payload 不能固定名覆盖。

### 6.2 文件系统中应该保留的 payload

- implement/review/validation Markdown；
- sync-back proposal Markdown；
- command output log；
- browser snapshot；
- screenshot；
- API response；
- SQL evidence；
- external research excerpt；
- human-readable validation report。

### 6.3 文件系统中不应新增的结构化目录

以下不应作为新目标形态继续写入：

```text
.sdd/runs/<runId>/agent-executions/*.json
.sdd/runs/<runId>/team-sessions/*.json
.sdd/runs/<runId>/worker-runtimes/*.json
.sdd/runs/<runId>/projections/*
.sdd/runs/<runId>/artifacts/*
.sdd/runs/<runId>/state.json
.sdd/runs/<runId>/events.jsonl
.sdd/runs/<runId>/invocations.jsonl
```

兼容读取可以保留为 legacy import，但新写入路径必须 SQLite-first。

## 7. Artifact 引用规则

### 7.1 逻辑引用

所有 `sdd-result.artifacts`、task evidence refs、sync-back refs 内部优先使用稳定 logical artifact ref：

```text
artifacts/validation-T1.md
artifacts/review-T1.md
artifacts/sync-back-proposal-T1.md
```

### 7.2 物理 payload 路径

物理 payload 由 SQLite metadata 解析到 branch evidence root 下的唯一文件：

```text
.sdd/runs/<branchSlug>/evidence/artifacts/validation-T1-20260521-002-9f8e7d.md
```

命令输出可以同时显示 logical ref 和 resolved payload：

```text
logical=artifacts/validation-T1.md payload=artifacts/validation-T1-20260521-002-9f8e7d.md
```

### 7.3 禁止行为

- 不在 `sdd-result.artifacts` 中写物理路径；
- 不把 `.sdd/runs/<runId>/artifacts/*` 当当前 truth；
- 不让 legacy artifact fallback 使旧文件通过当前验证；
- 不让用户或 agent 根据目录名猜当前有效 run；
- 不用 `validation-T1.md` 这类固定名覆盖历史 payload。

## 8. Latest eligible run 算法

`latest eligible run` 是 P0 的核心 read model，不是简单按时间取最新。

### 8.1 输入

```text
projectRoot
partition
rawBranch?              # 上下文校验，不作为唯一 namespace
specDir?                # 文档位置
currentTask/taskId
current document hashes # tasks_hash, verify_hash, optionally spec/plan hash
explicitRunId?          # replay/inspect 时绕过 latest 解析
```

### 8.2 默认筛选条件

候选 run 必须满足：

1. `run.projectRoot` 匹配当前项目；
2. `run.partition` 匹配当前 workflow namespace；
3. `run.taskId/currentTask` 匹配目标 task；
4. `run.documentSnapshot.tasksHash` 与当前 tasks hash 的兼容级别可判定；
5. `run.documentSnapshot.verifyHash` 与当前 verify hash 的兼容级别可判定；
6. `run.status` 不为 `archived`；
7. run 未被明确 superseded；
8. run 的 required artifact metadata 可解析到 digest-matched payload；
9. run 的 evidence claims 与当前 verify/task acceptance refs 兼容；
10. run 没有 unresolved blocking policy decision。

文档 hash 兼容级别：

| 级别 | 条件 | 处理 |
|---|---|---|
| `strict_stale` | 当前 task 的 required artifacts、acceptance refs、dependency、scope 或 verify expectation 发生变化 | 默认排除，必须重跑或显式 replay |
| `soft_stale` | 只影响其他 task，或是当前 task 无关的说明性变更 | 可展示为 candidate/review required，不作为自动 apply 依据 |
| `compatible` | 当前 task slice 与 evidence contract 未变化 | 可继续参与 latest eligible 解析 |

P0 可以先用全文件 hash 做保守判定，但 read model 和输出必须预留 `strict_stale/soft_stale/compatible` 分类，避免后续把无关文档变更一律判成硬失效。

### 8.3 状态分层

候选 run 按结果分为：

| 分类 | 条件 | 用途 |
|---|---|---|
| `eligible_completed` | completed + required accepted evidence complete + policy pass | 可作为 task evidence view 的首选 |
| `eligible_ready` | validation pass / sync-back ready，但尚未 apply | status/sync-back inspect 可提示下一步 |
| `blocked_current` | 文档 hash 当前，但存在 dependency/gate/evidence gap | 展示 blocker，不作为 completed |
| `failed_current` | 文档 hash 当前，但执行失败 | 展示失败诊断 |
| `stale` | 文档 hash 不匹配、proposal digest drift、payload missing | 不作为默认 latest eligible |
| `archived` | archived | 默认排除，显式 `--run` 可回放 |

### 8.4 排序规则

在同一分类内排序：

1. `event sequence` 或 runtime event time；
2. `updatedAt`；
3. `createdAt`；
4. `runId` 仅作最后稳定 tie-breaker，不作为业务时间真相。

### 8.5 显式 replay

如果用户传入 `--run`：

- 可以 inspect archived/stale run；
- 必须显示 replay/stale 标记；
- 不得把 replay run 自动当作当前 task latest eligible；
- sync-back apply 仍需重新校验当前 document snapshot、proposal digest 与 apply policy。

## 9. Sync-back 目标形态

Sync-back 拆成两个层次：

1. **Proposal payload**：人类可读 Markdown 文件；
2. **Decision metadata**：SQLite 中的权威状态。

### 9.1 `sync_back_decisions` 的权威身份

P0 定义：`sync_back_decisions` 是 canonical table。

- `runs.state_json.syncBack` 降级为摘要/兼容字段，不作为唯一 apply truth。
- proposal markdown 是 payload，不是状态真相。
- `events` 是审计流，不是当前 apply state 的唯一查询入口。
- `artifacts/evidence_attachments` 保存 proposal payload metadata。
- `sync_back_decisions` 保存 proposal/apply 的当前权威状态和 lineage。

目标对象：

```text
sync_back_decisions
├─ id
├─ project_root
├─ partition
├─ raw_branch
├─ task_id
├─ source_run_id
├─ source_tasks_hash
├─ source_verify_hash
├─ source_verify_status
├─ proposal_logical_path
├─ proposal_physical_path
├─ proposal_digest
├─ apply_policy
├─ requires_approval
├─ status                 # proposed / ready / applied / blocked / stale / superseded
├─ applied_at
├─ applied_by
├─ supersedes_decision_id
└─ reasons_json
```

### 9.2 Proposal 文件命名

Proposal payload 必须唯一命名：

```text
artifacts/sync-back-proposal-<taskId>-<runId>-<shortDigest>.md
```

稳定 logical ref 仍可用于 task/verify contract：

```text
artifacts/sync-back-proposal-T1.md
```

SQLite 负责把 logical ref 解析到当前 canonical decision 的唯一 payload。

### 9.3 判定入口

`sync-back inspect/apply` 应：

1. 读取 SQLite 中的 `sync_back_decisions`；
2. 校验 proposal file digest；
3. 校验 source run/task/document snapshot；
4. 校验 accepted evidence；
5. 校验 apply policy；
6. 校验是否 superseded/stale；
7. 再决定 ready/applied/blocked/stale。

### 9.4 Divergence / reconciliation 规则

当 `sync_back_decisions`、`runs.state_json.syncBack`、proposal payload、events 之间不一致时：

1. `sync_back_decisions` 是唯一当前状态源；
2. `runs.state_json.syncBack` 只作为兼容镜像，可由 repair/rebuild 延迟修复；
3. proposal payload digest mismatch 时，canonical decision 必须转为或展示为 `stale`；
4. events 只提供审计历史，不回写当前状态；
5. `sync-back inspect` 必须显示 canonical state 和 divergence warning；
6. `sync-back apply` 遇到 digest drift、payload missing、state divergence 时默认阻断；
7. `doctor` 应报告 `sync_back_state_divergence`，并提示 rebuild/repair 或 rerun。

## 10. UX 目标效果

用户不应该手动翻 `.sdd/runs`。默认 UX 应是 task-centric。

### 10.1 `sdd status`

目标输出重点：

```text
SDD status for feat_customer_index_20260520

decision
- workflow_status=active
- namespace partition=feat_customer_index_20260520 raw_branch=feat_customer_index_20260520
- next=sync-back inspect T2
- current_task=T2

task_evidence
- T1 completed latest_eligible_run=20260521-001 evidence=3/3 sync_back=applied
- T2 ready latest_eligible_run=20260521-004 evidence=3/3 sync_back=ready approval=required
- T3 blocked reason="T2 pending" latest_attempt=20260521-006

gaps
- T3 blocked by dependency T2

next
- sdd sync-back inspect 20260521-004 --branch feat_customer_index_20260520 --task T2
```

效果：

- 用户看到 task 状态，而不是 run 目录；
- latest eligible run 由 runtime 按算法解析；
- stale/blocked/replay 明确区分；
- evidence 数量和 sync-back 状态一眼可见。

### 10.2 `sdd run inspect <runId>`

目标输出重点：

```text
SDD run 20260521-004
status=completed task=T2 partition=feat_customer_index_20260520 raw_branch=feat_customer_index_20260520
snapshot tasks_hash=... verify_hash=...

evidence
- artifacts/implement-T2-20260521-004-a1b2c3.md accepted hash=...
- artifacts/review-T2-20260521-004-d4e5f6.md accepted hash=...
- artifacts/validation-T2-20260521-004-9f8e7d.md accepted hash=...

agent_activity
- implementer completed result=PASS source=sqlite
- reviewer completed result=PASS source=sqlite
- validator completed result=PASS source=sqlite

sync_back
- decision=ready proposal=artifacts/sync-back-proposal-T2-20260521-004-ab12cd.md digest=ab12cd approval=required

next
- sdd sync-back apply 20260521-004 --branch feat_customer_index_20260520 --task T2 --approved
```

效果：

- run inspect 是审计窗口；
- agent/team/worker 来源来自 SQLite，不来自 per-run JSON 文件树；
- payload 只显示 logical refs。

### 10.3 `sdd sync-back inspect`

目标输出重点：

```text
SDD sync-back T2

Ready, approval required.

Why:
- source_run=20260521-004 tasks_hash=... verify_hash=...
- proposal_digest=ab12cd matched
- accepted_evidence=3/3
- apply_policy=requires_approval

Next:
- sdd sync-back apply 20260521-004 --branch feat_customer_index_20260520 --task T2 --approved
```

### 10.4 未来 `sdd evidence search`

检索返回命中窗口，而不是整段历史。

```text
match: "二维码过期"
run=20260521-010 task=T19 partition=feat_customer_index_20260520
bookend_start: T19 started, verify_hash=...
window:
- validator observed QR expired
- evidence artifacts/validation-T19-20260521-010-abc123.md accepted
- sync-back blocked: manual payment flow not confirmed
bookend_end: run blocked, next=manual validation
```

检索只帮助定位证据，不直接影响 PASS。

## 11. P0 验收目标

### 11.1 文件系统效果

一个复杂 workflow 即使产生几十个 run，也不应产生几十个 runId 结构化目录。

期望只新增 payload：

```text
.sdd/runs/<branchSlug>/evidence/artifacts/*
.sdd/runs/<branchSlug>/evidence/attachments/*
```

不再出现新的：

```text
.sdd/runs/<runId>/agent-executions/*
.sdd/runs/<runId>/team-sessions/*
.sdd/runs/<runId>/worker-runtimes/*
.sdd/runs/<runId>/projections/*
.sdd/runs/<runId>/artifacts/*
```

### 11.2 SQLite 效果

能用 SQLite 回答：

- 当前 partition/task 的 latest eligible run 是哪个；
- 某个 task 的 accepted evidence 是哪些；
- 某个 sync-back proposal 是否被覆盖、过期或 digest drift；
- 某个 run 的 agent/team/worker 活动链；
- 某个 validation PASS/FAIL/BLOCKED 的 policy 依据；
- 哪些 payload 文件是 orphan、stale、quarantined 或 superseded。

### 11.3 UX 效果

用户常规操作不需要知道 `.sdd/runs` 物理结构。

- `status` 给当前 task/evidence/sync-back 状态；
- `run inspect` 给指定 run 审计窗口；
- `sync-back inspect` 给 apply readiness；
- `doctor` 给 orphan/stale/drift/legacy sidecar 问题；
- `ship --dry-run` 只信 accepted evidence 和 policy decision。

### 11.4 Gate 效果

以下不能直接 PASS：

- context package；
- evidence summary；
- sync-back proposal markdown；
- vector recall；
- external memory provider recall；
- subagent digest；
- route cache；
- run-index。

PASS 只能来自：

```text
accepted evidence + policy-backed validation + current document snapshot compatibility
```

## 12. P0 落地路线

### Step 1：冻结新写入边界

- 禁止新增 per-run projection directories；
- 新 run 不创建 `.sdd/runs/<runId>` 结构化目录；
- artifact 写入只走 branch evidence；
- artifact payload 必须唯一命名；
- legacy run-local artifact fallback 不参与当前验证。

### Step 2：迁移 agent/team/worker 结构化记录

将当前 filesystem sidecar 写入迁移到 SQLite：

- `agent-executions/*.json` -> `agent_executions` table；
- `team-sessions/*.json` -> `team_sessions` table；
- `worker-runtimes/*.json` -> `worker_runtimes` table。

legacy 文件只作为 import source。

### Step 3：sync-back decision canonical 化

- 新增/明确 `sync_back_decisions` canonical table；
- `runs.state_json.syncBack` 降级为摘要/兼容字段；
- proposal 文件唯一命名；
- SQLite 记录 digest/source run/task/apply policy；
- inspect/apply 必须 digest-check；
- stale/superseded proposal 明确展示。

### Step 4：实现 latest eligible run read model

增加或强化 read model：

```text
projectRoot + partition + taskId + document hashes
  -> candidate runs
  -> eligibility classification
  -> latest eligible run
  -> evidence chain
  -> sync-back readiness
```

接入：

- `sdd status`；
- `sdd run inspect`；
- `sdd sync-back inspect`；
- `doctor`。

### Step 5：实现 Evidence Lookup / FTS-lite

Evidence Lookup / FTS-lite 属于 P0，而不是 P1+。原因是 P0 不仅要“存对”，还要让用户和 agent 能定位当前 task 的有效 evidence，否则 logical ref 与唯一 payload 分层会变成不可见黑盒。

P0 范围：

- 基于 SQLite artifact/evidence metadata 查询；
- 支持 `logicalArtifactRef -> active accepted payload` 解析；
- 支持按 `partition/taskId/runId/artifactRole/status/kind` 过滤；
- 支持展示 payload hash、sourceRunId、sequence、supersedes/status；
- 可选使用 SQLite FTS5 索引 artifact 标题、摘要、短摘录或 metadata；
- 返回 evidence window / metadata / payload ref，不返回整段历史 dump；
- 不做 vector、graph、semantic rerank、memory promotion。

P0 查询应能回答：

- `artifacts/validation-T2.md` 当前映射到哪个 payload；
- T2 当前 accepted validation evidence 是哪个文件；
- 某个 payload 的 hash/sourceRun/status 是什么；
- 某个 sync-back proposal 对应哪个 source run；
- 哪些 evidence 是 candidate/rejected/superseded；
- latest eligible run 为什么选择这一组 evidence。

FTS-lite 的输出不能参与 PASS，只能帮助定位；PASS 仍只能来自 accepted evidence + policy-backed validation。

### Step 6：补齐 doctor 检查

- archived run 默认不进入 latest eligible；
- orphan payload 可被 doctor 发现；
- stale legacy sidecar 可被 doctor 提示 import/archive；
- artifact fixed-name overwrite risk 可被 doctor 提示；
- logical ref 找不到 active payload 可被 doctor 提示；
- sync_back_state_divergence 可被 doctor 提示；
- 删除必须 audit，默认 archive/supersede。

## 13. P0 拆分到新的 Phase 8.x

调研现有 Phase 8 文档后，P0 不建议塞回 8.10，也不建议进入 Phase 9。Phase 9 仍应保留给 code graph/更长期信号；当前问题是 Phase 7 SQLite-first 与 Phase 8 workflow UX 之后暴露出的 workflow memory 权威边界和 read model 闭环，应继续作为 Phase 8 后续收敛。

建议拆成两个新 phase：

### Phase 8.11：workflow memory authority & sync-back canonicalization

建议文档：

```text
specs/master/phases/phase-8.11-workflow-memory-authority-sync-back-canonicalization.md
specs/master/phase8.11-spec.md
specs/master/phase8.11-plan.md
specs/master/phase8.11-tasks.md
specs/master/phase8.11-validation.md
```

范围：

- 冻结 per-run structured sidecar 新写入；
- agent/team/worker runtime records 迁入 SQLite；
- logical artifact ref 与 physical payload 分层；
- artifact payload 唯一命名与 active accepted 映射；
- `sync_back_decisions` canonical table；
- sync-back divergence/reconciliation；
- legacy import/compatibility boundary。

验收：

- 新 run 不产生 per-run structured directories；
- run inspect 的 agent/team/worker 活动来自 SQLite；
- 多轮 artifact 产物不覆盖；
- sync-back apply 只信 canonical decision + digest-matched payload + accepted evidence；
- doctor 能识别 legacy sidecar、digest drift、sync-back divergence。

### Phase 8.12：latest eligible run & task-centric evidence read model

建议文档：

```text
specs/master/phases/phase-8.12-latest-eligible-run-task-centric-read-model.md
specs/master/phase8.12-spec.md
specs/master/phase8.12-plan.md
specs/master/phase8.12-tasks.md
specs/master/phase8.12-validation.md
```

范围：

- latest eligible run 算法；
- strict/soft stale/compatible 文档兼容分层；
- task evidence view；
- Evidence Lookup / FTS-lite；
- `sdd status`、`sdd run inspect`、`sdd sync-back inspect` 的 task-centric 输出；
- doctor 对 orphan/stale/missing payload/logical ref 映射问题的检查。

验收：

- status 能按 task 展示 latest eligible run、evidence count、sync-back readiness；
- run inspect 能展示 logical ref 与 resolved payload；
- sync-back inspect 能解释 source run、proposal digest、accepted evidence 与 apply policy；
- Evidence Lookup 能定位 active/candidate/rejected/superseded evidence；
- FTS-lite 只做定位，不影响 PASS。

## 14. P1+ 后续方向

P1+ 不属于当前 runs bugfix 闭环，但可以建立在 P0 边界之上：

- advanced vector/graph retrieval；
- cross-run similarity retrieval；
- run compaction；
- compaction summary search；
- memory promotion；
- retention policy；
- access log；
- multi-agent/team-mode 审计增强；
- task evidence dashboard。

P1+ 的前提：

- retrieval/index 只做辅助，不参与 gate truth；
- promoted memory 必须有 provenance、scope、supersedes/version；
- memory promotion 不能自动吸收失败日志和临时推断；
- 长期 semantic memory 必须先解决 canonical source，不能 file/SQLite 双真相。

## 15. 实现触点

优先检查和修改：

- `packages/core/src/runtime-paths.ts`
  - 收敛 per-run path helper 的使用边界；
- `packages/core/src/storage/runtime-store.ts`
  - 增加或迁移 agent/team/worker/sync-back decision 结构化表，并支持 artifact logical ref 到 payload metadata 的映射；
- `packages/core/src/execution/agent-execution-records.ts`
  - 从 filesystem JSON 写入迁移到 SQLite；
- `packages/core/src/execution/resident-worker.ts`
  - worker runtime 记录迁移到 SQLite；
- `packages/core/src/run-state/inspect-run.ts`
  - inspection 从 SQLite 聚合，不依赖 per-run sidecar；
- `packages/core/src/run-state/artifacts.ts`
  - 保持 branch evidence canonical，实现唯一 payload 命名与 logical ref 映射；
- `packages/core/src/sync-back/inspect.ts`
  - 基于 canonical sync_back_decisions + digest 检查 proposal；
- `packages/core/src/sync-back/apply.ts`
  - apply 只信 accepted evidence + policy decision；
- `packages/core/src/status/project-status.ts`
  - 增强 task evidence view 和 latest eligible run read model；
- Evidence Lookup / FTS-lite 模块
  - 基于 SQLite artifact/evidence metadata 提供 logical ref、payload、status、hash、sourceRun 查询；
- `packages/cli/src/renderers/workflow.ts`
  - 输出 task-centric Why/Next，并显示 logical ref 与 resolved payload。

## 16. 成功后的目标形态

### 对用户

- 不再需要手动理解 `.sdd/runs`；
- `sdd status` 能告诉他当前 task 为什么 blocked/ready/completed；
- `sdd sync-back inspect` 能告诉他是否可以 apply；
- `sdd run inspect` 能回放某次运行；
- 多轮返工不会变成目录垃圾堆，而是结构化 lineage。

### 对 agent

- agent 通过 SQLite 查询当前 workflow memory；
- 只按需读取 evidence payload；
- 不把 summary/projection 当事实；
- 不根据目录猜 latest run；
- 不把失败 run 自动提升为长期 memory。

### 对 runtime

- 状态机稳定；
- gate 输入清晰；
- evidence 与 metadata 可校验；
- projection 可重建；
- legacy 兼容可控；
- run 数量增加不会导致文件系统膨胀。

### 对平台演进

- P0 修正 workflow memory 权威边界，并提供最小 Evidence Lookup/FTS-lite 定位能力；
- P1+ 可在稳定边界上增加高级检索、压缩、promotion、retention、dashboard；
- 所有新增能力都必须维持同一条底线：

```text
SQLite = structured authoritative workflow memory
Branch evidence files = immutable/verifiable payload memory
Project memory = curated semantic memory, P0 canonical at context/memory/**
Projections/indexes = rebuildable retrieval memory, never gate truth
```

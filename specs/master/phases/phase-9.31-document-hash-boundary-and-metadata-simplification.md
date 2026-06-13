# Phase 9.31 — Document Hash Boundary and Metadata Simplification

## 定位

Phase 9.31 收敛 SDD 文档 hash、Markdown metadata、dependency edge 与 doctor repair 的职责边界，解决 `spec.md` / `plan.md` / `tasks.md` / `verify.md` 因 runtime metadata、格式噪声或错误 repair 导致的链式 stale。

本 phase 的目标不是引入复杂语义 hash，也不是让 LLM 判断文档等价性；目标是把可确定的 content identity、contract identity、accepted relationship 和 current observed state 分层，让 runtime 能稳定判断 stale，同时保持 `specs/<branch>/*.md` 对人可读。

## 依赖

- Phase 9.19 Runtime SQLite Contract Projection P0。
- Phase 9.25 Runtime Current-State Authority。
- Phase 9.26 Contract Projections and Stale Cascade。
- Phase 9.30 Unified Entries and Real Validation。

## 范围

- 定义 raw document hash、normalized content hash、contract hash、dependency edge、accepted edge、current observed state 的职责边界。
- 为 `spec.md` 和 `plan.md` 定义 `specNormalizedContentHash` / `planNormalizedContentHash`。
- 简化 `specs/<branch>/*.md` 顶层 runtime metadata 新写入规则。
- 明确 `tasks.md` task contract block 与未来 `verify.md` validation-unit contract block 不是 runtime metadata。
- 明确 doctor repair 只能重建 current observed state、index/cache/projection，不能自动刷新 accepted dependency edge。
- 为后续 T1/T2/V1/V2 item-level contract hash 留出 deterministic projector 边界。

## 非目标

- 不实现 LLM semantic hash。
- 不对 Markdown 列表、段落、heading 做语义重写或排序。
- 不让 doctor repair 自动 close stage、自动 accept stale truth、自动更新下游 based-on metadata。
- 不把 root `runs/` 恢复为 active evidence surface。
- 不在本 phase 引入完整 AST canonical contract model。

## Hash 分层

| 层 | 名称 | 输入 | 用途 | 权威位置 |
|---|---|---|---|---|
| raw | raw document hash | 文件文本，CRLF/LF 归一 | 审计、防篡改、raw drift | runtime projection |
| normalized | `specNormalizedContentHash` / `planNormalizedContentHash` | 轻量归一化 Markdown 内容 | spec/plan stale 主判断 | deterministic canonicalizer |
| contract | task/validation/document contract hash | parser/projector canonical model | 下游 consumable contract identity | runtime projection |
| edge | accepted dependency edge | upstream ref/hash + downstream stage/action | close 后接受关系 | SQLite |
| observed | current observed state | 当前文件 + SQLite projection | doctor/status 当前观测 | 可 repair 的 SQLite/index projection |

## `spec.md` / `plan.md` normalized content hash

规则必须是纯函数、稳定、可 golden test。`normalized-markdown-v1` 使用保守 line canonicalizer，而不是 Markdown AST 语义等价：

1. 移除 UTF-8 BOM。
2. CRLF/CR/LF 统一为 LF。
3. 识别 backtick 与 tilde fenced code block；fence 内除换行归一外保持原样。
4. 仅在 fence 外 trim 行尾空格和 tab。
5. 仅在 fence 外移除独立单行 HTML 注释；inline comment 与多行 comment 保留。
6. 仅在 fence 外移除 runtime-owned frontmatter 字段和独立 runtime metadata 行。
7. 仅在 fence 外将连续空行归一为一个空行。
8. 保留 heading/section 顺序、列表顺序、表格文本、blockquote、正文、代码块内容和前导缩进。
9. 移除文档首尾空行。
10. 非空 normalized output 以一个 LF 结尾；空内容输出空字符串。

不排序列表，不合并段落，不格式化表格，不改写自然语言，不调用 LLM。

`specContractHash` 短期等于 `specNormalizedContentHash`；`planContractHash` 短期等于 `planNormalizedContentHash`。未来如果存在 typed spec/plan contract projector，必须以新 hash scheme/version 显式迁移。

## Markdown metadata 简化与过滤范围

`specs/<branch>/*.md` 是 durable human semantic contract，不是 runtime mutable state store。`spec.md` / `plan.md` 的 normalized hash 只过滤 frontmatter 中 runtime-owned 字段和正文中独立 runtime metadata 行；不得进入 fenced code block、`tasks.md` 的 `sdd-task` contract block、未来 `verify.md` 的 validation-unit contract block，或 `.sdd/runs/<branch>/<stage>/*.md` evidence frontmatter。

新路径不应再写入或依赖以下字段：

- `based_on_*_hash`
- `based_on_*_contract_hash`
- `targetHash` / `reviewHash`
- close status / accepted status
- run id / generated timestamp / runtime decision id
- accepted dependency edge

保留范围：

- 文档标题、正文、human-facing semantic sections。
- `tasks.md` 中的 task contract block。
- 未来 `verify.md` 中的 validation-unit contract block。
- `.sdd/runs/<branch>/<stage>/*.md` evidence frontmatter 的必要自描述字段；stage evidence raw artifact hash 仍按全文换行归一后计算，runtime-calculated hash/edge truth 以 SQLite projection 为准。

## Accepted document edge projection

Accepted dependency edge 是机器拥有的 relationship truth，必须在 SQLite 中表达。Phase 9.31 的最小 projection 字段包括：`branch`、`upstreamStage`、`upstreamRef`、`upstreamRawHash`、`upstreamContractHash`、`upstreamHashScheme`、`downstreamStage`、`downstreamRef`、`acceptedAt`、`acceptedByAction`、`decisionId`、`edgeStatus`。默认唯一边界为 `(branch, upstreamStage, downstreamStage)`；只有实现调研证明一个 downstream stage 可接受同一 upstream stage 的多个 artifact 时，才扩大唯一键。

只有 close 或 explicit accept 可以创建或更新 accepted edge。status、stale check、doctor repair 可以读取 accepted edge 并与 current observed state 对比，但不能修改 accepted truth。

## Legacy `based_on_*` precedence

Phase 9.31 采用 C2：legacy `based_on_*` Markdown metadata 完全忽略。它不是 accepted truth；SQLite edge 缺失时不能 fallback 到它；doctor repair 不能把它 materialize 成 accepted edge；新生成文档和 close 路径不能要求或重写它。旧文件中已有字段可作为普通文本遗留到后续人工/LLM 编辑自然移除，但不得参与 freshness 决策。

## Doctor repair 边界

`doctor repair` 可以：

- 重算 raw/normalized/contract hashes。
- 重建 current observed document state。
- 重建 index/cache/projection。
- 报告 root `runs/` refs、stale accepted edges、missing projection。
- 给出需要 close、re-close、manual accept 或 stage reroute 的建议。

`doctor repair` 不可以：

- 自动把 downstream accepted edge 刷成当前 upstream hash。
- 自动更新、生成或依赖 legacy `based_on_*` metadata。
- 自动 close stage。
- 自动推进 handoff。
- 把 stale truth 伪装成 accepted truth。

## 交付物

- `../phase9.31-spec.md`
- `../phase9.31-plan.md`
- `../phase9.31-tasks.md`
- `../phase9.31-validation.md`
- Hash canonicalizer implementation and golden tests after docs are accepted.
- Metadata write-path cleanup for new Phase 9 flows.
- Doctor repair current-state rebuild behavior.

## 验收标准

- `spec.md` / `plan.md` whitespace-only formatting noise does not trigger strict stale when normalized content is unchanged。
- Meaningful text changes do change normalized content hash。
- Runtime metadata changes do not change normalized content hash。
- Legacy `based_on_*` metadata is ignored by new stale decisions and is not regenerated by new close paths。
- Doctor repair reports stale accepted edges but does not accept or refresh them。
- New generated docs/entries no longer ask LLMs to maintain `based_on_*` runtime metadata in `specs/<branch>/*.md`。
- `.sdd/runs/<branch>/<stage>/*.md` remains the only active stage evidence surface。

## 可被下游引用的产物

- `normalized-markdown-v1` hash scheme。
- `specNormalizedContentHash` / `planNormalizedContentHash` contract boundary。
- close-only accepted dependency edge rule。
- doctor repair current observed state boundary。
- item-level task/validation contract hash handoff.

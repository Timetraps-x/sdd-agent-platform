# Risk Evidence Lifecycle Runtime

## 定位

本文抽取风险生命周期图、active runtime contract、artifact governance、evidence hygiene 的目标效果和实现方向，不作为阶段执行文档，也不承载某个 phase 的验收状态。

核心问题不是某个命令被 runtime 阻塞，而是风险识别、生命周期判定、阶段 work order、证据选择、诊断修复和 AI 入口建议之间的权威边界需要统一：

```text
LLM / agent 语义识别风险、gap、影响面
  -> 产出结构化 risk / gap / impact evidence
  -> runtime 验证 evidence contract、provenance、refs、hash、policy constraints
  -> policy engine 裁决 lifecycle profile、required stages、blocked stages、legal next stage
  -> runtime 写入 lifecycle graph、route、work order、evidence selection、diagnostics
  -> status / instructions / slash commands / router / stage close / doctor 消费同一 active authority
```

## 目标效果

### 1. 风险语义识别不属于 runtime

Runtime 不应从自然语言文本中用 keyword / heuristic 直接提取业务风险信号，并把这些信号当成主路径 lifecycle authority。

正确边界：

- LLM / agent 负责语义识别：风险、影响面、业务不确定性、validation oracle gap、scope gap、spec gap、plan gap、task gap。
- LLM / agent 产出结构化证据：包含 signal 类型、confidence、source、evidence refs、影响判断、推荐 lifecycle effect、是否需要 human approval。
- Runtime 负责验证证据：contract、schema、producer、stage/task scope、target refs、hash、freshness、policy constraints。
- Policy engine 负责裁决 lifecycle：根据已验证证据和 runtime hard gates 计算 `direct`、`compact`、`full`、`research`、`blocked` 等 profile 及 legal next actions。

Runtime 可以保留最小 hard-gate guardrail，例如外部副作用、缺失 branch scope、无证据降级等，但这些 guardrail 只能升级风险或阻断，不应替代 LLM / agent 的语义风险识别，也不应让未验证文本降低 lifecycle 要求。

### 2. Lifecycle decision 必须 materialize 为 active graph authority

`profile` 只是策略裁决结果，不是完整 runtime truth。Active authority 必须落成 runtime-owned graph 和 projections：

- `LifecycleGraphInstance`：声明 required / skipped / blocked / optional nodes、current node、edges、handoff、stale propagation、repair semantics。
- `LifecycleRouteProjection`：声明当前 legal next stage、canonical command、blocked actions、redirect / repair / complete 状态。
- `StageWorkOrderProjection`：声明当前 stage/task 的 workOrderId、required input refs、required output kinds、artifact schemas、target refs/hash、closure command。
- `EvidenceSelectionProjection`：声明 selected / accepted evidence refs、roles、gate use boundary。
- `DiagnosticProjection`：声明 blocker type、owner stage、expected / actual、repair command、legacy/candidate fallback 信息。

正常路径的目标是：用户进入 stage-local entry 之前，active graph、legal next stage、work order、evidence selection 和 diagnostics 已经由前置 lifecycle writer / stage close / handoff progression 正确生成或推进。

### 3. Stage-local entry 只消费 active authority

`spec`、`plan`、`tasks`、`do`、`test`、`goal-verify`、`ship` 等 stage-local entry 的顺序应固定：

1. 解析 branch / partition / task / user target。
2. 读取 active lifecycle route 和当前 stage work order。
3. graph missing / stale / incompatible 时 fail closed，返回 repair，不写 normal run / normal evidence。
4. requested stage 不是 legal next stage 时 redirect 到 active route，不写副作用。
5. work order、schema、input refs、target refs/hash 可见后，LLM / agent 才 author stage evidence。
6. Runtime 注册、验证、选择 evidence。
7. Runtime close stage 并写入 accepted close / handoff。
8. Handoff 推进 graph current node，下一次 status / instructions / router 读取新的 legal next action。

阻塞输出是 fallback recovery surface，不是主流程驱动方式。正确实现应减少 preventable blockers，而不是只把 blocker 文案写得更详细。

### 4. Status / instructions / slash / router / doctor 必须同源

这些消费面不应各自从 Markdown gap、raw latest artifact、task 文件、handoff 文本或旧 workflow intent 推断下一步。

同源原则：

- `status` 的 recommended next command 来自 `LifecycleRouteProjection`。
- generated instructions / slash command 只告诉 host 先读取 runtime work order，不把生成模板当 runtime truth。
- `tasks route` 可以 advisory，但 `do task --preflight` 和任何会写副作用的入口必须 enforce active legal stage。
- `stage close` 必须读取 active graph/work order/evidence selection，非法 stage close 在 reconcile 前 fail closed。
- `doctor` 消费 `DiagnosticProjection`，输出 blocker-specific repair；不能推荐裸 `sdd run create` 作为 lifecycle repair。

### 5. Evidence hygiene 必须把“可读材料”和“可关门证据”分开

`.sdd/runs/<branch>/<stage>/*.md` 可以继续作为 stage evidence Markdown surface，但 gate truth 不能依赖目录扫描、latest-written file、PASS log、derived summary、legacy ref 或 manager recommendation。

Evidence roles：

| Role | 含义 | Gate 使用 |
|---|---|---|
| accepted truth | SQLite close record、accepted edge、gate state、selected evidence pointer | authoritative |
| primary stage evidence | 被 runtime 选择的 stage evidence，带 contract/frontmatter | 可满足 gate |
| reasoning / handoff evidence | context、review、manager closure request、collaboration contract | 支持 close 判断，但不单独成为 truth |
| runtime projection | test runs/steps、capability health、status read model | 只供 status/doctor/inspect/API 消费 |
| diagnostic payload | fail/blocker/error/truncation/repair details | 只供诊断和 rework |
| derived evidence | acceptance summary、command summary、cache/profile/context package | 默认不能替代 primary evidence |
| legacy diagnostic ref | root `runs/...`、旧 `artifacts/...`、历史 evidence refs | 只报告，不桥接为 accepted truth |

### 6. PASS output 和 test-index 不应成为默认证据

成功命令默认不落完整 PASS stdout/stderr artifact。若需要审计，只保留 compact runtime metadata：

- command identity / argv / shell。
- status / exit code / signal。
- duration / timeout / truncation flags。
- cache status / key / unsafe reasons。
- stdout / stderr digest 与 byte counts。

完整输出只在以下场景保留为 diagnostic payload 或显式 evidence：FAIL、BLOCKED、TIMEOUT、command error、truncation、unsafe cache、validation contract 明确声明 output text 是 primary evidence。

`test-index-*` 是 read model，不是 evidence。它不应出现在 selected evidence、handoff refs、required artifacts、gate outcomes 或 result indexes。等价信息应通过 runtime-backed inspect/status surface 暴露。

## 实现方向

### A. 新增 LLM / agent risk evidence contract

引入结构化风险证据，而不是让 runtime 从 free text 提取主信号。

建议 contract 至少包含：

- `contract` / `version`。
- `producer`：agent / skill / LLM stage manager。
- `scope`：branch、stage、task、target refs。
- `signals[]`：signal type、confidence、source span/ref、impact、policy effect。
- `gaps[]`：gap type、affected artifact/stage/task、blocking level、recommended handling。
- `impactSurface`：files/modules/contracts/data/UI/API/external systems。
- `validationOracle`：clear / unclear / missing / external dependency。
- `humanApprovalRequired`。
- `refs` 与 `hashes`。

这些 evidence 可以来自主 agent、scout、reviewer、validator、spec manager、plan manager 或 domain agent，但必须经 runtime 验证后才可进入 policy adjudication。

### B. Runtime policy engine 只裁决已验证输入

Policy engine 输入：

- 已验证 LLM / agent risk evidence。
- runtime hard gates：缺失 branch scope、外部/不可逆副作用、schema/migration/security 权限、stale accepted truth、unknown contract、hash mismatch。
- project adapter / project.yml policy。
- existing accepted stage state / handoff state / evidence selection。

Policy engine 输出：

- lifecycle profile。
- required / skipped / blocked stages。
- human checkpoint requirement。
- legal next action。
- graph template id / version。
- route reason 与 policy trace。

降级规则必须保守：agent evidence 可建议更短路径，但 runtime 只有在 evidence 完整、policy 允许、hard gates 清空时才允许降级；任何未验证 evidence 不得降低 lifecycle 要求。

### C. Active graph bundle 必须一次性 materialize

Lifecycle writer 写 decision 时，应同时写：

- decision envelope。
- graph instance。
- route projection。
- all required stage work orders。
- evidence selection projection。
- diagnostics projection。

只写 text decision 或 profile summary 不应被 downstream 当成 active authority。

### D. Stage close / handoff 负责推进 graph

Stage close 成功后，runtime 应根据 accepted close record 和 handoff packet 推进 active graph current node。

- 若 handoff accepted / proposed to next required stage，则 recompute route 和 next work order。
- 若 close evidence stale / missing / mismatched，则 fail closed，不推进 graph。
- 若 requested close stage 不是 active legal stage，则在 reconcile 前阻断。
- 若 stage skipped，则缺失对应 Markdown 不构成 document gap。

### E. Evidence selection 使用 read model，不使用 raw scan

Gate、status、inspect、ship、doctor、AI instructions 都应读取 runtime-selected primary evidence set。

禁止作为 primary gate source：

- raw latest file。
- directory scan result。
- PASS log artifact。
- `test-index-*` artifact。
- derived summary。
- diagnostic payload。
- legacy root `runs/...` 或 `artifacts/...` ref。
- manager recommendation 本身。

Manager / review / scout / collaboration contract 可以继续保留为 reasoning evidence，但 close truth 必须来自 runtime-computable accepted evidence 和 gate state。

### F. Diagnostic retention 明确生命周期

诊断 payload 的写入条件：

- FAIL。
- BLOCKED。
- TIMEOUT。
- command error。
- truncation。
- unsafe cache。
- explicit output-as-evidence。

诊断 payload 的消费面：inspect / doctor / repair / rework。诊断 payload 不因被保留就具备 primary evidence 权威。

### G. Doctor 只报告和指向 repair，不提升 truth

Doctor 可以报告：

- missing / stale / incompatible lifecycle graph。
- missing work order。
- selected evidence role mismatch。
- legacy / derived / diagnostic ref 被错误用于 primary gate。
- diagnostic bloat。
- task-level readiness 被误报为 feature-level ship readiness。

Doctor repair 不能：

- accept evidence。
- close stage。
- rewrite stale refs as fresh truth。
- promote legacy / derived / diagnostic refs。
- 自动生成 normal Markdown evidence。

## Blocker 分类

| Class | 含义 | 实现要求 |
|---|---|---|
| Preventable flow blocker | 前置 writer / graph progression / work order / branch command / evidence read model 没做好，导致正常路径走到 stage-local 才发现缺口 | 修源头，让正常流程不命中；repair 只是兜底 |
| Necessary safety blocker | 继续执行会写错 runtime truth、绕过风险、人审或外部副作用边界 | 必须 fail closed，且在副作用前阻断 |
| Fallback recovery blocker | 用户已经处于 missing / stale / mismatched / incompatible 状态 | 给 blocker-specific repair / redirect，但不把它当主流程 |

实现评估时，不能只看“阻塞提示是否友好”。如果同一个阻塞在正常路径中高频出现，说明前置 authority / progression / read model 仍有设计缺口。

## 验证方向

### 1. Risk evidence chain

- LLM / agent 生成 risk evidence contract。
- Runtime 验证 contract、producer、refs、hash、scope、freshness。
- Policy engine 只消费 verified evidence。
- Runtime heuristic 只能作为 guardrail 升级/阻断，不能作为主语义识别路径。

### 2. Active lifecycle graph

- 新 lifecycle/spec flow 在推荐下一阶段前已写 active graph bundle。
- status / instructions / router 读取同一 route projection。
- stage close accepted 后 handoff 推进 next legal stage。
- wrong-stage close / wrong-stage do preflight 在副作用前 fail closed。

### 3. Work order visibility

- stage-local entry compact JSON 暴露 workOrderId、closure command、required refs、schemas、target hash。
- LLM / host 不需要读源码猜 schema 或 workOrderId。

### 4. Evidence role and gate filtering

- derived、diagnostic、legacy、PASS-log、index、raw latest、manager recommendation 不能满足 primary evidence obligation。
- selected primary evidence 可通过 runtime-backed status / inspect 查询。

### 5. PASS / FAIL retention

- PASS 默认不写完整 output artifact。
- FAIL / BLOCKED / TIMEOUT / error / truncation / unsafe cache 的 diagnostic payload 可 inspect。
- diagnostic payload 不会被 gate 当 primary evidence。

### 6. Real stage flow

必须跑真实 LLM 或 generated-entry stage flow，而不仅是扫描或 mock：

- clean do/test path：没有 PASS logs / test-index evidence 后仍可定位 selected primary evidence。
- failed validation：失败输出仍可诊断。
- legacy refs present：旧 refs 只报告，不可 close / ship。
- derived summary present：不能替代 primary evidence。
- manager closure present：可作为 reasoning，不可单独完成 stage。
- ship readiness：区分 task-level readiness 和 feature-level readiness。

## 非目标

- 不继续堆某个 phase 专属补丁。
- 不让 runtime author normal Markdown deliverables。
- 不让 LLM / agent 拥有 lifecycle transition authority。
- 不让 status / doctor / instructions 各自推断 workflow truth。
- 不用 compatibility shim 让 legacy refs 或 missing lifecycle graph 静默通过。
- 不自动迁移旧项目 evidence。
- 不删除有价值的 review / manager / context reasoning artifacts；只降低其 gate authority。
- 不做 publish、push、tag、external release state 或外部系统 mutation。

## 推荐落地顺序

1. 固化 risk evidence contract 和 runtime validation boundary。
2. 将现有 runtime text heuristic 降级为 fallback / hard-gate guardrail。
3. 让 policy engine 基于 verified evidence 生成 lifecycle decision。
4. 一次性 materialize active graph bundle：graph、route、work order、evidence selection、diagnostics。
5. 统一 status / instructions / slash / router / stage close / doctor 的读取面。
6. 修正 stage-local preflight 和 side-effect 顺序。
7. 建立 evidence role contract 和 selected evidence read model。
8. 强化 gate filtering，拒绝 derived / diagnostic / legacy / PASS / index / raw latest。
9. 再移除默认 PASS log 和 `test-index-*` writer。
10. 用真实 stage flow 验证正常路径不再依赖 fallback blocker，且 failure diagnostics 仍可追踪。

# Phase 8.23 Plan — Accepted Evidence Set and Selection Pointer

## Schema

在 runtime sqlite migration 中新增：

```sql
CREATE TABLE evidence_sets (
  evidence_set_id TEXT PRIMARY KEY,
  branch_slug TEXT NOT NULL,
  scope_kind TEXT NOT NULL,
  scope_id TEXT,
  source_run_id TEXT,
  gate_decision_id TEXT,
  status TEXT NOT NULL,
  document_hashes_json TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE evidence_set_items (
  evidence_set_id TEXT NOT NULL,
  payload_id TEXT NOT NULL,
  logical_ref TEXT NOT NULL,
  role TEXT NOT NULL,
  required INTEGER NOT NULL,
  digest_at_selection TEXT NOT NULL,
  sequence INTEGER NOT NULL,
  PRIMARY KEY (evidence_set_id, payload_id)
);

CREATE TABLE selection_pointers (
  branch_slug TEXT NOT NULL,
  scope_kind TEXT NOT NULL,
  scope_id TEXT NOT NULL,
  selected_evidence_set_id TEXT NOT NULL,
  selected_at TEXT NOT NULL,
  selected_by_gate_decision_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  PRIMARY KEY (branch_slug, scope_kind, scope_id)
);
```

## Runtime APIs

新增或等价实现：

- `createEvidenceSet(projectRoot, input)`
- `recordEvidenceSetItems(projectRoot, evidenceSetId, items)`
- `selectEvidenceSet(projectRoot, pointer)`
- `resolveSelectedEvidenceSet(projectRoot, scope)`
- `resolveGateEvidencePayloads(projectRoot, scope)`

## Gate integration

文件：`workflow-gate/evidence-packet.ts`

- input scope -> resolve selection pointer。
- selected set items -> payload health。
- no selected set -> legacy latest eligible fallback。
- hard checks 使用 selected refs。

## Artifact write path

文件：`run-state/artifacts.ts`

- `writeArtifact()` 继续写 immutable physical payload。
- 不再把 active 视为 gate accepted。
- 可保留 supersede latest-written UX。

## Gate decision write path

文件：workflow gate decision recording 相关模块。

- PASS：创建 accepted evidence set + update pointer。
- BLOCKED：可创建 candidate/rejected set 供诊断，但不 update accepted pointer。
- Sync-back/ship 使用自身 scope pointer。

## Migration

- 启动 runtime store 时创建新表。
- Doctor 检测缺 pointer 的旧 accepted runs。
- 提供 rebuild：从 latest eligible run 和 accepted artifacts 生成 legacy evidence set。

## CLI/doctor

- `run inspect`：显示 payload、evidence set、selection pointer。
- `status --json`：新增 acceptedEvidenceSetId。
- `doctor`：检测 selected payload missing/drift、active-vs-selected divergence。

## 风险

- Schema migration 必须 additive。
- 旧 tests 依赖 active payload 的地方要改为 selection/fallback。
- 不要在本 phase 做 CAS，否则会把 correctness 与 storage optimization 混在一起。

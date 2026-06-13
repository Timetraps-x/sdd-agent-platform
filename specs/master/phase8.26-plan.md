# Phase 8.26 Plan — Validation Evidence Cache and Batch Performance

## Schema

新增：

```sql
CREATE TABLE validation_cache_entries (
  cache_key TEXT PRIMARY KEY,
  branch_slug TEXT NOT NULL,
  command TEXT NOT NULL,
  cwd TEXT NOT NULL,
  verify_contract_hash TEXT NOT NULL,
  tasks_contract_hash TEXT NOT NULL,
  source_closure_hash TEXT,
  env_fingerprint TEXT,
  tool_fingerprint TEXT,
  source_test_run_id TEXT NOT NULL,
  source_evidence_set_id TEXT,
  status TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE validation_cache_uses (
  cache_use_id TEXT PRIMARY KEY,
  cache_key TEXT NOT NULL,
  target_run_id TEXT NOT NULL,
  task_ids_json TEXT NOT NULL,
  acceptance_refs_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
```

## Cache key builder

实现 `buildValidationCacheKey(input)`：

- stable JSON canonicalization。
- command/cwd normalization。
- env/tool fingerprint 可为 unknown；unknown 默认不 cache。

## Batch planner

文件：`verification/validation-wave.ts`、`test-runtime.ts`

- group validation commands by cache key。
- hit：record cache use + evidence mapping。
- miss：execute once + store entry。
- unsafe：execute normally, no cache entry。

## Source closure

MVP：

- use declared affectedFiles/change_surface when available。
- fallback project hash for small fixtures。
- Phase 10 code graph can later replace closure provider。

## Evidence mapping

- Cache hit creates lightweight validation artifact or evidence item referencing original result digest。
- Accepted EvidenceSet records mapping to current task/batch scope。

## CLI/doctor

- `test` output shows cache hit/miss/unsafe。
- doctor checks stale cache entries and unsafe repeated validations。

## 风险

- 过度缓存比慢更危险；unknown 必须 miss/unsafe。
- 不要缓存带时间、网络、随机、外部 DB 状态的命令。

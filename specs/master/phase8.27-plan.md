# Phase 8.27 Plan — Failure Repair Contract

## 1. Types and storage

新增 repair records 表或复用 durable gaps 扩展：

```sql
CREATE TABLE repair_records (
  repair_id TEXT PRIMARY KEY,
  branch_slug TEXT NOT NULL,
  task_id TEXT,
  repair_type TEXT NOT NULL,
  repair_of_run_id TEXT,
  repair_of_gate_decision_id TEXT,
  status TEXT NOT NULL,
  affected_tasks_json TEXT NOT NULL,
  blockers_json TEXT NOT NULL,
  recommended_commands_json TEXT NOT NULL,
  required_evidence_json TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  resolved_at TEXT
);
```

## 2. Classifier

实现 `classifyRepairIssue(issue)`：

- missing artifact/digest drift -> artifact_repair。
- command parse/unsupported manual -> validation_command_repair。
- command exit non-zero with implementation evidence -> implementation_repair。
- strict stale/hash mismatch -> contract_repair/migration_repair。
- missing JDK/Maven/env -> environment_repair。
- policy hard check -> gate_policy_repair。

## 3. Gap report changes

Gap report 增加：

- repairType；
- repairId；
- requiredEvidence；
- nextCommands；
- closureCondition。

## 4. Workflow resolver

- Load open repair records。
- Blocking repair 优先于 repeating do/test。
- resolved repair requires accepted newer evidence or gate PASS。

## 5. Sync-back/ship

- Open blocking repair prevents sync-back apply/ship readiness。
- Diagnostic repair can be warning。

## 风险

- 分类不要过细；先覆盖真实失败类型。
- Repair command 不要自动执行破坏性操作。

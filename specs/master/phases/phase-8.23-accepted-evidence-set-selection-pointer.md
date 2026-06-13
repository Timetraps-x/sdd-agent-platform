# Phase 8.23 — Accepted Evidence Set and Selection Pointer

## 定位

Phase 8.23 解决 artifact hash 与 gate truth 之间的结构性问题：当前 `artifact_payloads.status=active` 以 logical ref 为粒度，容易让最新物理 payload 污染 gate evidence；重复输出多、digest drift 难解释、accepted evidence 与 observed artifact 混在一起。

本 phase 保留现有 SHA-256 hash 与 immutable physical payload 设计，引入 `EvidenceSet` 与 `SelectionPointer`，把“写了什么”与“当前 gate 接受什么”分离。

## 依赖

- Phase 8.21：gate scope 与 truth 分层。
- Phase 8.22：replay/attempt 不再产生 terminal dead-loop。
- Phase 8.14：semantic hash 与 durable gap。
- Phase 8.15：fan-in evidence set substrate。
- Phase 8.16：workflow gate decision。

## 范围

1. 新增 accepted evidence set：一次 gate/task/batch/wave 接受的 payload 集合。
2. 新增 selection pointer：每个 branch/task/scope 当前被 gate 采用的 evidence set 指针。
3. Gate packet 不再直接读取所有 active logical payload。
4. `active` 仅表示最新写入便利视图，不再表示 accepted truth。
5. Migration：从旧 active payloads 为 latest eligible runs 生成 legacy evidence set。
6. Doctor：检测 active payload 与 selection pointer 不一致、digest drift、missing payload。

## 非目标

- 不改 hash 算法。
- 不实现全局 CAS 去重；CAS 可在后续性能优化中追加。
- 不删除旧 artifact files。
- 不把 candidate/quarantined capability evidence 自动提升为 accepted。
- 不改变 sync-back/ship authority。

## 交付物

- SQLite schema migration：`evidence_sets`、`evidence_set_items`、`selection_pointers`。
- Runtime store API：create/resolve/update selection。
- Gate evidence packet 消费 selection pointer。
- Legacy migration/fallback。
- Artifact inspect/status/doctor 可解释 accepted vs latest written。

## 验收标准

- AC-1：同 logical ref 多次写入时，gate 使用 selection pointer 指向的 accepted payload，不被最新 active payload 自动污染。
- AC-2：digest drift 只阻塞引用该 payload 的 evidence set，不误伤同 task 其他历史 payload。
- AC-3：旧项目无新表时可通过 migration/fallback 读出 latest eligible accepted set。
- AC-4：status 能显示 latest written 与 accepted selected 的差异。
- AC-5：artifact 重复文件仍可追溯，但 gate packet 去重且稳定。

## 可被下游引用的产物

- `../phase8.23-spec.md`
- `../phase8.23-plan.md`
- `../phase8.23-tasks.md`
- `../phase8.23-validation.md`

## 关键实现文件

- `packages/core/src/storage/runtime-store.ts`
- `packages/core/src/run-state/artifacts.ts`
- `packages/core/src/workflow-gate/evidence-packet.ts`
- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/doctor/doctor.ts`
- `packages/cli/src/renderers/artifacts.ts`

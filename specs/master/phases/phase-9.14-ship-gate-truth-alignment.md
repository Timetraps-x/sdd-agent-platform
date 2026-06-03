# Phase 9.14 — Ship Gate from Truth Alignment

## 定位

Phase 9.14 rewires `ship` readiness so the final gate consumes accepted upstream stage truth plus truthAlignment/truthReconciliation projections. `ship` no longer depends on a `sync-back -> ship` handoff.

## 依赖

- Phase 9.11 active 8-stage topology。
- Phase 9.12 truthAlignment projection/read model。
- Phase 9.13 accepted evidence selection and truthReconciliation decision。
- Existing ship collaboration contract and ship readiness evidence flow。

## 范围

- Update ship closure predicates to require accepted goal verification and aligned/reconciled truth。
- Block ship when truthAlignment is missing, stale, drifted, or material update remains unresolved。
- Allow ship when truthAlignment is `aligned`, or when a validated reconciliation decision preserves the accepted evidence set。
- Include truthAlignment/reconciliation refs in ship closure refs and status output。
- Remove active `acceptedSyncBackRef` / `sync-back -> ship` dependency from ship happy path。

## 非目标

- 不发布 package、不 push、不创建 release、不执行外部 side effects。
- 不让 ship-manager 或 reviewer 文本直接标记 ship ready。
- 不让 runtime 写 release/readiness Markdown。

## 交付物

- `../phase9.14-spec.md`
- `../phase9.14-plan.md`
- `../phase9.14-tasks.md`
- `../phase9.14-validation.md`
- Ship close gate / CLI/status/read-model changes。

## 验收标准

- `ship close` fails closed when truthAlignment is missing or unresolved。
- `ship close` succeeds only with validated ship collaboration contract, fresh accepted upstream evidence, and aligned/reconciled truth。
- Compact JSON and human output show truth gate status and reasons。
- No active happy-path output requires `runs/<branch>/sync-back/*.md` or `.sdd/runs/<branch>/evidence/artifacts`。
- Runtime close remains Markdown immutable。

## 下游引用

- Phase 9.15 validates the complete 8-stage chain through this ship gate。

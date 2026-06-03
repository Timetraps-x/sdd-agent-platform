# Phase 9.27 — Evidence Graph and Selection Pointer Authority

## 定位

Unify evidence registration, evidence status, accepted evidence sets, and selection pointers so downstream gates consume selected evidence rather than raw files or latest directory entries.

## 依赖

- Phase 9.25 current-state authority.
- Phase 9.26 projection and stale cascade.
- Phase 9.20 accepted evidence selection direction.

## 范围

- Define `EvidenceRecord` and evidence graph status transitions.
- Define selection pointer freshness and stale checks.
- Define candidate/accepted/rejected/superseded/quarantined/stale behavior.
- Define downstream evidence consumption for do/test/ship.
- Define old evidence pollution prevention for appended corrective runs.

## 非目标

- Do not delete historical evidence files.
- Do not let raw file discovery satisfy gates.
- Do not reintroduce legacy artifact flags as accepted evidence inputs.

## 交付物

- `../phase9.27-spec.md`
- `../phase9.27-plan.md`
- `../phase9.27-tasks.md`
- `../phase9.27-validation.md`

## 验收标准

- All downstream gate examples consume accepted selection pointers.
- Selection pointers include enough hash/version metadata to detect staleness.
- Rejected/superseded/quarantined/stale evidence cannot satisfy gates.

## 可被下游引用的产物

- Evidence graph contract.
- Selection pointer freshness rules.
- Evidence pollution prevention rules.

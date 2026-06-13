# Phase 9.20 — Accepted Evidence Selection and Gate Authority Unification

## 定位

Phase 9.20 unifies how gates consume accepted evidence.

Raw evidence is audit material. Only runtime-selected accepted evidence sets and selection pointers are workflow truth for downstream gates.

## 依赖

- Phase 8.23 accepted evidence set and selection pointer direction.
- Phase 9.13 truth reconciliation and evidence selection.
- Phase 9.19 runtime SQLite projection P0.

## 范围

- Define accepted evidence set lifecycle: candidate, accepted, superseded, rejected, quarantined, stale, and active-attempt.
- Bind every gate decision to explicit selected refs/hashes instead of directory scans.
- Define conflict precedence among canonical Markdown refs, accepted evidence sets, runtime projections, and advisory agent output.
- Ensure repeated do/test attempts are append-only and downstream consumers read only active accepted pointers.
- Surface selection reasons and stale/superseded/quarantined evidence in status/doctor.

## 非目标

- Do not delete historical evidence to make a gate clean.
- Do not treat newest file under a stage directory as automatically accepted.
- Do not let reviewers, stage managers, or subagents mark gates passed without runtime selection.
- Do not collapse evidence selection into test command exit status.

## 交付物

- `../phase9.20-spec.md`
- `../phase9.20-plan.md`
- `../phase9.20-tasks.md`
- `../phase9.20-validation.md`
- Accepted evidence and gate authority contract.

## 验收标准

- Every gate decision traces to one accepted evidence set or an explicit missing-evidence blocker.
- Switching accepted evidence creates an audit event and does not overwrite historical evidence.
- Unselected, rejected, superseded, quarantined, or stale refs do not satisfy downstream gates.
- Gate output explains selected refs, rejected refs, stale refs, and selection reasons.
- Directory contents alone cannot pass a gate.

## 可被下游引用的产物

- Accepted evidence selection contract.
- Gate authority precedence rule.
- Evidence pollution prevention rule for Phase 9.21 minimal rerun routing.

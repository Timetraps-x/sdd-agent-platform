# Phase 9.23 — Runtime Surface Cleanup and Authority Reset

## 定位

Remove remaining active/legacy `sync-back` and old artifact happy-path surfaces before implementing the runtime control-plane refactor.

This phase is documentation-first: it freezes the authority reset required by `phase9.23-runtime-control-plane-refactor.md` and prevents later phases from building on polluted CLI/status/instruction surfaces.

## 依赖

- Phase 9.22 real validation matrix.
- `phase9.23-runtime-control-plane-refactor.md` review conclusions.
- User decision: do not retain `sync-back` historical diagnostic/replay/recovery surface.

## 范围

- Define all active surfaces that must not expose `sync-back`.
- Define old `artifacts/*.md` and `.sdd/runs/<branch>/evidence/artifacts` negative coverage for new entries.
- Mark historical Phase 9.8/9.10 sync-back references as superseded baseline only.
- Define runtime authority reset: runtime registers/hashes/projects submitted `.md`, but does not write `.md`.

## 非目标

- Do not implement code cleanup in this phase.
- Do not delete historical phase records.
- Do not introduce compatibility commands for sync-back.

## 交付物

- `../phase9.23-spec.md`
- `../phase9.23-plan.md`
- `../phase9.23-tasks.md`
- `../phase9.23-validation.md`
- Updated Phase 9 outline and indexes.

## 验收标准

- All new Phase 9.23 docs explicitly state that `sync-back` has no active or legacy diagnostic route.
- New happy-path docs do not use old `artifacts/*.md` evidence flags.
- The cleanup scope covers CLI help/errors, status, instructions, generated slash commands, skills, README/user guide happy paths, and doctor/status diagnostics.

## 可被下游引用的产物

- Old-surface negative scope.
- Runtime authority reset statement.
- Phase 9.24+ dependency baseline.

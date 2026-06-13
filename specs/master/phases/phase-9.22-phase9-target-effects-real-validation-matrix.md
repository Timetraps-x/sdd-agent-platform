# Phase 9.22 — Phase 9 Target Effects and Real Validation Matrix

## 定位

Phase 9.22 defines how Phase 9 is judged complete by observable target effects, not only by architecture documents or unit tests.

The validation requirement is real SDD usage through CLI/generated entries and real LLM-style stage-manager evidence. Mock-only validation is insufficient for stage-flow claims.

## 依赖

- Phase 9.16 command bundle validation.
- Phase 9.17–9.21 authority, binding, SQLite projection, evidence selection, and reconciliation contracts.
- User-confirmed validation rule: real stage flow must be exercised before claiming completion.

## 范围

- Define target effects: simple UX, efficient workflow, professional quality, low rework, auditability, performance, and release readiness.
- Map each target effect to executable validation scenarios and evidence requirements.
- Define real validation matrix across happy path, docs-only reconciliation, code-gap partial rerun, ambiguous stage entry, lifecycle re-decision, stale evidence, and ship gate rejection.
- Define pass/fail thresholds and diagnostics for Phase 9 completion.
- Ensure validation records exact CLI surfaces, generated entries, selected refs/hashes, and Markdown immutability observations.

## 非目标

- Do not replace implementation with documentation-only acceptance.
- Do not count static scans or unit tests as proof of stage-flow behavior.
- Do not require a human to manually inspect every internal projection when CLI/status/doctor can expose the needed evidence.
- Do not create new release/publish actions as part of validation.

## 交付物

- `../phase9.22-spec.md`
- `../phase9.22-plan.md`
- `../phase9.22-tasks.md`
- `../phase9.22-validation.md`
- Phase 9 target-effects and real-validation matrix.

## 验收标准

- Every target effect has at least one executable real validation scenario.
- Validation covers generated slash command entries and canonical CLI commands.
- Validation includes at least one real clean project flow through the active 8-stage topology.
- Validation includes drift/reconciliation scenarios that prove minimal rework instead of full-chain rerun by default.
- Ship readiness can reject docs-complete-but-effect-unproven states.

## 可被下游引用的产物

- Phase 9 target effect matrix.
- Real validation scenario matrix.
- Final Phase 9 completion gate for implementation and release readiness.

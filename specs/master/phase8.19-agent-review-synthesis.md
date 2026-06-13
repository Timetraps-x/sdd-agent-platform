# Phase 8.19 Agent Review Synthesis

## Review inputs

Multiple independent review tracks analyzed:

- `/sdd:tasks` source/docs and contract generation.
- `/sdd:do` source/docs and implementation progression.
- `/sdd:test` source/docs and validation-wave behavior.
- Phase 8.13-8.18 design boundaries.
- Phase numbering and index conventions.

## Synthesis

The core issue is not command availability; it is boundary mismatch:

```text
/sdd:tasks promises rich execution/validation contracts,
but current parser/generator/runtime only partially enforce them.

/sdd:do records implementation evidence,
but workflow readiness still leans on coarse task status and latest run state.

/sdd:test has validation-wave machinery,
but verify.md is not yet a declaration-driven batch plan.
```

## Confirmed direction

- Add Phase 8.19 after 8.18.
- Defer parallel `/sdd:do`.
- Defer full test failure repair.
- Prioritize sequential accumulate implementation and batch validation.
- Keep workflow gate as final authority.
- Keep sync-back diagnostic/recovery/replay only.

## Design constraints

- Agent/team/subagent output remains advisory/evidence only.
- `/sdd:test` must not author or silently refresh `verify.md`.
- validation PASS must not mutate `tasks.md` completed.
- batch/wave validation must map evidence back to task + acceptance ref.
- task implemented, task verified, and ship ready remain distinct states.

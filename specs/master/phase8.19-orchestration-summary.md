# Phase 8.19 Orchestration Summary — /sdd:tasks -> /sdd:do -> /sdd:test

## Target model

```text
/sdd:tasks
  -> freeze task execution contract
  -> separate implementation wave from validation batch
  -> generate verify.md validation plan

/sdd:do
  -> implement one task at a time
  -> record implementation evidence
  -> leave low-risk batchable tasks pending validation
  -> continue next safe task when allowed

/sdd:test
  -> consume tasks.md + verify.md
  -> validate at batch/wave boundary
  -> map shared evidence back to each task/AC
  -> call workflow gate
```

## Key rule

`task implemented` is not the same as `task verified`, and neither one alone is `ship ready`.

## Default low-risk flow

```text
/sdd:tasks
  -> T21/T22/T23 all in validation_batch ui-render-wave-2

/sdd:do task T21
  -> T21 implemented_pending_validation
  -> next: sdd do task T22

/sdd:do task T22
  -> T22 implemented_pending_validation
  -> next: sdd do task T23

/sdd:do task T23
  -> batch ui-render-wave-2 ready_for_validation
  -> next: sdd test wave 2

/sdd:test wave 2
  -> shared evidence
  -> acceptance mapping per task
  -> workflow gate decision
```

## Strict task flow

```text
/sdd:do task T10
  -> T10 implemented_pending_validation
  -> requires_verify_before_next=true
  -> next: sdd test task T10

/sdd:test task T10
  -> validation/gate pass required before dependent implementation proceeds
```

## Boundaries

- `/sdd:tasks` authors contracts.
- `/sdd:do` produces implementation evidence.
- `/sdd:test` validates and calls gates.
- workflow gate decides final pass/block/human-required.
- sync-back remains diagnostic/recovery/replay only.
- repair is deferred.

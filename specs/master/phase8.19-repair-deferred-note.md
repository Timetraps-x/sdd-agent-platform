# Phase 8.19 Deferred Note — Test Failure Repair

## Decision

Test failure repair is intentionally deferred from Phase 8.19.

Phase 8.19 only defines enough state to avoid false completion and to keep failed/blocked validation visible. It does not implement full repair plan generation, repair run routing, repair queues, or automatic natural-language repair execution.

## Why

The immediate workflow pain is that low-risk tasks are forced into per-task validation, causing repeated environment startup and broken momentum. Sequential accumulate `/sdd:do` plus batch/wave `/sdd:test` fixes that without adding high-risk repair automation.

Repair is a separate concern because it needs policy for:

- failure classification;
- lightweight natural-language repair vs scoped repair vs stage rework;
- allowed file boundaries;
- rerun scope;
- repeated failure escalation;
- contract vs implementation vs environment failures.

## Phase 8.19 boundary

Allowed in 8.19:

- validation failed/blocked status visibility;
- evidence mapping to task + acceptance refs;
- deferred repair placeholders in verify/batch failure policy;
- next-action wording that says repair routing is pending or requires explicit user action.

Not allowed in 8.19:

- automatic repair run creation;
- hidden code edits after failed test;
- changing validation contract inside `/sdd:test`;
- applying sync-back as a repair mechanism;
- marking failed tasks completed.

## Follow-up candidate

A later phase can define lightweight repair as:

```text
/sdd:test failed
  -> classify failure
  -> if low-risk bounded implementation failure: natural-language repair entry backed by repair run metadata
  -> /sdd:test rerun failed scope
  -> escalate to /sdd:tasks, /sdd:plan, or /sdd:spec only when contract, design, or requirement is wrong
```

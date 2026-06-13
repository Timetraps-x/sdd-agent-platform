# Phase 8.19 Decision Record

## Decision

Introduce Phase 8.19 for `/sdd:tasks -> /sdd:do -> /sdd:test` orchestration refinement.

The phase adopts sequential accumulate implementation plus batch/wave validation, and explicitly defers parallel implementation and full repair automation.

## Rationale

The current workflow pain comes from forcing validation too frequently and from `verify.md` not yet acting as a real validation plan. Adding parallel implementation now would raise risk before the serial/batch contract is stable.

## Accepted model

```text
/sdd:tasks = contract authoring
/sdd:do = implementation evidence production
/sdd:test = validation evidence + workflow gate
```

## Rejected alternatives

### Make `/sdd:test` infer validation strategy dynamically

Rejected because it would let test rewrite or reinterpret contracts at execution time.

### Require every task to test immediately after do

Rejected because it prevents batch validation, repeatedly starts environments, and blocks low-risk frontend/docs work unnecessarily.

### Add `/sdd:do` parallel execution first

Rejected for now because claims, file leases, merge safety, and shared resource isolation are higher risk than sequential accumulate.

### Implement full repair loop in the same phase

Rejected for now because failure repair requires separate policy for failure classification, bounded repair, rerun scope, escalation, and user interaction.

## Consequences

- Task contract must carry validation timing and grouping.
- Verify contract must carry validation batch/wave plan.
- Runtime must distinguish implementation status from verification status.
- Status/next-intent must recommend continuing safe implementation before batch validation.
- Future repair and parallel phases can build on the clearer state model.

# Phase 9.20 Validation — Accepted Evidence Selection and Gate Authority Unification

## Required validation

Automated checks:

```text
node --test --import tsx packages/core/src/workflow-gate/hard-checks.test.ts
node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
node --test --import tsx packages/core/src/stage-collaboration.test.ts
npm run build
```

Real CLI validation:

- Run do/test once with accepted evidence.
- Run do/test again with a superseding attempt.
- Confirm status/ship/goal-verify consume selected accepted evidence only.
- Confirm stale, rejected, superseded, quarantined, and active-attempt refs are reported but do not pass gates.
- Confirm command success alone remains insufficient when semantic acceptance evidence is missing.

## Result

PASS — Phase 9.20 accepted evidence selection and gate authority unification is implemented and validated on focused runtime-store, workflow-gate, status, CLI status, CLI do/run-inspect, and build surfaces.

Automated validation evidence:

```text
node --test --import tsx packages/core/src/workflow-gate/hard-checks.test.ts
PASS 10/10

node --test --import tsx packages/core/src/workflow-gate/policy.test.ts
PASS 5/5

node --test --import tsx packages/core/src/storage/runtime-store.test.ts
PASS 9/9

node --test --import tsx packages/core/src/workflow-state/resolve.test.ts
PASS 16/16

node --test --import tsx packages/core/src/stage-collaboration.test.ts
PASS 57/57

node --test --import tsx packages/core/src/status/project-status.test.ts
PASS 13/13

node --test --import tsx --test-name-pattern "CLI status" packages/cli/src/commands/cli-regression.test.ts
PASS 3/3

node --test --import tsx --test-name-pattern "CLI do task exposes Phase 6 route and persisted evidence visibility" packages/cli/src/commands/cli-regression.test.ts
PASS 1/1

npm run build
PASS
```

Validated behavior:

- Missing selected evidence and legacy active-payload fallback block workflow gates.
- Partial, active-attempt, rejected, superseded, quarantined, and stale evidence cannot satisfy required gate artifacts.
- Fan-in evidence remains gate input only and cannot satisfy selected evidence requirements.
- Gate decisions cite selected evidence refs and include `sdd-gate-evidence-binding-v1` with selected refs, blocked refs, source, pointer/evidence-set refs, and selection reasons.
- Selection pointer changes create audit activity in the runtime ledger.
- `sdd status` renders `gate_evidence` source/pointer/evidence-set/ignored counts/reasons.
- `sdd run inspect` renders all task evidence payload lifecycle buckets.

Real CLI/LLM scenario note:

- Focused CLI surfaces were validated here. The full repeated do/test real-LLM pollution scenario remains part of Phase 9.22 target-effect validation and must not be claimed complete from this phase alone.

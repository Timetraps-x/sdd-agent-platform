# Phase 9.12 Plan — Truth Alignment Runtime Projection

## Approach

Add truthAlignment as a read model/projection adjacent to full-stage chain diagnostics. It should derive from accepted refs/hashes and not introduce a new stage or Markdown writer.

## Implementation steps

1. Add truthAlignment types/contracts in the stage runtime or stage collaboration boundary.
2. Add a builder that collects accepted declared truth refs and accepted reality refs.
3. Classify missing/stale/blocked structural states in runtime.
4. Register semantic-impact evidence refs when provided by stage-manager/agent-authored artifacts.
5. Expose truthAlignment in project status, compact JSON, and workflow renderer.
6. Add tests for aligned, missing, stale, drift/update-required, and blocked states.

## Constraints

- Runtime must not infer missing semantic truth.
- Runtime must not create or mutate Markdown.
- TruthAlignment must not become a compatibility shim for sync-back.

## Verification

- Focused stage collaboration read-model tests.
- Status compact JSON regression.
- Legacy path absence checks.

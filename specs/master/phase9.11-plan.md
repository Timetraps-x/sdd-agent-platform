# Phase 9.11 Plan — Remove Sync-Back Stage

## Approach

Make the smallest active-topology change first: keep historical sync-back artifacts/readers available for provenance, but remove sync-back from all normal forward routes and public happy paths.

## Implementation steps

1. Update active stage lists in core contracts, risk kernel, stage collaboration chain constants, and runtime handoff helpers.
2. Remove `sync-back close` from normal CLI close stage lists and full-chain active replay lists.
3. Update instructions/help/status renderers so the recommended path is `goal-verify -> truthAlignment -> ship`, not `goal-verify -> sync-back -> ship`.
4. Update tests expecting 9 active stages to expect 8 active stages.
5. Add regression checks that legacy `.sdd/runs/<branch>/evidence/artifacts`, `artifacts/*.md`, and sync-back happy-path semantics are absent from new outputs.

## Constraints

- Do not delete historical Phase 9.8/9.10 docs or validation records.
- Do not implement truthAlignment as a fake sync-back stage.
- Do not make runtime write Markdown.

## Verification

- Focused CLI/status/instruction regressions.
- Stage collaboration full-chain read-model tests.
- Repeated-close Markdown immutability regression after later Phase 9.15 integration.

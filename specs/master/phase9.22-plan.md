# Phase 9.22 Plan — Phase 9 Target Effects and Real Validation Matrix

## Approach

Create a validation matrix that proves Phase 9's intended effects through real CLI/generated-entry usage. Treat tests and static scans as supporting checks, not proof of stage-flow behavior.

## Steps

1. Define measurable target effects and pass thresholds.
2. Map each target effect to a real CLI/generated-entry scenario.
3. Prepare clean temp project validation procedure.
4. Author real LLM-style semantic docs and stage evidence under `specs/<branch>/` and `runs/<branch>/<stage>/`.
5. Drive happy path, stage binding, re-decision, reconciliation, partial rerun, stale evidence, and ship rejection scenarios.
6. Record CLI output snippets, selected refs/hashes, status/doctor explanations, and Markdown hash diffs.
7. Summarize gaps that block Phase 9 completion.

## Constraints

- Do not publish, push, tag, or create external release state.
- Do not count direct internal imports as real validation.
- Do not claim completion if a target effect is unproven.

# Phase 9.15 Plan — Eight-Stage Real LLM Validation

## Approach

Run the real interface, not internal helpers. The validation evidence must show LLM-authored Markdown inputs, CLI close outputs, SQLite projection summaries, and Markdown immutability.

## Validation steps

1. Create a clean temp SDD project.
2. Have LLM/stage-manager author required canonical docs and `runs/<branch>/<stage>/*.md` evidence for each active stage.
3. Run:

```text
sdd spec close --branch master --compact-json
sdd plan close --branch master --compact-json
sdd tasks close --branch master --compact-json
sdd verifies close --branch master --compact-json
sdd do task <task_id> --branch master --compact-json
sdd test close --branch master --compact-json
sdd goal-verify close --branch master --compact-json
sdd ship close --branch master --compact-json
```

4. Snapshot Markdown paths/hashes before and after repeated close.
5. Run status/instruction scans for old path and sync-back happy-path absence.
6. Record automated checks and real LLM observations in `phase9.15-validation.md`.

## Constraints

- Do not count mock/static/unit-only checks as final validation.
- Do not let runtime write Markdown.
- Do not use sync-back in the active chain.

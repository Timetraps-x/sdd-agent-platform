# Phase 9.15 Spec — Eight-Stage Real LLM Validation

## Goal

Validate the active Phase 9 topology end-to-end with real LLM/stage-manager authored evidence, not mock/static validation.

Active chain:

```text
spec -> plan -> tasks -> verifies -> do -> test -> goal-verify -> ship
```

## Requirements

- Use a clean temp project so historical runtime state cannot mask behavior.
- LLM/stage-manager must author canonical docs and stage evidence Markdown.
- Runtime close commands must be invoked through the CLI surface.
- Every active stage must register a validated StageCollaborationContract projection.
- Full-chain summary/status must derive from SQLite projections plus refs/hashes.
- Repeated close must not create or mutate Markdown.
- New happy-path outputs must not contain sync-back stage semantics or legacy `.sdd/runs/<branch>/evidence/artifacts` / generic `artifacts/*.md` semantics.

## Out of scope

- Mock fixtures as final evidence.
- Direct internal imports as final runtime validation.
- Reviving the 9-stage active chain.

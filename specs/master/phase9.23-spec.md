# Phase 9.23 Spec — Runtime Surface Cleanup and Authority Reset

## Goal

Remove polluted active surfaces before implementing the control-plane refactor.

## Scope

- Eliminate `sync-back` from active/legacy diagnostic routes in new happy paths.
- Eliminate old `artifacts/*.md` and `.sdd/runs/<branch>/evidence/artifacts` semantics from new do/test entries.
- Preserve historical phase records only as superseded baseline.
- State that runtime registers/hashes/projects submitted `.md`, but never writes `.md`.

## Non-goals

- No code implementation in the document-first pass.
- No compatibility command for sync-back.
- No deletion of historical validation records.

## Acceptance criteria

- AC-1: Cleanup scope covers CLI help/errors, status, instructions, generated slash commands, skills, README/user guide paths, and doctor/status diagnostics.
- AC-2: New docs do not route users or agents to sync-back inspect/apply/replay/recover/close.
- AC-3: New docs do not use old artifact flags as do/test happy-path evidence.

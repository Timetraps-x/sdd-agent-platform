# Phase 9.15 Tasks — Eight-Stage Real LLM Validation

## PHASE9.15-1 — Prepare clean validation project

### Acceptance

- Validation path is recorded.
- No historical `.sdd/runtime.sqlite` or run evidence can mask behavior.

## PHASE9.15-2 — Run real LLM stage evidence flow

### Acceptance

- LLM/stage-manager authors canonical docs and role-separated `runs/<branch>/<stage>/*.md` evidence.
- Every active stage has a validated collaboration contract.

## PHASE9.15-3 — Execute active CLI close chain

### Acceptance

- The 8-stage command sequence reaches `ship_ready`.
- No `sdd sync-back close` command is used.

## PHASE9.15-4 — Verify Markdown immutability

### Acceptance

- Repeated close changes no Markdown paths or hashes.
- SQLite projection/event changes are allowed.

## PHASE9.15-5 — Verify legacy semantic absence

### Acceptance

- Outputs do not expose `.sdd/runs/<branch>/evidence/artifacts`, generic `artifacts/*.md`, or sync-back happy-path semantics.

# Phase 9.11 Tasks — Remove Sync-Back Stage

## PHASE9.11-1 — Update active stage topology

### Acceptance

- Active stage arrays/read models contain 8 stages and exclude `sync-back`.
- Historical Phase 9.8/9.10 docs still identify sync-back as baseline-only.

## PHASE9.11-2 — Update CLI and instruction happy paths

### Acceptance

- `sdd sync-back close` is not presented as a normal next command.
- `sdd status`, `sdd instructions * --json`, slash command projections, and help do not route active work through sync-back.

## PHASE9.11-3 — Update goal-verify and ship inputs

### Acceptance

- Goal-verify active output feeds truthAlignment/ship gate input.
- Ship no longer requires sync-back handoff in active path.

## PHASE9.11-4 — Add regressions

### Acceptance

- Tests assert 8 active stages.
- Tests assert no legacy artifact path semantics or sync-back happy-path output in new entrypoints.

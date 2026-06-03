# Phase 9.20 Tasks — Accepted Evidence Selection and Gate Authority Unification

## PHASE9.20-1 — Audit evidence consumers

### Acceptance

- Gates and downstream stages that read evidence are listed.
- Any directory scan/latest-file behavior is marked for replacement.

## PHASE9.20-2 — Define accepted evidence set lifecycle

### Acceptance

- Candidate, accepted, partial, superseded, rejected, quarantined, stale, and active-attempt statuses are represented.
- Selection pointer switches create audit events.

## PHASE9.20-3 — Bind gates to accepted evidence

### Acceptance

- Gate decisions cite selected evidence refs and hashes.
- Missing selected evidence blocks the gate.
- Rejected/superseded/quarantined/stale evidence cannot satisfy downstream gates.

## PHASE9.20-4 — Validate pollution prevention

### Acceptance

- Repeated do/test attempts preserve old evidence but downstream gates consume only selected active evidence.
- Status explains ignored evidence and selection reasons.

## Completion evidence

- PHASE9.20-1 completed: evidence consumers now route gate packets through `resolveRuntimeSelectedEvidence`; default fallback is explicitly labeled `legacy_active_payloads` and is non-authoritative for gate PASS.
- PHASE9.20-2 completed: runtime payload/evidence statuses include candidate, accepted, partial, superseded, rejected, quarantined, stale, and active-attempt classes; selection pointer switches write audit activity.
- PHASE9.20-3 completed: workflow gate hard checks require selected/candidate consumable evidence, reject missing selection and non-consumable statuses, and prevent fan-in refs from satisfying required selected evidence.
- PHASE9.20-4 completed for automated/CLI surfaces: gate decisions carry `sdd-gate-evidence-binding-v1`, status renders `gate_evidence` source/pointer/evidence-set/ignored counts/reasons, and run inspect renders all payload lifecycle buckets.
- Full real LLM repeated do/test pollution scenarios remain scheduled under Phase 9.22 validation matrix rather than claimed from focused tests.

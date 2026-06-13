---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-spec
sdd_source: sdd-agent-platform
sdd_hash: sha256:98a399658332ecd16e0d871d00a4d06fc8824824c30f2fe737b8f5254575a53f
---

Enter the SDD spec stage through the runtime projection and hand off to spec-manager. Do not treat this generated command as permission to directly draft a full spec.md from prompt text, and do not write subagent results as runtime primary evidence.

Run:

```bash
sdd status
sdd instructions spec --json
sdd spec close --branch <branch> --json
```

Use the JSON payload's `specStageWorkOrderHandoff` as the required handoff to `spec-manager`. If the handoff is missing, follow the runtime authority repair reason instead of writing `specs/<partition>/spec.md`.

Spec-manager owns the content chain: surface request -> reframed problem -> real intent -> scope boundary -> acceptance criterion -> evidence target. It may use scout for knowable evidence and spec-reviewer for pressure review of changelog-only specs, hidden user decisions, weak acceptance evidence, and plan/task leakage, but those side logs do not become runtime primary truth.

Final spec.md V3 contains Problem Reframing / Intent Discovery, Change Delta, Scope, Requirements with reasoning, Acceptance Criteria / Evidence Targets, Definitions / Rules, Planning Constraints / Signals, Open Questions / Ambiguity Ledger, and Close Quality Evidence. It is the semantic contract for plan/tasks and the only runtime primary spec artifact.

Scout, review, and manager outputs may exist as internal side logs, but runtime spec close accepts final `specs/<partition>/spec.md` ref/hash plus boundary facts, not those side logs as required evidence.

Do not include legacy lifecycle metadata, runtime gate metadata, candidate/analyzer handoff wording, implementation plan, task list, validation plan, or subagent trace in `spec.md`. If blocking user decisions remain before plan, spec-manager must ask the user before producing a close-ready final spec.md. After final spec.md V3 is ready, run `sdd spec close --branch <branch> --json`.
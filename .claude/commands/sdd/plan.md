---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-plan
sdd_source: sdd-agent-platform
sdd_hash: sha256:29bf10e0a226ee551655a76b18033caa200dfd8e0e3a98cb0022e2280002f79a
---

Enter the plan stage through projection-backed PlanStageWorkOrderHandoff. Plan-manager produces final `specs/<branch>/plan.md` V3 as an AI-ready Technical Design / Detailed Design artifact for tasks.

Run:

```bash
sdd status
sdd instructions plan --json
sdd plan close --branch <branch> --json
```

Use the JSON payload's `planStageWorkOrderHandoff` as the required handoff to `plan-manager`. If the handoff is missing, follow the runtime authority repair reason instead of planning from latest `specs/<partition>/spec.md`.

Plan-manager owns technical design synthesis through the chain: code/data fact -> design implication -> technical decision -> risk control -> validation scenario. It verifies the accepted spec ref/hash, builds a concrete implementation map, resolves scout gaps, defines interface/API/schema mappings, state/data/failure/rollback model, risk controls, scenario validation matrix, and task-stage constraints.

Use `plan-scout` only as bounded evidence-to-plan input when code/data/domain facts are missing. Use `plan-review-agent` to detect `TOO_THIN_FOR_TASKS`, `DENSE_BUT_SHALLOW`, vague mappings, missing risk controls, weak validation hooks, and task-list leakage. Side logs are never runtime primary truth.

Final plan.md V3 should contain Upstream Spec Trace, Planning Problem / Strategy Framing, Current Implementation Map, Target Design Overview, Change Topology / Responsibility Boundaries, Interface / API / Schema Design, State / Data / Concurrency Design, Key Design Decisions, Alternatives Considered, Risk Controls, Validation Strategy, Rollout / Rollback / Compatibility, Task-stage Constraints, Open Questions / User Decisions, and Plan Close Quality Evidence.

Plan side logs and professional agent findings may exist as optional internal audit material, but runtime plan close accepts final `specs/<branch>/plan.md` ref/hash plus boundary facts, not .sdd/runs side logs as required evidence. Tasks-stage must consume accepted spec and accepted plan refs/hashes only.

Do not include task graph, task units, task decomposition, code diff, validation results, runtime gate metadata, candidate/analyzer wording, or subagent trace in `plan.md`. Do not let runtime author, repair, normalize, or migrate Markdown. If blocking design decisions remain before tasks, ask the user before producing a close-ready final plan.md.
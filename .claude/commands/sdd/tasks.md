---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-tasks
sdd_source: sdd-agent-platform
sdd_hash: sha256:a32bb0c34fab342ab495bc301079d329de23ce45da97e040cd019411b4a268bc
---

Enter the tasks stage through projection-backed TasksStageWorkOrderHandoff. Tasks-manager produces final `specs/<branch>/tasks.md` V2 as AI-ready Implementation Tickets / Execution Playbook for `/sdd:execute`, not as a thin parser contract or backlog.

Run:

```bash
sdd status
sdd instructions tasks --json
sdd tasks format
sdd tasks close --branch <branch> --json
```

Use the JSON payload's `tasksStageWorkOrderHandoff` as the required handoff to `tasks-manager`. If the handoff is missing, follow the runtime authority repair reason instead of slicing from latest spec.md or plan.md.

Workflow:

1. Verify opened `specs/<partition>/spec.md` and `specs/<partition>/plan.md` content hashes match `tasksStageWorkOrderHandoff.acceptedSpecRef` and `acceptedPlanRef`.
2. Build coverage across requirements, acceptance criteria, plan decisions, risks, and non-goals.
3. Write or refine `specs/<branch>/tasks.md` using the chain: plan decision -> work-unit boundary -> dependency / rollback rationale -> completion evidence -> failure route.
4. Use `task-slicer` when rollback unit, dependency unlock, validation closure, shared writable ownership, or parallelism safety is unclear.
5. Use `task-review-agent` to detect `TOO_THIN_FOR_EXECUTE`, `CHECKLIST_TASKS`, `SCHEMA_FIRST_TASKS`, `BOUNDARY_CONFLICT`, `VALIDATION_INSUFFICIENT`, scope expansion, missing expected results, and missing failure routes.
6. Each task must include readable work-unit context, upstream trace, allowed and forbidden modification boundaries, rollback unit, dependency rationale, completion evidence, validation expected result, and failure route; `sdd-task` metadata supports routing but cannot replace task substance.
7. Run `sdd tasks close --branch <branch> --json`; accepted tasks ref/hash is handed off to execute and materialized into a minimal task routing/read model.

Do not implement code, run validation commands, silently advance to execute, expose removed verification routes as public lifecycle stages, write candidate/analyzer wording or obligation/projection payloads into tasks.md, or let runtime author Markdown.
---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-tasks
sdd_source: sdd-agent-platform
sdd_hash: sha256:415e76c314bd188f0b502e191fb848742509430020aaba8b8516611820e2515b
---

Use this generated command as the user-visible bundle for the `tasks -> verifies` runtime stages. First refine specs/<branch>/tasks.md and .sdd/runs/<branch>/tasks/*.md as agent-authored tasks-stage evidence, then continue to verifies through this bundle only after runtime/status targets that internal stage.

Run:

```bash
sdd status
sdd instructions tasks --json
sdd tasks format
sdd tasks close --branch <branch> --json
sdd tasks close --branch <branch> --target verifies --json
```

Workflow:

1. Write or refine `specs/<branch>/tasks.md` from the approved spec and plan. Include Delivery Map, implementation waves, validation batches/waves, review gate declarations, task blocks with acceptance_refs and plan_refs, affected_files, change_surface, implementation_wave, validation_batch, validation_timing, requires_verify_before_next, validation, risk, agent_fit, allowed_agents, required_artifacts, verification_availability, autonomy, plus companion sections for Boundary, Acceptance, Definition of Done, Evidence Expectations, and Implementation Notes.
2. Have task-planner/reviewer/tasks-manager author `.sdd/runs/<branch>/tasks/*.md` evidence, including `tasks-collaboration-contract-vN.md`, before `sdd tasks close`. Keep metadata inside the ```sdd-task fenced block and companion sections outside it.
3. Run `sdd tasks close --branch <branch> --json`; runtime validates refs/frontmatter/contracts, computes hashes, and writes only SQLite.
4. If the fresh runtime handoff targets `verifies` inside this same bundle, have verification-designer/reviewer/verifies-manager author `specs/<branch>/verify.md` plus `.sdd/runs/<branch>/verifies/*.md` evidence, including `verifies-collaboration-contract-vN.md`.
5. Run `sdd tasks close --branch <branch> --target verifies --json`; runtime validates verifies-stage refs/contracts and returns the next legal route.

Do not implement code, run validation commands, silently advance to do, or let runtime author Markdown.
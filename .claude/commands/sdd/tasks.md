---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-tasks
sdd_source: sdd-agent-platform
sdd_hash: sha256:69dcc6a1bc0fbfa3332aeb1dec1985d37259cd505bc76ae3cf50f0899196c68f
---

Refine the existing SDD tasks stage outputs as executable task and verification contracts, not a plain TODO list or project-management backlog. Include based_on_plan_hash from status so later plan/spec revisions can mark these contracts stale. Agent visibility: task-planner writes tasks.md; task-quality, dependency/parallelization, validation-strategy, verification-designer, and verification-reviewer roles may participate before contracts freeze.

Run:

```bash
sdd instructions tasks --json
sdd tasks format
```

Then write or refine `specs/<branch>/tasks.md` from the approved spec and plan, and ensure `specs/<branch>/verify.md` is created or refreshed by the verification-designer after the task contract is stable. Include Delivery Map, implementation waves, validation batches/waves, review gate declarations, task blocks with acceptance_refs and plan_refs, affected_files, change_surface, implementation_wave, validation_batch, validation_timing, requires_verify_before_next, validation, risk, agent_fit, allowed_agents, required_artifacts, verification_availability, autonomy, plus companion sections for Boundary, Acceptance, Definition of Done, Evidence Expectations, and Implementation Notes.

Keep metadata inside the ```sdd-task fenced block and companion sections outside it. Use `validation_timing: task_end` and `requires_verify_before_next: true` for strict/high-risk tasks; use `batch_end` or `wave_end` with `validation_batch` only when sequential accumulation is safe. Frontend-only tasks must not declare Maven/Gradle backend build validation. Stop before `sdd do task` when task boundary, acceptance refs, plan refs, evidence requirements, validation batches/waves, or verify contract expectations are unclear.

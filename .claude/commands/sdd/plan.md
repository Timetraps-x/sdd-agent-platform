---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-plan
sdd_source: sdd-agent-platform
sdd_hash: sha256:5027f281a286915077069306188a43a99c4d16d342082e700eaa681b6b3c8bac
---

Refine specs/<branch>/plan.md and .sdd/runs/<branch>/plan/*.md as agent-authored plan-stage evidence. Runtime close validates refs/contracts, computes hashes, and records handoff state into .sdd/runtime.sqlite; it must not create or modify Markdown.

Run:

```bash
sdd instructions plan --json
sdd plan close --branch <branch> --json
```

Then write or refine `specs/<branch>/plan.md` as the technical bridge from approved spec to task-ready execution. Have planner/reviewer/plan-manager author `.sdd/runs/<branch>/plan/*.md` evidence, including `plan-collaboration-contract-vN.md`, before close.

Use PlantUML fences for diagrams when useful: component diagrams for impact surface, sequence/activity diagrams for workflows and concurrency, state diagrams for state-machine risk, and deployment/data diagrams when release or data topology matters. Stop before tasks when the technical solution is incomplete or has unresolved design gaps.

Do not let runtime author, repair, normalize, or migrate Markdown.
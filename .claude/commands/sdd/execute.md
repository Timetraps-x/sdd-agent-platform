---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-execute
sdd_source: sdd-agent-platform
sdd_hash: sha256:90683a1e88be5a5620f3d33ea86ff9f3166dcf5e011f0b73fb71cea534d7b218
---

Use this generated command for the public /sdd:execute stage. Execute consumes the accepted tasks.md ref/hash plus TaskUnitProjection/ExecutionLaneProjection as its primary input, then coordinates implementation and validation boards. It may read spec.md and plan.md only as shallow constraints for ambiguity, acceptance mapping, and goal validation; it must not reread them to invent task semantics.

Run:

```bash
sdd status
sdd instructions execute --json
sdd execute --branch <branch> --json
```

Workflow:

1. Confirm status routes to execute or that the active public stage is execute.
2. Use the accepted tasks -> execute handoff and task projections as the source of task truth; inspect the selected task boundary before implementation.
3. Route implementation, review, and debug work through the implementation board; route validation, checkpoint, evidence-judgment, and goal-validation work through the validation board.
4. Load agent-team capability only for ready task routes from agentRouting; defer blocked tasks until dependencies clear and invalid tasks until contract repair.
5. Keep implementation, review, validation, checkpoint, and evidence-judgment inside /sdd:execute; execute closure is sdd execute close --branch <branch> --json.
6. Optional execute side evidence may be registered through runtime commands, but execute close validates accepted tasks ref/hash and projections rather than fixed Markdown evidence files.
7. Report implementation and validation board state as execute lane state, not as separate public lifecycle stages.

Do not treat /sdd:cmd, CLI help, or this generated entry as a stage agent command menu; AgentAssignment.allowedCommands must come from runtime CommandObligation.
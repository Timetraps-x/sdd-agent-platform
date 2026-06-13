---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-doctor
sdd_source: sdd-agent-platform
sdd_hash: sha256:3e9a082ef91108befe5ea00500d1414dca45f30c51ccb0fdb991d168554530d3
---

Check project config, scoped run evidence, generated AI entry drift, and use sdd doctor fast|deep|recover for explicit diagnostic scope.

Run:

```bash
sdd instructions doctor --json
```

Read projectionRender.nextAction plus projectionRender.requiredCommands[].command/effectKind/status from the returned CLI/core instruction payload. Do not treat allowedCommands as a free-choice stage agent menu, and do not use diagnostic-only commands as the happy path.

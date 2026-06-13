---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: skill
sdd_artifact_id: sdd
sdd_source: sdd-agent-platform
sdd_hash: sha256:e767d82219abd8041f2843ea31b6a1b93b749504c651dbee360bf1469b6fc40e
---

# SDD Platform

Use the local or globally installed `sdd` CLI as the source of truth for this repository's SDD workflow. This skill is the manual `/sdd` root intent router; do not treat this generated file as the workflow brain.

1. Accept the user's natural-language intent, then run `sdd status` first and report only workflow state, blocker/current task, and the recommended next command; do not paste or restate full status unless asked.
2. Run `sdd instructions overview --json` only when the next action is unclear or you need the full dynamic command contract.
3. Dynamic routing comes from CLI/core output, not this skill text; follow the recommended next command before choosing a projected command bundle (`spec`, `plan`, `tasks`, `execute`, `ship`, or `doctor`). The fixed public lifecycle is `/sdd:spec -> /sdd:plan -> /sdd:tasks -> /sdd:execute -> /sdd:ship`.
4. If the intent is still ambiguous after status, ask one clarifying question before spec/plan/tasks/execute/ship work.
5. Treat risk, domain, collaboration, and validation depth as signals inside the fixed lifecycle stages; do not expose removed lifecycle-decision commands as public happy-path commands.
6. If status reports workflow_status=not_started, start the spec stage for the resolved Git branch partition; do not use `sdd init` as the workflow branch entry.
7. If status points to gaps, drift, or doctor/update work, handle that maintenance action before execute/ship.
8. If status recommends a task, run `sdd tasks inspect <task_id>` and use the task Boundary and Acceptance before starting `/sdd:execute`.
9. If status recommends implementation or validation lane work, report it as /sdd:execute lane work instead of exposing removed implementation or validation surfaces as public lifecycle stages.
10. If status exposes projection drift, run `sdd doctor` and follow diagnostic/recovery guidance before resuming the ordinary happy path.
11. If the user asks to release or go online, run `sdd ship close --branch <branch> --json` for local readiness first; do not publish, push, tag, or create external release state without explicit confirmation.

Refresh this managed skill with `sdd update` when drift is reported.

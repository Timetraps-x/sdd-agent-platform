---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: skill
sdd_artifact_id: sdd
sdd_source: sdd-agent-platform
sdd_hash: sha256:9ab298de0771beb92f0aa93bbb6a9632f55929c0bba08828d13e3c7049cb3a84
---

# SDD Platform

Use the local or globally installed `sdd` CLI as the source of truth for this repository's SDD workflow. This skill is the manual `/sdd` root intent router; do not treat this generated file as the workflow brain.

1. Accept the user's natural-language intent, then run `sdd status` first and report only workflow state, blocker/current task, and the recommended next command; do not paste or restate full status unless asked.
2. Run `sdd instructions overview --json` only when the next action is unclear or you need the full dynamic command contract.
3. Dynamic routing comes from CLI/core output, not this skill text; follow the recommended next command before choosing a projected command bundle (`spec`, `plan`, `tasks`, `do`, `test`, `ship`, or `doctor`). The `tasks` bundle covers `tasks -> verifies`; the `test` bundle covers `test -> goal-verify`.
4. If the intent is still ambiguous after status, ask one clarifying question before spec/plan/do/test/ship work.
5. For risky requests that mention state-machine, concurrency, database, SQL, security, API/schema, CI/build, or external unknowns, run `sdd lifecycle decide --from-text <text>` before spec/plan work.
6. If status reports workflow_status=not_started, start the spec stage for the resolved Git branch partition; do not use `sdd init` as the workflow branch entry.
7. If status points to gaps, drift, or doctor/update work, handle that maintenance action before do/test/ship.
8. If status recommends a task, run `sdd tasks inspect <task_id>` and use the task Boundary and Acceptance before starting `do`.
9. If status recommends do, tasks, or test, follow the corresponding projected command bundle or its canonical CLI command instead of inferring completion from chat.
10. If status exposes projection drift, run `sdd doctor` and follow diagnostic/recovery guidance before resuming the ordinary happy path.
11. If the user asks to release or go online, run `sdd ship close --branch <branch> --json` for local readiness first; do not publish, push, tag, or create external release state without explicit confirmation.

Refresh this managed skill with `sdd update` when drift is reported.

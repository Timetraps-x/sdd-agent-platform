---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-sync-back
sdd_source: sdd-agent-platform
sdd_hash: sha256:42fe8d9676e5f8409c7472f026993a311f2b17758208a2c1599be44fcfa15e89
---

Inspect or replay legacy task completion write-back state for diagnostic, recovery, or compatibility use. Sync-back is a low-level projection repair command, not an ordinary happy-path workflow stage.

Run:

```bash
sdd status
sdd instructions sync-back --json
sdd sync-back inspect --branch <branch> --task <task_id>
```

Diagnostic workflow:

1. Resolve exactly one task id and workflow partition from an explicit recovery request, old run replay, CI inspection, or doctor/status diagnostic. Stop and ask if either is ambiguous.
2. Run `sdd sync-back inspect --branch <branch> --task <task_id>` before any apply; pass `<run_id>` only for replay, CI, or old-run inspection.
3. Report what apply would write: target tasks file, task id, markdown status transition, proposal path, evidence artifacts, apply_policy, and policy reasons.
4. If inspect reports `status=ready` and `apply_policy=direct`, run `sdd sync-back apply --branch <branch> --task <task_id>` only for explicit recovery/replay.
5. If inspect reports approval_required=true, ask for explicit human confirmation and only then run `sdd sync-back apply --branch <branch> --task <task_id> --approved`.
6. Explain that default apply writes only tasks.md for the target task, appends the sync-back implementation note, marks run sync_back applied, and rebuilds the local run index; `--refresh-verify` is an explicit recovery option after reviewed task-contract changes.

Do not apply without inspect, do not use `--approved` without human confirmation, do not change source files during sync-back, and do not recommend sync-back after normal `/sdd:test` PASS.

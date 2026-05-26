---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-test
sdd_source: sdd-agent-platform
sdd_hash: sha256:2739e774a6f23f820c25a99a64c278900522b8be083a24d3e042a3a7f82ec8d0
---

Execute validation from the frozen tasks.md + verify.md contract, capture command output, evaluate acceptance evidence coverage, and return one unified test or validation-wave judgment.

Run:

```bash
sdd status
sdd instructions test --json
# sdd test consumes the current verify.md contract and blocks if it is missing or stale; do not generate verify.md here.
sdd test task <task_id> --branch <branch>
sdd test batch <batch_id> --branch <branch>
sdd test wave --branch <branch> --wave <n>
```

Workflow:

1. Confirm `verify.md` exists and is current for the selected branch; if it is missing or stale, return to `/sdd:tasks` or use explicit `sdd verifies write` recovery before testing.
2. Use `sdd test task <task_id>` for strict or task_end tasks, or for deliberate narrowed overrides with `--command`, `--run`, `--command-json`, `--command-file`, or passthrough argv.
3. For batch_end or wave_end tasks, use the verify-declared `sdd test batch <batch_id>` or `sdd test wave` boundary so accumulated implementation evidence is judged together; default `sdd test task` routes batch_end tasks to their batch and wave_end tasks to their wave boundary.
4. Treat generated command logs, test index, validator artifact, acceptance maps, and workflow gate decisions as runtime evidence references, not as workflow documents.
5. If validation returns PASS, proceed to a decision card if policy requires one, otherwise run `sdd ship --branch <branch> --dry-run`; if it returns FAIL or BLOCKED, fix the reported command or evidence gaps and rerun the same test boundary.

Do not auto-fix failures, author or refresh `verify.md`, mutate `tasks.md`, apply sync-back, commit, publish, or treat command success alone as semantic PASS.

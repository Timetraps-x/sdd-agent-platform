---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-test
sdd_source: sdd-agent-platform
sdd_hash: sha256:fc056aca18c43744bf43074bd5e773d4f44285382e0ed0ff72f988ad343ed31b
---

Use this generated command as the user-visible bundle for the `test -> goal-verify` runtime stages. Bind validation intent to an accepted verify.md validation unit, execute that unit, capture structured validation result plus diagnostics only when needed, have test-stage agents author .sdd/runs/<branch>/test/*.md primary evidence, then continue to goal verification through this bundle only after runtime/status targets that internal stage.

Run:

```bash
sdd status
sdd instructions test --json
sdd test <validation_unit_id-or-validation_text> --branch <branch>
sdd test close --branch <branch> --json
sdd test close --branch <branch> --target goal-verify --json
```

Workflow:

1. Confirm accepted `verify.md` exists for the selected branch; if missing or stale, return to verifies through the tasks bundle.
2. Use `sdd test <validation_unit_id-or-validation_text> --branch <branch>` as the normal entry; task id, validation batch id, and accepted task title/text are equivalent only when they bind to one verify.md validation unit.
3. Use `sdd test task|batch|wave` only for explicit low-level diagnostics, replay, or narrowed override flags such as `--command`, `--run`, `--command-json`, `--command-file`, or passthrough argv.
4. Have test-runner/reviewer/test-manager author `.sdd/runs/<branch>/test/*.md` evidence, including `test-collaboration-contract-vN.md`; PASS command output should not create log artifacts unless the validation contract explicitly needs stdout/stderr as primary evidence.
5. Run `sdd test close --branch <branch> --json`; runtime validates refs/frontmatter/contracts, computes hashes, and writes only SQLite.
6. If the fresh runtime handoff targets `goal-verify` inside this same bundle, have goal-verifier/reviewer author `.sdd/runs/<branch>/goal-verify/*.md` evidence, then run `sdd test close --branch <branch> --target goal-verify --json` so runtime records truthAlignment before ship readiness.

Do not auto-fix failures, author or refresh `verify.md`, mutate `tasks.md`, commit, publish, or treat command success alone as semantic PASS.
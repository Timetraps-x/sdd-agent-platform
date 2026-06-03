---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-do
sdd_source: sdd-agent-platform
sdd_hash: sha256:661844bc0d218cb4f03eec294fbd922896b8f610bbe39c5e23dc822de210b5b5
---

Semantically bind /sdd:do or sdd do task input to one accepted task boundary, then run do-stage collaboration: implementer/reviewer/do-manager write .sdd/runs/<branch>/do/*.md evidence and runtime reconciles gate truth into SQLite.

Run:

```bash
sdd status
sdd instructions do --json
sdd tasks inspect <bound_task_id>
```

Workflow:

Use CLI/core output as the source of truth. Task id and accepted task title/text are equivalent when they bind to the same accepted task boundary. Agent evidence flow: implementer edits only inside the bound task boundary and writes `.sdd/runs/<branch>/do/implementation-vN.md`; code-reviewer writes `.sdd/runs/<branch>/do/code-review-vN.md`; do-manager writes `.sdd/runs/<branch>/do/do-manager-vN.md` as a closure request. Runtime reads these Markdown refs/hashes/frontmatter, validates the gate, and writes only SQLite projections/run state. This command entry does not authorize autonomous background execution.


1. Run `sdd status`, then let CLI/core bind the user request or recommended next command to exactly one accepted task boundary. Stop if binding is ambiguous, missing, stale, or boundary-expanding.
2. Run `sdd instructions do --json` and `sdd tasks inspect <bound_task_id>`; restate only the bound task Boundary, blocking gaps, and validation commands.
3. Work only inside the selected task boundary; do not expand scope without a checkpoint.
4. Implement within affected_files and capture changed file refs/hashes in `.sdd/runs/<branch>/do/implementation-vN.md` frontmatter.
5. Have code-reviewer write `.sdd/runs/<branch>/do/code-review-vN.md` against the implementation evidence hash, whether approved or blocked.
6. Have do-manager write `.sdd/runs/<branch>/do/do-manager-vN.md` as a closure request that references the reviewed implementation and review hash.
7. Run `sdd do task <task_id-or-task-text> --branch <branch>`; runtime must read `.sdd/runs/<branch>/do/*.md`, validate frontmatter/hash/review/manager closure, and write only SQLite projections/run state.
8. Report the run id, status, binding target, blocking gaps, accepted evidence refs, and next gate. If completed, proceed to `sdd test <validation_unit_id-or-validation_text> --branch <branch>` for verification.

Do not create worktrees, auto commit, mark missing evidence as PASS, or let runtime author Markdown artifacts.

---
sdd_managed: true
sdd_contract: sdd-ai-entry-v1
sdd_version: "0.3.0"
sdd_tool: claude-code
sdd_artifact_kind: command
sdd_artifact_id: sdd-ship
sdd_source: sdd-agent-platform
sdd_hash: sha256:e58f1bf3b75a263d39d5d528b55c2c3af9edf06c387039712e7804d5bb22a861
---

Close ship readiness through agent-authored .sdd/runs/<branch>/ship/*.md evidence. Optional specs/<branch>/release.md is ship-agent authored, not runtime-authored.

Run:

```bash
sdd status
sdd instructions ship --json
sdd ship close --branch <branch> --json
```

Workflow:

1. Resolve the target branch/partition from `sdd status` or the user's explicit branch.
2. Confirm execute has accepted implementation, validation, checkpoint, and evidence-judgment evidence for the branch.
3. Have ship-manager/release agent author `.sdd/runs/<branch>/ship/*.md` evidence, including `ship-collaboration-contract-vN.md`; write `specs/<branch>/release.md` only as an explicit ship-agent artifact if needed.
4. Run `sdd ship close --branch <branch> --json`; runtime validates readiness refs/contracts/truthAlignment and writes only `.sdd/runtime.sqlite`.
5. Run generated-entry drift, current-run health, typecheck, test, build, and package dry-run gates when preparing a real package release.
6. Stop before publish, push, tag, deploy, or external release creation unless the user explicitly approves that separate action.

Do not skip failed gates, do not treat historical doctor debt as a release blocker unless it affects current evidence, and do not let runtime author release Markdown.
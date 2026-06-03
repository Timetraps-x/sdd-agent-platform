# Phase 9.32 Validation — Risk Lifecycle Graph and Active Runtime Contract P0

## Validation intent

This validation file records the checks required before Phase 9.32 can be marked complete. It must be updated with real command output and stage-flow evidence after implementation.

## Required checks

| Check | Required evidence | Status |
|---|---|---|
| Graph template contract | Unit or contract tests proving `direct`, `compact`, `full`, `research`, and `blocked` templates declare nodes/edges/states/handoffs/artifacts | pending |
| Graph bundle completeness | CLI/runtime tests proving lifecycle writer paths persist decision, graph instance, route, stage work orders, evidence selection, and diagnostics together | pending |
| Graph progression | Stage-close or accepted handoff tests proving the active current node advances or is recomputed before status recommends the next stage | pending |
| Missing graph fallback | Status/instructions/router/close tests proving missing graph prevents side effects and recommends lifecycle repair only | pending |
| Compact skipped plan | Test proving `plan.md` missing is not blocking when active graph skips plan | pending |
| Full required plan | Test proving full graph with missing `plan.md` recommends `/sdd:plan`, not `/sdd:tasks gaps` | pending |
| Work order visibility | JSON snapshot/contract tests proving workOrderId, schemas, refs, hashes, output kinds, agents/materials, and closure command are exposed before authoring | pending |
| Preflight-first do | Test proving missing verifies->do handoff blocks before normal do evidence/run creation | pending |
| Preventable blocker reduction | Real/generated flow proving normal `/sdd`/stage-close progression reaches the next legal stage without needing fallback redirect for ordinary graph/work-order gaps | pending |
| Evidence gate authority | Tests proving raw latest, candidate fallback, derived, diagnostic, stale, rejected, superseded, quarantined, and legacy refs cannot satisfy primary gates | pending |
| Doctor recovery | Doctor test proving lifecycle/work-order blockers report owner, expected/actual, repair command, and no bare unscoped run create | pending |
| Instruction alignment | Generated command/instruction tests proving preflight/work-order comes before authoring steps and branch-scoped canonical commands are emitted | pending |
| Hash/schema visibility | Tests proving canonical hash comparison and schema exposure prevent hidden filename/case/schema mismatch loops | pending |
| Real stage flow | Real generated-entry or LLM-style stage flow covering spec -> legal next -> work order -> evidence -> close with fallback used only for intentionally missing/stale/mismatched state | pending |

## Required real-flow matrix

| Scenario | Expected result | Status |
|---|---|---|
| New branch `/sdd:spec` | lifecycle decision, graph instance, route, work orders, evidence selection, and diagnostics exist before status recommends next stage | pending |
| Normal progression | accepted stage close/handoff advances the active graph so the next status/instruction target is accepted by close/router | pending |
| Missing graph | `/sdd:tasks`, `/sdd:do`, and close refuse before authoring and point to lifecycle repair as fallback | pending |
| Compact lifecycle | skipped plan is explicit; tasks work order explains required inputs and skipped nodes | pending |
| Full lifecycle | plan is required; status/instructions do not recommend tasks first | pending |
| Do handoff missing | preflight reports verifies->do handoff blocker before evidence creation | pending |
| Work order schema | host can author required evidence without source-code lookup | pending |
| Doctor blocker recovery | doctor gives blocker-specific repair; no unscoped run repair | pending |
| Legacy/candidate evidence present | reported diagnostic-only and cannot close/ship | pending |

## Target effect validation map

| Target effect | Validation method | Required observable evidence | Failure condition |
|---|---|---|---|
| TE-1 lifecycle graph authority exists before next-stage recommendation | Run branch-scoped `/sdd` or `/sdd:spec`, then query status JSON | status exposes lifecycle graph id/template/version and legal next action derived from the graph | status recommends `/sdd:plan`, `/sdd:tasks`, `/sdd:do`, or close while graph is missing/stale/incompatible |
| TE-2 lifecycle profiles are graph templates, not scattered heuristics | Unit/contract tests for `direct`, `compact`, `full`, `research`, `blocked` templates | templates declare nodes, edges, skipped/required/blocked states, handoffs, artifacts, and stale policies | missing `plan.md` is treated the same across compact and full graphs, or skipped nodes create document gaps |
| TE-3 status, instructions, doctor, router, and close share one legal next action source | Run status/instructions/doctor plus route/close tests for the same branch | all surfaces report the same owner, legal next action, and repair command | status says a command is next while route/close rejects it for the same state |
| TE-4 normal lifecycle progression reduces preventable blockers | Run generated-entry or LLM-style flow through at least one accepted close and next status | close/handoff advances or recomputes current node before the next recommendation; no ordinary graph/work-order repair is needed | next command requires fallback repair because graph route/workOrder was not written or advanced by the prior step |
| TE-5 stage-local entries are preflight-first | Execute blocked `/sdd:do` or equivalent CLI path with missing graph/handoff | no new `.sdd/runs/<branch>/do/*.md`, no normal scoped run binding, diagnostic projection only | any implementation/review/manager evidence or normal run appears before preflight allow |
| TE-6 work order makes schema/ref authoring visible | Query allowed stage instruction/work-order JSON | JSON contains workOrderId, targetStage/task, requiredInputRefs, requiredOutputKinds, artifactSchemas kind/requiredFields, targetRef/hash, closureCommand | host must inspect source code or infer evidence kind/contract/hash/workOrderId manually |
| TE-7 earliest missing handoff is visible before evidence authoring | Try `/sdd:do` with missing verifies->do handoff | preflight reports earliest missing handoff and stops before do artifacts | missing handoff is only discovered after evidence is authored or reconciled |
| TE-8 doctor recovery is blocker-specific fallback | Run doctor on missing graph and work-order blockers | doctor reports blocker type, owner stage, expected/actual, repair command, and no bare unscoped run create | doctor suggests generic `sdd run create` or omits owner/expected/actual/repair |
| TE-9 evidence gate authority remains runtime-selected | Submit or expose raw latest/candidate/derived/legacy refs in a gate scenario | gate rejects non-selected/non-primary refs and reports diagnostic role | candidate fallback, raw latest, derived summary, or legacy ref satisfies primary evidence obligation |
| TE-10 real host flow succeeds without source-code schema lookup | Run real generated-entry or LLM-style flow from spec to one allowed close and one intentionally blocked path | transcript/evidence shows normal path follows status -> instructions/work-order -> author -> close without fallback redirect, while intentional blocked path uses fallback repair only | flow requires manual source-code lookup, illegal stage authoring, forced close bypass, or routine redirect to compensate for missing prior progression |


## Observable contract matrix

| Surface | Minimum observable assertion | Status |
|---|---|---|
| `sdd status --branch <branch> --compact-json` | exposes lifecycle graph id/template/version, current node, legal next action, first blocker, and does not recommend stage-local commands when graph is missing or current stage differs | pending |
| `sdd instructions spec --json` | tells the host how to create/refresh lifecycle graph authority through the supported branch-scoped entry path | pending |
| `sdd instructions <stage> --json` when allowed | includes workOrderId, target stage/task, required input refs, required output kinds, artifact schema ids/required fields, target refs/hashes, and closure command | pending |
| `sdd instructions <stage> --json` when blocked | returns blocker and fallback repair guidance only, not authoring steps | pending |
| `sdd doctor --branch <branch> --latest-only --compact-json` | reports blocker type, owner stage, expected/actual state, repair command, and no bare unscoped `sdd run create` for lifecycle repair | pending |
| accepted stage close | records accepted evidence/handoff and updates or recomputes route before the next status/instruction output | pending |
| blocked `/sdd:do` or equivalent CLI path | does not create `.sdd/runs/<branch>/do/*.md`, does not bind a normal scoped run, and records only diagnostic projection data | pending |
| blocked `tasks close` / `plan close` path | refuses before accepting evidence and points to the same lifecycle/work-order blocker as status and doctor | pending |
| work order schema snapshot | contains enough fields for host authoring without source-code lookup: `workOrderId`, `targetStage`, `targetTask`, `requiredInputRefs`, `requiredOutputKinds`, `artifactSchemas[].kind`, `artifactSchemas[].requiredFields`, `targetRef`, `targetHash`, `closureCommand` | pending |


## Blocker classification validation

Every failed validation must classify the blocker before proposing repair:

| Class | Validation question | Desired outcome |
|---|---|---|
| Preventable flow blocker | Did a prior lifecycle writer, close, handoff, route, work-order, or branch-scoped command fail to create or advance active authority? | Fix the prior flow so the blocker disappears from normal execution |
| Necessary safety blocker | Would continuing write invalid runtime truth/evidence/handoff/release state or bypass a risk checkpoint? | Keep fail-closed behavior and verify no side effects were written |
| Fallback recovery blocker | Is the user already in missing/stale/mismatched/incompatible state? | Provide repair/redirect/doctor guidance without treating it as the normal path |

## Non-acceptable validation

- Scan-only validation that does not execute route/work-order decisions.
- Mock-only lifecycle graph behavior with no CLI/status/instruction path.
- Real flow that manually inspects source code for schema or workOrderId.
- Validation that creates normal evidence before preflight.
- Validation that treats a generated Markdown repair/scaffold as normal runtime-authored stage output.
- Validation that bypasses lifecycle authority by forcing stage close.

## Recorded evidence

Pending implementation.

## Final result

Pending implementation.

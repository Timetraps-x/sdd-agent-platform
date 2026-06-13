# Phase 10.17 — Spec / Plan Real-use Hardening

## 1. Context

This phase is based on two real EMP sales-analysis SDD runs:

- spec-stage run: `/sdd:spec @specs/feat_statistics_20260601/` and later current-branch spec generation for `feat_statistics_20260613`.
- plan-stage run: `/sdd:plan` after accepted `specs/feat_statistics_20260613/spec.md`.

The observed problem is not only artifact depth. The real failure chain spans command projection, branch/source resolution, runtime authority handoff, agent guidance, close gates, and output UX.

Core principle:

```text
A stage is not usable until the real user entrypoint can move from intent to accepted artifact without authority drift, hidden branch fallback, shallow artifacts, or JSON noise.
```

This phase hardens the `spec` and `plan` stages as a connected lifecycle path. It does not add legacy public stages or restore removed lifecycle commands.

## 2. Problem Statement

### 2.1 Spec-stage observed failures

The real spec flow showed these failures:

1. `@specs/<source>/...` was interpreted ambiguously, causing source partition and target branch confusion.
2. Default `instructions spec` projected to `master` repair even when the intended branch was another partition.
3. `sdd spec --branch <branch>` could create fresh stage authority, but `instructions spec --branch <branch>` still did not expose a stable `specStageWorkOrderHandoff`.
4. `spec-manager` produced a document that looked like a spec but was not accepted by runtime until manually rewritten to the canonical V3 skeleton.
5. The accepted `spec.md` could still be too compressed relative to a long source proposal.
6. Command output printed too much JSON for a stage operator to see the next action.

### 2.2 Plan-stage observed failures

The real plan flow repeated the same runtime-entry pattern:

1. `/sdd:plan` first read default plan instructions that still projected to `master` repair.
2. Even after entering `plan --branch feat_statistics_20260613`, instructions still asked to repair spec projection.
3. The legal action moved back to spec, requiring another `spec close` before plan could proceed.
4. After plan entry, instructions still lacked an explicit plan handoff; the agent proceeded by manually trusting the accepted spec hash.
5. Scout used a very large exploration budget before plan synthesis, suggesting the plan work order did not scope evidence collection tightly enough.
6. Runtime accepted `plan.md`, but acceptance mostly proved section/contract sufficiency, not that downstream execute would avoid rediscovering SQL join details and API boundary details.

### 2.3 Artifact-depth problem

The generated `spec.md` and `plan.md` were accepted by runtime, and the 0613 plan is materially deeper than the earlier 0601 artifact. However, acceptance is still not a full quality guarantee.

For `spec.md`, the risk is:

```text
long proposal -> compressed semantic summary -> runtime accepted -> plan still has to rediscover business detail
```

For `plan.md`, the risk is:

```text
observed code facts + plausible design -> runtime accepted -> tasks/execute still need to finalize core SQL/API contracts
```

The plan artifact must reduce design guesswork before tasks and execute. It should not merely prove that a scout read code.

## 3. Target Outcome

A user can run:

```text
/sdd:spec @specs/feat_statistics_20260601/销售分析方案.md
/sdd:plan
```

from current Git branch `feat_statistics_20260613`, and the platform should consistently resolve:

```text
source = specs/feat_statistics_20260601/销售分析方案.md
targetBranch = feat_statistics_20260613
specTarget = specs/feat_statistics_20260613/spec.md
planTarget = specs/feat_statistics_20260613/plan.md
```

Expected stage behavior:

1. `sdd spec` and `sdd instructions spec` share one runtime projection.
2. `sdd plan` and `sdd instructions plan` share one runtime projection.
3. Stage handoff is explicit and stable before agent work starts.
4. Spec-manager writes canonical V3 spec output without manual rewrite.
5. Plan-manager receives a bounded evidence work order and writes a technical design deep enough for tasks.
6. Close rejection reasons are actionable, e.g. `missing field-rule matrix`, `missing plan handoff`, `sql mapping too thin`, not generic readiness text.
7. `/sdd:*` commands default to compact summaries instead of full JSON dumps.

## 4. Scope

### 4.1 In scope

#### A. Source / target resolution

- Parse `@specs/<sourcePartition>/...` as source reference only.
- Resolve target branch from explicit `--branch`, then current Git branch, then configured project branch.
- Remove silent `master` / `main` fallback from stage instructions.
- Show both `sourcePartition` and `targetBranch` in compact stage entry output.

#### B. Unified stage entry projection

- `sdd spec --branch x` and `sdd instructions spec --branch x` must return the same stage authority and handoff.
- `sdd plan --branch x` and `sdd instructions plan --branch x` must return the same stage authority and handoff.
- Stage entry should expose:
  - `stage`
  - `branch`
  - `partition`
  - `targetRef`
  - `upstreamAcceptedRef`
  - `upstreamAcceptedHash`
  - `workOrderRef`
  - `handoffTo`
  - `requiredInputRefs`
  - `requiredOutputKinds`
  - `closureCommand`
  - `authority.status`
  - `authority.reasons`
  - `authority.canonicalCommand`

#### C. Spec artifact depth

- `spec-manager` must write the exact `sdd-spec-doc-v3` skeleton.
- Long source proposals must preserve business matrices, field rules, status rules, drilldown context, version boundary, and acceptance scenarios.
- Spec-reviewer can block with `BLOCKED_TOO_THIN_FOR_PLAN`.
- Runtime depth signals should catch section-complete but thin specs.

#### D. Plan artifact depth

- `plan-manager` must transform scout evidence into design obligations, not file inventories.
- `plan.md` must preserve reasoning chains:

```text
code/data fact -> design implication -> technical decision -> risk control -> validation scenario
```

- Runtime depth signals should catch:
  - code facts without reuse/change/do-not-reuse decisions;
  - API names without request/response/source-field mapping;
  - SQL strategy without join keys and ownership;
  - risk lists without validation hooks;
  - validation sections without concrete scenarios;
  - task-stage constraints that still leave execute to redesign.

#### E. Compact output

- `--json` remains full output.
- `--compact-json` becomes a real summary, not single-line full JSON.
- `/sdd:spec` and `/sdd:plan` use compact output by default.

### 4.2 Out of scope

- Do not restore removed public commands such as `sdd verify`, `sdd verifies`, `sdd test`, `sdd sync-back`, or old lifecycle surfaces.
- Do not hardcode EMP sales-analysis business rules into the platform.
- Do not make side evidence authoritative over canonical `spec.md` or `plan.md`.
- Do not require heavy full-design artifacts for trivial low-risk changes.
- Do not rewrite EMP `spec.md`, `plan.md`, or `tasks.md` as part of this platform phase.

## 5. Real-use Findings

### 5.1 Spec-stage findings

| Finding | Impact | Required platform change |
|---|---|---|
| `@specs/0601/...` was not clearly modeled as source | Agent confused source partition with target branch | Add source reference parser and expose source/target separately |
| instructions fallback to `master` | Stage entry points disagree with current work | Remove hardcoded fallback and use shared context resolution |
| `sdd spec` created authority but instructions lacked handoff | Agent had to guess next action | Use a shared spec entry projection builder |
| First spec-manager output failed runtime format | Manual rewrite was needed | Make canonical template mandatory in agent contract and instruction payload |
| Accepted spec was still compressible | Long proposal depth can be lost | Add source coverage and depth signals |
| JSON too large | User cannot see blocker/next action | Implement compact summaries |

### 5.2 Plan-stage findings

| Finding | Impact | Required platform change |
|---|---|---|
| Default plan instructions projected to `master` repair | Same branch bug as spec stage | Apply shared context resolution to plan instructions |
| Plan entry went back to spec after fresh plan authority | Stage transition authority is unstable | Persist and read spec-to-plan handoff consistently |
| Plan instructions lacked explicit handoff | Agent proceeded from accepted hash manually | Add `planStageWorkOrderHandoff` equivalent |
| Scout consumed very large context | Evidence collection was not sufficiently bounded | Plan work order must define scout domains, target surfaces, and expected evidence groups |
| Plan close accepted immediately | Runtime may be too permissive for real design depth | Strengthen plan depth gate with actionable rejection reasons |
| Plan output used real code facts but still left SQL details approximate | Execute may still rediscover join conditions | Require join-key / source-field / ownership depth where analytics risk is high |

## 6. Artifact Requirements

### 6.1 Spec requirements

A high-quality `spec.md` must include:

- problem reframing and inferred real intent;
- change delta, unchanged behavior, and non-goals;
- requirements with source basis and reasoning;
- acceptance criteria with evidence targets;
- definitions/rules for domain-critical states and fields;
- planning constraints/signals;
- ambiguity ledger with blocking, researchable, assumption, and deferred buckets;
- close evidence;
- for long source proposals, source coverage summary.

Depth signals for long proposal specs:

| Signal | Required depth |
|---|---|
| Business section matrix | Major sections from source are preserved or intentionally scoped out |
| Field/rule matrix | Critical fields, statuses, dates, amounts, keys are named and explained |
| Version boundary | First-version must/should/deferred/non-goal are explicit |
| Drilldown context | Downstream dimensions and parameter context are preserved |
| Acceptance scenarios | Evidence targets cover core business risks |
| Source coverage | Compression and omissions are explicit |

### 6.2 Plan requirements

A high-quality `plan.md` must include:

- accepted upstream spec ref/hash;
- current implementation map with observed fact, implication, and ownership;
- target design overview;
- responsibility boundaries by layer;
- API/query/result DTO mapping;
- source table/entity/field mapping;
- SQL ownership, join keys, grouping, pagination, and forbidden misuse;
- state/data/failure/rollback model;
- key design decisions and rejected alternatives;
- risk controls tied to validation hooks;
- scenario validation matrix;
- rollout/rollback/compatibility;
- task-stage constraints without task IDs or `sdd-task` blocks;
- open questions routed by owner and blocking level.

Depth signals for plan:

| Signal | Required depth |
|---|---|
| Code facts affect decisions | Files/classes/mappers are not listed without design implications |
| API contract is actionable | Request fields, response DTOs, enums/defaults, error behavior are specified |
| SQL mapping is executable enough | Source columns, join keys, date expressions, distinct keys, status filters are named |
| Failure model exists | Invalid input, missing data, null amount/date, pagination/performance limits are handled |
| Rollback is scoped | Files/menu/SQL/config rollback units are explicit |
| Validation is scenario-level | Each scenario has input, expected result, evidence, proves, does-not-prove |
| Task guidance is present | Tasks can split work without redesigning core interfaces |

## 7. Runtime / Close Gate Direction

### 7.1 Stage entry authority

Add shared stage-entry projection builders for spec and plan. CLI commands and instructions must not independently construct stage status.

Suggested core shape:

```ts
interface StageEntryProjection {
  contract: string;
  stage: 'spec' | 'plan';
  branch: string;
  partition: string;
  sourceRefs?: SourceReference[];
  targetRef: string;
  upstreamAcceptedRef?: string;
  upstreamAcceptedHash?: string;
  workOrderRef: string;
  handoffTo: string;
  requiredInputRefs: string[];
  requiredOutputKinds: string[];
  closureCommand: string;
  authority: {
    status: 'ready' | 'blocked' | 'repair';
    canonicalCommand: string;
    reasons: string[];
  };
}
```

### 7.2 Compact command output

Suggested compact shape:

```json
{
  "contract": "sdd-cli-compact-result-v1",
  "command": "plan close",
  "stage": "plan",
  "branch": "feat_statistics_20260613",
  "health": "ready_for_tasks",
  "acceptedRef": "specs/feat_statistics_20260613/plan.md",
  "nextCommand": "sdd tasks --branch feat_statistics_20260613",
  "blockingReason": null,
  "warningsCount": 0,
  "reasons": ["Runtime accepted plan.md"]
}
```

### 7.3 Depth rejection examples

Close gates should reject or block with actionable reasons:

```text
spec.too_thin.source_coverage_missing
spec.too_thin.field_rule_matrix_missing
spec.too_thin.acceptance_scenarios_missing
plan.too_thin.current_implementation_facts_not_reasoned
plan.too_thin.sql_mapping_missing_join_keys
plan.too_thin.validation_not_scenario_level
plan.dense_but_shallow.risk_controls_not_tied_to_validation
```

## 8. Implementation Scope

Likely files:

```text
packages/core/src/sdd-docs/context.ts
packages/cli/src/commands/instructions.ts
packages/cli/src/commands/stage-close.ts
packages/cli/src/renderers/json.ts
packages/core/src/lifecycle-graph/kernel.ts
packages/core/src/stage-collaboration.ts
packages/core/src/instructions.ts
packages/core/src/ai-tools.ts
commands/sdd-spec.md
commands/sdd-plan.md
workflows/spec.yml
workflows/plan.yml
agents/spec-manager.md
agents/spec-reviewer.md
agents/plan-manager.md
agents/plan-scout.md
agents/plan-review-agent.md
templates/spec-template.md
templates/plan-template.md
```

Prefer extracting reusable artifact-depth checks into one module rather than scattering section heuristics through command handlers.

## 9. Test Direction

### 9.1 Stage entry tests

Required cases:

- current Git branch `feature/a`, source `@specs/old/spec.md` -> target branch remains `feature/a`;
- explicit `--branch feature/b` overrides current Git branch;
- `instructions spec` and `sdd spec` return the same branch/workOrderRef/canonicalCommand;
- `instructions plan` and `sdd plan` return the same branch/workOrderRef/canonicalCommand;
- no stage instruction silently falls back to `master` / `main`;
- accepted spec handoff remains stable when entering plan.

### 9.2 Spec-depth tests

Required fixtures:

```text
spec-good-long-source.md
spec-thin-summary.md
spec-missing-field-rules.md
spec-missing-drilldown-context.md
spec-missing-version-boundary.md
```

Expected:

- good long-source spec passes;
- shallow summary fails with actionable reason;
- missing field/rule/drilldown/version-depth cases fail or block.

### 9.3 Plan-depth tests

Required fixtures:

```text
plan-good-technical-design.md
plan-thin-code-facts-only.md
plan-dense-but-shallow.md
plan-missing-sql-join-keys.md
plan-validation-type-only.md
plan-with-task-leakage.md
```

Expected:

- good technical design passes;
- code facts without implications fail;
- dense-but-shallow fails;
- missing SQL join keys fails for analytics/reporting risk;
- validation type list without scenarios fails;
- task IDs or `sdd-task` blocks fail.

### 9.4 Real-flow validation

Run one real EMP-like flow after implementation:

```text
/sdd:spec @specs/feat_statistics_20260601/销售分析方案.md
/sdd:plan
```

Expected:

- source and target are displayed separately;
- spec handoff and plan handoff are present;
- spec-manager output does not need manual V3 rewrite;
- plan-manager scout work is bounded by work order;
- close output is compact;
- accepted spec/plan are deep enough for tasks without redesign.

## 10. Acceptance Criteria

This phase is complete when:

1. `/sdd:spec @specs/<source>/...` no longer changes target branch implicitly.
2. `/sdd:plan` no longer falls back to `master` instructions or bounces through spec repair after accepted spec handoff is fresh.
3. Spec and plan instructions use the same stage-entry projection as their stage commands.
4. `specStageWorkOrderHandoff` and `planStageWorkOrderHandoff` are stable in compact and full outputs.
5. `spec-manager` produces runtime-accepted canonical V3 output without manual rewrite.
6. `plan-manager` produces AI-ready technical design, not just code inventory.
7. Runtime close catches thin and dense-but-shallow spec/plan artifacts with actionable reasons.
8. `--compact-json` outputs small operational summaries for status, stage entry, and close.
9. Real stage-flow validation proves the fixes on an EMP-style source-to-current-branch run.

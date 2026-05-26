---
contract: sdd-verify-doc-v1
version: 1.0.0
branch: master
based_on_tasks_contract_hash: 2e172176560a4b9dd0db22b332046e74f5bbb6d8966d6faa19efe6eb3056d98f
based_on_tasks_hash: bb4181d0b50eca1f873e47703bf5382b9eee2bee80bc38cd2101fe82e1f3c5a0
author_role: verification-designer
independent_from_roles:
  - task-planner
  - implementer
created_at: 2026-05-22T11:07:17.768Z
updated_at: 2026-05-22T11:07:17.768Z
---

# Verify Contract: master

## 1. Purpose

This document maps executable SDD tasks to verification expectations. It is derived from specs/master/tasks.md and is not runtime evidence. It is owned by the verification-designer role and must remain independent from task planning and implementation authority.

## 2. Verification Batches

verification_batches:
  - id: "task-PHASE6.10-1"
    timing: task_end
    tasks:
      - "PHASE6.10-1"
    change_surface: unknown
    checks:
      - "npm run typecheck"
      - "npm test -- --test-name-pattern \"context budget\""
    forbidden_validation: []
    required_artifacts:
      - "artifacts/implement-PHASE6.10-1.md"
      - "artifacts/review-PHASE6.10-1.md"
      - "artifacts/validation-PHASE6.10-1.md"
    acceptance_mapping:
      PHASE6.10-1:
        - "AC-1"
    failure_policy:
      repair_flow: deferred
      rerun_scope: pending_design
  - id: "task-PHASE6.10-2"
    timing: task_end
    tasks:
      - "PHASE6.10-2"
    change_surface: unknown
    checks:
      - "npm run typecheck"
      - "npm test -- --test-name-pattern \"context profile|brief|forensic\""
    forbidden_validation: []
    required_artifacts:
      - "artifacts/implement-PHASE6.10-2.md"
      - "artifacts/review-PHASE6.10-2.md"
      - "artifacts/validation-PHASE6.10-2.md"
    acceptance_mapping:
      PHASE6.10-2:
        - "AC-2"
        - "AC-3"
    failure_policy:
      repair_flow: deferred
      rerun_scope: pending_design
  - id: "task-PHASE6.10-3"
    timing: task_end
    tasks:
      - "PHASE6.10-3"
    change_surface: unknown
    checks:
      - "npm run typecheck"
      - "npm test -- --test-name-pattern \"evidence summary|derived summary\""
    forbidden_validation: []
    required_artifacts:
      - "artifacts/implement-PHASE6.10-3.md"
      - "artifacts/review-PHASE6.10-3.md"
      - "artifacts/validation-PHASE6.10-3.md"
    acceptance_mapping:
      PHASE6.10-3:
        - "AC-4"
        - "AC-8"
    failure_policy:
      repair_flow: deferred
      rerun_scope: pending_design
  - id: "task-PHASE6.10-4"
    timing: task_end
    tasks:
      - "PHASE6.10-4"
    change_surface: unknown
    checks:
      - "npm run typecheck"
      - "npm test -- --test-name-pattern \"context build\""
      - "node ./dist/packages/cli/src/main.js context build --task PHASE6.10-4 --branch master --mode verify --json"
    forbidden_validation: []
    required_artifacts:
      - "artifacts/implement-PHASE6.10-4.md"
      - "artifacts/review-PHASE6.10-4.md"
      - "artifacts/validation-PHASE6.10-4.md"
    acceptance_mapping:
      PHASE6.10-4:
        - "AC-5"
    failure_policy:
      repair_flow: deferred
      rerun_scope: pending_design
  - id: "task-PHASE6.10-5"
    timing: task_end
    tasks:
      - "PHASE6.10-5"
    change_surface: unknown
    checks:
      - "npm run typecheck"
      - "npm test -- --test-name-pattern \"agent context package\""
      - "node ./dist/packages/cli/src/main.js context build --task PHASE6.10-5 --branch master --mode verify --agent validator --json"
    forbidden_validation: []
    required_artifacts:
      - "artifacts/implement-PHASE6.10-5.md"
      - "artifacts/review-PHASE6.10-5.md"
      - "artifacts/validation-PHASE6.10-5.md"
    acceptance_mapping:
      PHASE6.10-5:
        - "AC-6"
    failure_policy:
      repair_flow: deferred
      rerun_scope: pending_design
  - id: "task-PHASE6.10-6"
    timing: task_end
    tasks:
      - "PHASE6.10-6"
    change_surface: unknown
    checks:
      - "npm run typecheck"
      - "npm test -- --test-name-pattern \"log worker|non-authoritative\""
    forbidden_validation: []
    required_artifacts:
      - "artifacts/implement-PHASE6.10-6.md"
      - "artifacts/review-PHASE6.10-6.md"
      - "artifacts/validation-PHASE6.10-6.md"
    acceptance_mapping:
      PHASE6.10-6:
        - "AC-7"
        - "AC-8"
    failure_policy:
      repair_flow: deferred
      rerun_scope: pending_design
  - id: "task-PHASE6.10-7"
    timing: task_end
    tasks:
      - "PHASE6.10-7"
    change_surface: unknown
    checks:
      - "npm run typecheck"
      - "npm test -- --test-name-pattern \"budget\""
    forbidden_validation: []
    required_artifacts:
      - "artifacts/implement-PHASE6.10-7.md"
      - "artifacts/review-PHASE6.10-7.md"
      - "artifacts/validation-PHASE6.10-7.md"
    acceptance_mapping:
      PHASE6.10-7:
        - "AC-9"
    failure_policy:
      repair_flow: deferred
      rerun_scope: pending_design
  - id: "task-PHASE6.10-8"
    timing: task_end
    tasks:
      - "PHASE6.10-8"
    change_surface: unknown
    checks:
      - "npm run typecheck"
      - "npm test"
      - "npm run build"
      - "npm pack --dry-run --json"
      - "npm pack"
      - "npm install -g .\\sdd-agent-platform-0.2.0.tgz"
      - "sdd --version"
      - "sdd status --branch master --compact-json"
      - "sdd context build --task PHASE6.10-8 --branch master --mode verify --json"
      - "sdd tasks inspect PHASE6.10-8 --branch master --json"
      - "sdd tasks route PHASE6.10-8 --branch master --json"
      - "sdd doctor --latest-only --branch master"
    forbidden_validation: []
    required_artifacts:
      - "artifacts/implement-PHASE6.10-8.md"
      - "artifacts/review-PHASE6.10-8.md"
      - "artifacts/validation-PHASE6.10-8.md"
    acceptance_mapping:
      PHASE6.10-8:
        - "AC-10"
    failure_policy:
      repair_flow: deferred
      rerun_scope: pending_design

## 3. Task Verification Matrix

| Task | Acceptance refs | Validation commands | Required artifacts | Verification availability |
|---|---|---|---|---|
| PHASE6.10-1 | AC-1 | npm run typecheck<br>npm test -- --test-name-pattern "context budget" | artifacts/implement-PHASE6.10-1.md<br>artifacts/review-PHASE6.10-1.md<br>artifacts/validation-PHASE6.10-1.md | inspect:packages/core/src/context/build-package.ts<br>inspect:packages/core/src/context/context-build.test.ts |
| PHASE6.10-2 | AC-2<br>AC-3 | npm run typecheck<br>npm test -- --test-name-pattern "context profile|brief|forensic" | artifacts/implement-PHASE6.10-2.md<br>artifacts/review-PHASE6.10-2.md<br>artifacts/validation-PHASE6.10-2.md | inspect:packages/cli/src/main.ts<br>inspect:packages/core/src/context/command-summary.ts |
| PHASE6.10-3 | AC-4<br>AC-8 | npm run typecheck<br>npm test -- --test-name-pattern "evidence summary|derived summary" | artifacts/implement-PHASE6.10-3.md<br>artifacts/review-PHASE6.10-3.md<br>artifacts/validation-PHASE6.10-3.md | inspect:packages/core/src/context/evidence-summary.ts<br>inspect:packages/core/src/context/context-build.test.ts |
| PHASE6.10-4 | AC-5 | npm run typecheck<br>npm test -- --test-name-pattern "context build"<br>node ./dist/packages/cli/src/main.js context build --task PHASE6.10-4 --branch master --mode verify --json | artifacts/implement-PHASE6.10-4.md<br>artifacts/review-PHASE6.10-4.md<br>artifacts/validation-PHASE6.10-4.md | inspect:packages/core/src/context/build-package.ts<br>inspect:packages/cli/src/main.ts |
| PHASE6.10-5 | AC-6 | npm run typecheck<br>npm test -- --test-name-pattern "agent context package"<br>node ./dist/packages/cli/src/main.js context build --task PHASE6.10-5 --branch master --mode verify --agent validator --json | artifacts/implement-PHASE6.10-5.md<br>artifacts/review-PHASE6.10-5.md<br>artifacts/validation-PHASE6.10-5.md | inspect:packages/core/src/context/build-package.ts<br>inspect:packages/cli/src/main.ts |
| PHASE6.10-6 | AC-7<br>AC-8 | npm run typecheck<br>npm test -- --test-name-pattern "log worker|non-authoritative" | artifacts/implement-PHASE6.10-6.md<br>artifacts/review-PHASE6.10-6.md<br>artifacts/validation-PHASE6.10-6.md | inspect:packages/core/src/context/log-worker.ts<br>inspect:packages/core/src/context/context-build.test.ts |
| PHASE6.10-7 | AC-9 | npm run typecheck<br>npm test -- --test-name-pattern "budget" | artifacts/implement-PHASE6.10-7.md<br>artifacts/review-PHASE6.10-7.md<br>artifacts/validation-PHASE6.10-7.md | inspect:packages/core/src/context/context-build.test.ts |
| PHASE6.10-8 | AC-10 | npm run typecheck<br>npm test<br>npm run build<br>npm pack --dry-run --json<br>npm pack<br>npm install -g .\sdd-agent-platform-0.2.0.tgz<br>sdd --version<br>sdd status --branch master --compact-json<br>sdd context build --task PHASE6.10-8 --branch master --mode verify --json<br>sdd tasks inspect PHASE6.10-8 --branch master --json<br>sdd tasks route PHASE6.10-8 --branch master --json<br>sdd doctor --latest-only --branch master | artifacts/implement-PHASE6.10-8.md<br>artifacts/review-PHASE6.10-8.md<br>artifacts/validation-PHASE6.10-8.md | inspect:specs/master/phase6.10-validation.md<br>inspect:npm test<br>inspect:npm pack --dry-run --json |

## 4. Verification Rules

- The agent that creates tasks.md must not be the same authority that owns verify.md.
- The implementer must not own verify.md or perform authoritative goal verification.
- Reviewer and validator evidence must use run-relative artifacts/<file> paths.
- Physical evidence files live under branch evidence .sdd/runs/<branchSlug>/evidence/artifacts/.
- Goal-level verify must resolve the latest eligible run by branch and task unless --run is explicitly supplied for replay.
- PASS requires policy-backed acceptance evidence, not mention-only acceptance text.
- `/sdd:test` consumes this contract and must not create or refresh it.
- Low-level sync-back may inspect or replay the generated proposal for diagnostic/recovery use, but normal workflow completion proceeds through test judgment and ship readiness.

## 5. Out of Scope

- This document does not replace runtime.sqlite, branch evidence artifacts, validator reports, or sync-back proposals.
- This document does not authorize publish, push, tag, release, or source changes outside the selected task boundary.

import test from 'node:test';
import assert from 'node:assert/strict';

import { evaluatePlanArtifactDepth, evaluateSpecArtifactDepth, evaluateTasksArtifactDepth, formatArtifactDepthBlockingIssues } from './artifact-depth.js';

test('spec artifact depth reports missing evidence targets and unrouted ambiguity', () => {
  const issues = evaluateSpecArtifactDepth(`---
contract: sdd-spec-doc-v3
---

# Thin Spec

## Problem Reframing / Intent Discovery

Surface request: change the report. Reframed problem: clarify the reporting contract. Inferred real intent: reduce downstream ambiguity.

## Requirements

| ID | Requirement | Priority | Source |
|---|---|---|---|
| REQ-1 | Add the report. | Must | user |

## Acceptance Criteria / Evidence Targets

| ID | Acceptance | Covers | Priority |
|---|---|---|---|
| AC-1 | It works. | REQ-1 | Must |

## Definitions / Rules

Domain rule: reporting scope is branch-local.

## Open Questions / Ambiguity Ledger

None.

## Close Quality Evidence

- downstream_business_guesswork_remaining: []
`);

  assert.deepEqual(issues.map((issue) => issue.code).sort(), [
    'spec.ambiguity.unrouted',
    'spec.too_thin.acceptance_evidence_missing'
  ]);
  assert.deepEqual(issues.map((issue) => [issue.code, issue.severity]).sort(), [
    ['spec.ambiguity.unrouted', 'warning'],
    ['spec.too_thin.acceptance_evidence_missing', 'warning']
  ]);
  assert.deepEqual(formatArtifactDepthBlockingIssues(issues), []);
});

test('plan artifact depth treats implementation-decided API and SQL as blocker', () => {
  const issues = evaluatePlanArtifactDepth(`---
contract: sdd-plan-doc-v3
---

# Thin Plan

## Current Implementation Map

Observed \`ReportController\` and \`ReportMapper.xml\`; therefore the design must reuse existing controller ownership and mapper conventions.

## Interface / API / Schema Design

The API and SQL will be finalized during implementation. It uses SQL table joins and source fields.

## State / Data / Concurrency Design

The database query reads report tables and aggregates rows.

## Risk Controls

Risk: wrong aggregation. Control: validation hook in scenario tests.

## Validation Strategy

Scenario: query report. Input data: seeded rows. Expected SQL result: exact grouped rows. Command / evidence: integration test. Proves aggregation. Does not prove UI styling.

## Plan Close Quality Evidence

- downstream_design_guesswork_remaining: []
`);

  assert.deepEqual(issues.map((issue) => issue.code).sort(), [
    'plan.downstream_guesswork.tasks_or_execute_would_redesign',
    'plan.too_thin.api_shape_not_decided',
    'plan.too_thin.sql_mapping_missing_join_keys'
  ]);
  assert.deepEqual(issues.map((issue) => [issue.code, issue.severity]).sort(), [
    ['plan.downstream_guesswork.tasks_or_execute_would_redesign', 'blocker'],
    ['plan.too_thin.api_shape_not_decided', 'warning'],
    ['plan.too_thin.sql_mapping_missing_join_keys', 'warning']
  ]);
  assert.equal(formatArtifactDepthBlockingIssues(issues).length, 1);
});

test('plan artifact depth keeps thin but decided mapping as warning-only diagnostics', () => {
  const issues = evaluatePlanArtifactDepth(`---
contract: sdd-plan-doc-v3
---

# Warning Plan

## Current Implementation Map

Observed 'ReportController' and 'ReportMapper.xml'; therefore the design reuses existing controller ownership and mapper conventions.

## Interface / API / Schema Design

The endpoint returns report rows from the existing mapper. SQL uses report joins and source fields selected by the accepted plan.

## State / Data / Concurrency Design

The database query reads report tables and aggregates rows.

## Risk Controls

Risk: wrong aggregation. Control: validation hook in scenario tests.

## Validation Strategy

Scenario: query report. Input data: seeded rows. Expected SQL result: exact grouped rows. Command / evidence: integration test. Proves aggregation. Does not prove UI styling.

## Plan Close Quality Evidence

- downstream_design_guesswork_remaining: []
`);

  assert.deepEqual(issues.map((issue) => [issue.code, issue.severity]).sort(), [
    ['plan.too_thin.api_shape_not_decided', 'warning'],
    ['plan.too_thin.sql_mapping_missing_join_keys', 'warning']
  ]);
  assert.deepEqual(formatArtifactDepthBlockingIssues(issues), []);
});

test('tasks artifact depth reports missing failure route and leaked execute guesswork', () => {
  const issues = evaluateTasksArtifactDepth(`---
contract: sdd-tasks-doc-v2
---

# Thin Tasks

## Split Basis

Split from plan decisions into implementation and validation tasks.

## Implementation Tasks

### T1 — Implement report

Why this task exists: implements PLAN-1 and execute must not reinterpret scope.

Implementation will determine the final SQL join and response fields.

\`\`\`sdd-task
id: T1
status: pending
taskClass: implementation
unitType: core
wave: 1
validationHandoff:
  - T2
\`\`\`

## Validation Tasks

### T2 — Validate report

Expected result: report rows match the accepted plan.

\`\`\`sdd-task
id: T2
status: pending
taskClass: validation
unitType: validation
wave: 2
validatesImplementationTasks:
  - T1
\`\`\`

## Task Dependencies and Handoff

T2 depends on T1.

## Open Execution Questions

None.

## Tasks Close Quality Evidence

- downstream_execution_guesswork_remaining: []
`);

  assert.deepEqual(issues.map((issue) => issue.code).sort(), [
    'tasks.failure_route.missing',
    'tasks.plan_repair.design_guesswork_leaked_to_execute'
  ]);
  assert.deepEqual(issues.map((issue) => [issue.code, issue.severity]).sort(), [
    ['tasks.failure_route.missing', 'blocker'],
    ['tasks.plan_repair.design_guesswork_leaked_to_execute', 'blocker']
  ]);
  assert.deepEqual(formatArtifactDepthBlockingIssues(issues).map((item) => item.replace(/:.*/, '')), ['blocker', 'blocker']);
});

test('tasks artifact depth accepts oversized slice when tasks-manager records keep-together decision', () => {
  const issues = evaluateTasksArtifactDepth(`---
contract: sdd-tasks-doc-v2
---

# Reviewed Tasks

## Split Basis

Tasks-manager reviewed the split decision: keep together as one backend/runtime rollback unit because Controller, Service, Mapper, DTO, VO, XML, and SQL must be reverted together. Internal order: controller route, service read model, mapper XML, SQL filters, DTO/VO wiring.

## Implementation Tasks

### T1 — Implement report read model

Why this task exists: implements PLAN-1. Work-unit context: the backend/runtime rollback unit must stay together. Plan decision: preserve existing controller ownership. Risk: execute must not reinterpret SQL ownership.

Change Controller, Service, Mapper, DTO, VO, mapper XML, SQL, JSP, and UI configuration in one task. Affected surfaces: ReportController, ReportService, ReportMapper, ReportDTO, ReportVO, mapper XML, permission SQL, JSP, and UI route.

\`\`\`sdd-task
id: T1
status: pending
taskClass: implementation
unitType: core
wave: 1
validationHandoff:
  - T2
\`\`\`

## Validation Tasks

### T2 — Validate report read model

Expected result: report rows match the accepted plan. Evidence is enough when SQL/API review proves the read model; does not prove release readiness.

\`\`\`sdd-task
id: T2
status: pending
taskClass: validation
unitType: validation
wave: 2
validatesImplementationTasks:
  - T1
\`\`\`

## Task Dependencies and Handoff

T2 depends on T1.

## Open Execution Questions

No blocking execution questions. Failure route: tasks repair, plan repair, spec/user decision, or environment diagnostic.

## Tasks Close Quality Evidence

- downstream_execution_guesswork_remaining: []
`);

  assert.equal(issues.some((issue) => issue.code === 'tasks.review.split_adjudication_missing'), false);
  assert.deepEqual(formatArtifactDepthBlockingIssues(issues), []);
});

test('artifact depth keeps advisory and warning diagnostics out of blocking formatter', () => {
  const specIssues = evaluateSpecArtifactDepth(`---
contract: sdd-spec-doc-v3
---

# Advisory Spec

## Problem Reframing / Intent Discovery

Surface request only.

## Requirements

| ID | Requirement | Priority | Source |
|---|---|---|---|
| REQ-1 | Add the report because the branch scope requires it. | Must | user |

## Acceptance Criteria / Evidence Targets

| ID | Acceptance | Covers | Evidence Target |
|---|---|---|---|
| AC-1 | Report returns branch-local rows. | REQ-1 | API test evidence target. |

## Definitions / Rules

Domain rule: branch-local report scope is invariant.

## Open Questions / Ambiguity Ledger

No blocking user decisions. Researchable gaps: none. Safe assumptions: none. Deferred: none.

## Close Quality Evidence

- downstream_business_guesswork_remaining: []
`);

  assert.deepEqual(specIssues.map((issue) => [issue.code, issue.severity]).sort(), [
    ['spec.too_thin.problem_reframing_missing', 'advisory']
  ]);
  assert.deepEqual(formatArtifactDepthBlockingIssues(specIssues), []);
});

test('artifact depth treats explicit downstream guesswork as blocker across stages', () => {
  const specBlockers = evaluateSpecArtifactDepth(`---
contract: sdd-spec-doc-v3
---

# Blocked Spec

## Problem Reframing / Intent Discovery

Surface request: change report. Reframed problem: clarify report semantics. Inferred real intent: avoid ambiguity.

## Requirements

| ID | Requirement | Priority | Source |
|---|---|---|---|
| REQ-1 | Add report because branch scope requires it. | Must | user |

## Acceptance Criteria / Evidence Targets

| ID | Acceptance | Covers | Evidence Target |
|---|---|---|---|
| AC-1 | Report returns branch-local rows. | REQ-1 | API evidence target. |

## Definitions / Rules

Domain rule: branch-local report scope is invariant.

## Open Questions / Ambiguity Ledger

No blocking user decisions. Researchable gaps: none. Safe assumptions: none. Deferred: none.

## Close Quality Evidence

- downstream_business_guesswork_remaining: [\"report ownership undecided\"]
`);
  const planBlockers = evaluatePlanArtifactDepth(`---
contract: sdd-plan-doc-v3
---

# Blocked Plan

## Current Implementation Map

Observed 'ReportController' and 'ReportMapper.xml'; therefore the design reuses existing ownership and mapper conventions.

## Interface / API / Schema Design

Request field 'branchId'; response DTO 'ReportRowVO'; mapper field 'report.branch_id'; status field 'report.status'. No SQL table ownership changes.

## State / Data / Concurrency Design

Runtime reads 'report.branch_id', 'report.status', 'report.created_at', 'report.asset_id', and 'report.amount'; rollback is not applicable because this is read-only.

## Risk Controls

Risk: wrong branch filter. Control: scenario validation checks SQL evidence.

## Validation Strategy

Scenario: query report. Input data: branch rows. Expected SQL result: exact rows. Command evidence: integration test. Proves branch filter. Does not prove UI styling.

## Plan Close Quality Evidence

- downstream_design_guesswork_remaining: [\"SQL grouping undecided\"]
`);

  assert.equal(specBlockers.find((issue) => issue.code === 'spec.downstream_guesswork.plan_would_rediscover_requirements')?.severity, 'blocker');
  assert.equal(planBlockers.find((issue) => issue.code === 'plan.downstream_guesswork.tasks_or_execute_would_redesign')?.severity, 'blocker');
  assert.equal(formatArtifactDepthBlockingIssues(specBlockers).length, 1);
  assert.equal(formatArtifactDepthBlockingIssues(planBlockers).length, 1);
});
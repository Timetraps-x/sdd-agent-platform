import test from 'node:test';
import assert from 'node:assert/strict';

import { buildHostBoundExecutionWorkOrder, selectHostExecutorProfile } from './task-execution-contract.js';
import { parseSddTasksMarkdown } from './sdd-docs/task-parser.js';
import type { RuntimeRef } from './contracts.js';

const acceptedTasksRef: RuntimeRef = { kind: 'document', ref: 'specs/master/tasks.md' };
const generatedAt = '2026-01-01T00:00:00.000Z';

test('host bound execution work order selects frontend host profile without implementation subagent', () => {
  const task = parseTask(`
### T1: Update filter panel

\`\`\`sdd-task
id: T1
status: pending
workType: implementation
executionLane: frontend
primaryWritableOwnership:
  - src/components/FilterPanel.tsx
touches:
  - src/components/FilterPanel.tsx
completionEvidence:
  - filter panel renders selected state
failureRoute: execute-repair
\`\`\`

#### Implementation Direction
Start from FilterPanel and preserve existing API contract.
`);

  const workOrder = buildHostBoundExecutionWorkOrder({ branch: 'master', acceptedTasksRef, acceptedTasksHash: 'tasks-hash', task, generatedAt });

  assert.equal(workOrder.contract, 'sdd-host-execution-work-order-v1');
  assert.equal(workOrder.executionSignal.taskKind, 'implementation');
  assert.equal(workOrder.executionSignal.primaryLane, 'frontend');
  assert.equal(workOrder.hostExecutor.kind, 'host-main-session');
  assert.equal(workOrder.hostExecutor.profileId, 'host-frontend-executor');
  assert.equal(workOrder.hostExecutor.implementationDelegation, 'forbidden');
  assert.equal(workOrder.hostExecutor.maySpawnImplementationAgent, false);
  assert.deepEqual(workOrder.supportProfile.supportAgents, ['execute-reviewer']);
  assert.equal(workOrder.aci.readiness, 'ready');
});

test('host bound execution work order infers frontend profile from task surface without explicit lane', () => {
  const task = parseTask(`
### T2: Update JSP report page

\`\`\`sdd-task
id: T2
status: pending
workType: implementation
unitType: frontend
change_surface: frontend_only
primaryWritableOwnership:
  - emp-upms/emp-upms-server/src/main/webapp/WEB-INF/views/report/salesAnalysis.jsp
touches:
  - emp-upms/emp-upms-server/src/main/webapp/WEB-INF/views/report/salesAnalysis.jsp
completionEvidence:
  - JSP smoke evidence or concrete runtime blocker is written
failureRoute: execute-repair
\`\`\`

#### Boundary

Start from the JSP report page. Change only frontend view and permission SQL wiring surfaces.

#### Acceptance

- Completion evidence: browser smoke evidence confirms the page loads.
`);

  const workOrder = buildHostBoundExecutionWorkOrder({ branch: 'master', acceptedTasksRef, acceptedTasksHash: 'tasks-hash', task, generatedAt });

  assert.equal(workOrder.executionSignal.primaryLane, 'frontend');
  assert.equal(workOrder.hostExecutor.profileId, 'host-frontend-executor');
  assert.deepEqual(workOrder.supportProfile.materialPacks, ['frontend-baseline', 'ui-accessibility-checklist']);
});

test('host bound execution work order routes incomplete task briefs back to tasks revise', () => {
  const task = parseTask(`
### T2: Ambiguous backend task

\`\`\`sdd-task
id: T2
status: pending
workType: implementation
executionLane: backend
\`\`\`
`);

  const workOrder = buildHostBoundExecutionWorkOrder({ branch: 'master', acceptedTasksRef, task, generatedAt });

  assert.equal(workOrder.hostExecutor.profileId, 'host-backend-executor');
  assert.equal(workOrder.aci.readiness, 'tasks-revise');
  assert.deepEqual(workOrder.aci.readinessGaps, ['missing where-to-start context', 'missing change boundary context', 'missing completion evidence context', 'missing failure route context']);
});


test('host bound execution work order accepts readable task context without strong metadata', () => {
  const task = parseTask(`
### T3: Implement backend read path

\`\`\`sdd-task
id: T3
status: pending
workType: implementation
executionLane: backend
\`\`\`

#### Boundary

Start from the existing ReportController and ReportService. Change only the backend read path and do not modify write flows. The rollback boundary is the read-model files.

#### Acceptance

- Completion evidence: targeted backend compile passes and code review confirms the read path boundary.
- Failure route: if SQL ownership or API shape is unclear, return to plan revise; if file boundary is too broad, revise tasks.
`);

  const workOrder = buildHostBoundExecutionWorkOrder({ branch: 'master', acceptedTasksRef, task, generatedAt });

  assert.equal(workOrder.aci.readiness, 'ready');
  assert.deepEqual(workOrder.aci.readinessGaps, []);
  assert.equal(workOrder.boundary.overlapOrRollbackNote, 'Start from the existing ReportController and ReportService. Change only the backend read path and do not modify write flows. The rollback boundary is the read-model files.');
});

test('host executor profile selection maps validation tasks to validation host profile', () => {
  const profile = selectHostExecutorProfile('validation', 'validation', 'validate');

  assert.equal(profile.id, 'host-validation-executor');
  assert.equal(profile.maySpawnImplementationAgent, false);
  assert.equal(profile.implementationDelegation, 'forbidden');
});

function parseTask(markdown: string) {
  const parsed = parseSddTasksMarkdown(markdown, { validateDependencies: false });
  assert.equal(parsed.tasks.length, 1);
  return parsed.tasks[0];
}

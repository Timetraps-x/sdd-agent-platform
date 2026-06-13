import test from 'node:test';
import assert from 'node:assert/strict';

import {
  reconcilePlanCollaborationClosure,
  reconcileSpecCollaborationClosure,
  reconcileTasksCollaborationClosure
} from '../packages/core/src/stage-collaboration.ts';

test('real EMP main spec -> plan -> tasks closure', async () => {
  const root = 'E:/inshn_emp/inshn_emp';
  const generatedAt = new Date().toISOString();
  const runSuffix = generatedAt.replace(/[-:.TZ]/g, '').slice(0, 14);
  const decision = {
    contract: 'sdd-lifecycle-risk-decision-v1',
    scope: { branch: 'main' },
    profile: 'full',
    requiredStages: ['spec', 'plan', 'tasks', 'execute', 'ship'],
    skippedStages: [],
    blockedStages: [],
    requiredEvidence: [],
    requiredReviews: [],
    humanCheckpointRequired: false,
    approvalPolicy: 'review-required',
    inputRefs: [
      { kind: 'document', ref: 'specs/feat_statistics_20260601/销售分析方案.md' },
      { kind: 'document', ref: 'specs/feat_statistics_20260601/销售分析静态页面.html' }
    ],
    signalRefs: [],
    policyVersion: 'emp-real-chain-20260613',
    inputHash: 'emp-sales-analysis-main-real-chain',
    confidence: 'high',
    reasons: ['Real EMP repository validation from spec through tasks on main partition.'],
    generatedAt
  } as const;

  const spec = await reconcileSpecCollaborationClosure(root, {
    decision,
    generatedAt,
    runId: `emp-main-spec-${runSuffix}`,
    outputCloseRequest: {
      finalSpecRef: 'specs/main/spec.md',
      sectionCloseDeclaration: 'present',
      reviewSignal: 'present',
      blockingBeforePlanCount: 0
    }
  });

  const plan = await reconcilePlanCollaborationClosure(root, {
    decision,
    generatedAt,
    runId: `emp-main-plan-${runSuffix}`,
    outputCloseRequest: {
      finalPlanRef: 'specs/main/plan.md',
      planCloseQualityEvidence: 'present',
      reviewSignal: 'present',
      blockingBeforeTasksCount: 0
    }
  });

  const tasks = await reconcileTasksCollaborationClosure(root, {
    decision,
    generatedAt,
    runId: `emp-main-tasks-${runSuffix}`,
    outputCloseRequest: {
      finalTasksRef: 'specs/main/tasks.md',
      dependencyGraphStatus: 'present',
      validationSignalsStatus: 'present',
      reviewSignal: 'present',
      blockingBeforeExecuteCount: 0
    }
  });

  const result = {
    generatedAt,
    spec: {
      runId: spec.runId,
      health: spec.adjudication.health,
      status: spec.adjudication.stageDecision.status,
      acceptance: spec.adjudication.closureRefs?.specAcceptanceStatus,
      acceptedRef: spec.acceptedSpecRef,
      handoff: spec.adjudication.handoffPacket && {
        fromStage: spec.adjudication.handoffPacket.fromStage,
        toStage: spec.adjudication.handoffPacket.toStage,
        status: spec.adjudication.handoffPacket.status,
        requiredInputRefs: spec.adjudication.handoffPacket.requiredInputRefs
      },
      reasons: spec.adjudication.closureRefs?.reasons
    },
    plan: {
      runId: plan.runId,
      health: plan.adjudication.health,
      status: plan.adjudication.stageDecision.status,
      acceptance: plan.adjudication.closureRefs?.planAcceptanceStatus,
      acceptedRef: plan.acceptedPlanRef,
      handoff: plan.adjudication.handoffPacket && {
        fromStage: plan.adjudication.handoffPacket.fromStage,
        toStage: plan.adjudication.handoffPacket.toStage,
        status: plan.adjudication.handoffPacket.status,
        requiredInputRefs: plan.adjudication.handoffPacket.requiredInputRefs
      },
      reasons: plan.adjudication.closureRefs?.reasons
    },
    tasks: {
      runId: tasks.runId,
      health: tasks.adjudication.health,
      status: tasks.adjudication.stageDecision.status,
      acceptance: tasks.adjudication.closureRefs?.tasksAcceptanceStatus,
      acceptedRef: tasks.acceptedTasksRef,
      handoff: tasks.adjudication.handoffPacket && {
        fromStage: tasks.adjudication.handoffPacket.fromStage,
        toStage: tasks.adjudication.handoffPacket.toStage,
        status: tasks.adjudication.handoffPacket.status,
        requiredInputRefs: tasks.adjudication.handoffPacket.requiredInputRefs
      },
      reasons: tasks.adjudication.closureRefs?.reasons
    }
  };

  console.log(JSON.stringify(result, null, 2));

  assert.equal(result.spec.acceptance, 'accepted');
  assert.equal(result.spec.health, 'ready_for_plan');
  assert.equal(result.plan.acceptance, 'accepted');
  assert.equal(result.plan.health, 'ready_for_tasks');
  assert.equal(result.tasks.acceptance, 'accepted');
  assert.equal(result.tasks.health, 'ready_for_execute');
});

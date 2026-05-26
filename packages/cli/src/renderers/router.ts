import type { AgentRouterDecision } from '@sdd-agent-platform/core/router';

export function renderAgentRouterDecision(decision: AgentRouterDecision): string {
  const domainSummary = decision.capabilityDecision.selectedDomains.map((item) => item.domain).join(',') || 'none';
  const packSummary = decision.capabilityDecision.selectedPacks.map((item) => item.id).join(',') || 'none';
  return [
    `SDD route ${decision.taskId}`,
    '',
    resultSentenceForRoute(decision),
    '',
    'Why:',
    `- ${decision.primaryReason}`,
    `- capability_domains=${domainSummary}; packs=${packSummary}; authority=${decision.capabilityDecision.authority}`,'',
    'Next:',
    `- ${decision.nextAction}`
  ].join('\n');
}

function resultSentenceForRoute(decision: AgentRouterDecision): string {
  if (decision.blockedReason) {
    if (decision.lifecycleGate === 'research-before-implementation') {
      return 'Blocked before implementation research is complete.';
    }
    if (decision.lifecycleGate === 'clarify-before-routing') {
      return 'Blocked before routing.';
    }
    return 'Blocked before validation.';
  }
  if (decision.lifecycleGate === 'direct') {
    return 'Routed through the direct workflow.';
  }
  if (decision.lifecycleGate === 'review-before-sync-back') {
    return 'Routed; validation can run and release readiness may need review.';
  }
  return 'Routed with a lifecycle checkpoint.';
}

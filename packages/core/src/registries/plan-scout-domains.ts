import type { PlanScoutDomain } from '../stage-collaboration.js';

export interface PlanScoutDomainPack {
  id: PlanScoutDomain;
  triggerSignals: string[];
  evidenceToInspect: string[];
  designQuestions: string[];
  riskChecklist: string[];
  validationHooks: string[];
  planSectionsInfluenced: string[];
  outOfScope: string[];
}

export const PLAN_SCOUT_DOMAIN_PACKS: Record<PlanScoutDomain, PlanScoutDomainPack> = {
  'architecture-runtime': {
    id: 'architecture-runtime',
    triggerSignals: ['runtime', 'lifecycle', 'stage', 'handoff', 'close', 'projection', 'state machine'],
    evidenceToInspect: ['runtime contracts', 'stage orchestration', 'projection writers/readers', 'recovery and status paths'],
    designQuestions: ['Who owns accepted truth?', 'Which stage transition changes?', 'What state/event boundary must remain stable?'],
    riskChecklist: ['truth authority drift', 'stale projection', 'handoff mismatch', 'recovery gap'],
    validationHooks: ['stage-flow validation', 'runtime projection assertions', 'status/handoff regression'],
    planSectionsInfluenced: ['Current Implementation Map', 'Target Design Overview', 'Change Topology / Responsibility Boundaries', 'State / Data / Concurrency Design', 'Risk Controls'],
    outOfScope: ['task decomposition', 'implementation patch selection']
  },
  'backend-api': {
    id: 'backend-api',
    triggerSignals: ['API', 'DTO', 'service', 'controller', 'repository', 'error model', 'auth boundary'],
    evidenceToInspect: ['request handlers', 'services', 'DTO/schema definitions', 'repository boundaries', 'API tests'],
    designQuestions: ['Which interface changes?', 'What compatibility or error behavior changes?', 'Where is idempotency required?'],
    riskChecklist: ['contract break', 'authorization leak', 'error semantics drift', 'idempotency gap'],
    validationHooks: ['unit tests', 'contract tests', 'integration tests', 'API compatibility checks'],
    planSectionsInfluenced: ['Change Topology / Responsibility Boundaries', 'Interface / API / Schema Design', 'Validation Strategy', 'Rollout / Rollback / Compatibility'],
    outOfScope: ['frontend interaction design', 'database migration sequencing unless API-visible']
  },
  'frontend-ui': {
    id: 'frontend-ui',
    triggerSignals: ['UI', 'interaction', 'component', 'a11y', 'responsive', 'visual'],
    evidenceToInspect: ['components', 'routes/pages', 'state hooks/stores', 'design system usage', 'UI tests'],
    designQuestions: ['Which user states change?', 'What component boundary is reused?', 'What accessibility and responsive states matter?'],
    riskChecklist: ['state mismatch', 'visual regression', 'a11y regression', 'design system drift'],
    validationHooks: ['browser feature check', 'component tests', 'visual/manual checks', 'a11y checks'],
    planSectionsInfluenced: ['Target Design Overview', 'Change Topology / Responsibility Boundaries', 'Interface / API / Schema Design', 'Validation Strategy'],
    outOfScope: ['backend persistence design unless UI contract depends on it']
  },
  'database-migration': {
    id: 'database-migration',
    triggerSignals: ['schema', 'migration', 'backfill', 'transaction', 'lock', 'index', 'rollback'],
    evidenceToInspect: ['schema files', 'migration framework', 'repository queries', 'transaction boundaries', 'rollback process'],
    designQuestions: ['What data shape changes?', 'How are existing rows handled?', 'What rollback and compatibility window exists?'],
    riskChecklist: ['lock contention', 'partial backfill', 'rollback impossible', 'query regression'],
    validationHooks: ['migration dry run', 'integration tests against real database', 'rollback check', 'query plan/performance check'],
    planSectionsInfluenced: ['State / Data / Concurrency Design', 'Risk Controls', 'Rollout / Rollback / Compatibility', 'Validation Strategy'],
    outOfScope: ['UI copy', 'task wave generation']
  },
  security: {
    id: 'security',
    triggerSignals: ['auth', 'permission', 'secret', 'untrusted input', 'logging', 'supply-chain', 'abuse'],
    evidenceToInspect: ['trust boundaries', 'auth/authz checks', 'input validation', 'secret handling', 'logs and audit trails'],
    designQuestions: ['What trust boundary changes?', 'What user-controlled input enters the system?', 'What sensitive data or secret exposure risk exists?'],
    riskChecklist: ['authorization bypass', 'injection', 'secret leak', 'unsafe logging', 'dependency exposure'],
    validationHooks: ['security-focused tests', 'input validation tests', 'permission matrix checks', 'log redaction checks'],
    planSectionsInfluenced: ['Interface / API / Schema Design', 'Risk Controls', 'Validation Strategy', 'Open Questions / User Decisions'],
    outOfScope: ['offensive exploitation', 'detection evasion']
  },
  performance: {
    id: 'performance',
    triggerSignals: ['latency', 'throughput', 'hot path', 'cache', 'large data', 'queue', 'capacity'],
    evidenceToInspect: ['hot paths', 'queries', 'cache behavior', 'queue workers', 'SLO/budget references', 'load-related tests'],
    designQuestions: ['Which path becomes hotter?', 'What budget or degradation behavior matters?', 'What cache or batching semantics change?'],
    riskChecklist: ['N+1 query', 'cache invalidation bug', 'queue backlog', 'memory pressure', 'slow rollback'],
    validationHooks: ['benchmark', 'profiling', 'query count checks', 'load or soak test where relevant'],
    planSectionsInfluenced: ['Target Design Overview', 'State / Data / Concurrency Design', 'Risk Controls', 'Validation Strategy', 'Rollout / Rollback / Compatibility'],
    outOfScope: ['premature optimization without spec signal']
  },
  'testing-validation': {
    id: 'testing-validation',
    triggerSignals: ['test', 'validation', 'acceptance', 'CI', 'recovery', 'manual check', 'regression'],
    evidenceToInspect: ['existing tests', 'CI scripts', 'manual acceptance paths', 'fixtures', 'recovery and rollback checks'],
    designQuestions: ['What evidence proves the plan worked?', 'What does each evidence type not prove?', 'Which risk requires integration or UI validation?'],
    riskChecklist: ['mock/prod mismatch', 'coverage illusion', 'missing recovery check', 'manual-only critical path'],
    validationHooks: ['focused tests', 'full regression', 'real stage-flow validation', 'manual/browser validation where UI is involved'],
    planSectionsInfluenced: ['Risk Controls', 'Validation Strategy', 'Task-stage Constraints', 'Plan Close Quality Evidence'],
    outOfScope: ['running validation as plan completion evidence']
  }
};

export function getPlanScoutDomainPack(domain: PlanScoutDomain): PlanScoutDomainPack {
  return PLAN_SCOUT_DOMAIN_PACKS[domain];
}

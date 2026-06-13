import type { RuntimeRef, RuntimeScope } from './contracts.js';

export interface SpecRuntimeCloseBoundaryFacts {
  contract: 'sdd-spec-runtime-close-boundary-facts-v1';
  scope: RuntimeScope;
  finalSpecRef: RuntimeRef;
  finalSpecHash: string;
  templateContract: 'sdd-spec-doc-v3';
  blockingBeforePlanCount: number;
  sectionCloseDeclaration: 'present';
  reviewSignal: 'present';
  runtimeTruthOwner: 'Runtime Kernel';
}

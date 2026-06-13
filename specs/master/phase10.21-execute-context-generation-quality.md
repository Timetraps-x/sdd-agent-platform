# Phase 10.21 — Execute Context Generation Quality

## 1. Context

This phase follows the real EMP `feat_statistics_20260613` execute run and the Phase 10.20 artifact-depth gate.

The real run exposed a critical distinction:

```text
Bad direction: make runtime require stronger task metadata contracts.
Better direction: make tasks generation produce better execute-facing context, with runtime as a light guardrail.
```

The platform should not turn `tasks.md` into a schema-first form that agents fill to satisfy runtime. `tasks.md` must remain an AI-ready execution playbook: readable, project-native, and useful for execute.

## 2. Problem Statement

The EMP execute run showed these issues:

1. `tasks.md` was accepted and lifecycle moved to execute, but execute later found task context gaps.
2. The agent repaired `tasks.md` during execute, which changed the current document hash.
3. Runtime still routed to execute even though the accepted tasks artifact no longer matched the current `tasks.md`.
4. Execute close failed on stale accepted tasks, but tasks close was also blocked because lifecycle still thought execute was next.
5. The visible repair loop pushed the design toward stronger metadata fields, which is the wrong product direction.

The root issue is not that runtime lacks enough mandatory fields. The root issue is that task generation, task review, and execute-facing briefing did not reliably produce natural executable context before execute began.

## 3. Target Outcome

Execute should receive task units that are naturally actionable without redesigning plan decisions or patching `tasks.md` during execution.

Runtime should only enforce lightweight safety:

- lifecycle route correctness;
- accepted artifact freshness;
- obvious missing essentials;
- compact repair commands;
- stale artifact diagnostics.

Runtime should not become the primary mechanism that forces quality by requiring large metadata contracts.

## 4. Principles

### 4.1 Refuse runtime strong-contract drift

Do not solve execute quality by adding more required metadata such as large obligation matrices, heavy writable schemas, or dense runtime-only fields.

Minimal structured anchors are acceptable only when they support routing and readability:

- task id;
- task class or readable implementation/validation classification;
- dependency/order;
- validation handoff;
- lightweight failure route;
- source refs where useful.

### 4.2 Improve generation and review first

Quality should come from:

- stronger `tasks-manager` instructions;
- better `tasks-template.md` examples and section prompts;
- `task-review-agent` checking execute usability;
- `execute` consuming natural task context instead of requiring schema-first metadata;
- focused fixtures that show good and bad task briefs.

### 4.3 Runtime remains a light guardrail

Runtime may reject or reroute only when continuing would be unsafe or incoherent, for example:

- accepted `tasks.md` hash differs from the current `tasks.md`;
- no implementation/validation task can be identified;
- dependency graph is impossible;
- validation handoff is absent for implementation work;
- failure route is completely missing.

It should not require every execute-facing detail to be encoded as metadata.

## 5. Scope

### 5.1 In scope for P0

- Add accepted tasks hash drift detection to execute/lifecycle routing.
- Ensure stale current `tasks.md` routes back to tasks repair/close instead of trapping execute.
- Adjust tasks generation surfaces to emphasize readable execute context over schema compliance.
- Relax or reframe execute readiness diagnostics so they prefer natural-language task brief sections before metadata-only fields.
- Add focused regression coverage for stale accepted tasks route.

### 5.2 Out of scope

- Do not add a large task obligation schema.
- Do not require project-specific writable file lists for every task.
- Do not restore removed public lifecycle commands.
- Do not make agent side evidence runtime primary truth.
- Do not force full SDD depth for trivial low-risk tasks.

## 6. Execute Context Quality Standard

A good implementation task should explain in project-native language:

```text
why this task exists
which plan decision it preserves
what to change
what not to change
where to start
what completion evidence is enough
which validation task proves it
where to route failure
```

A good validation task should explain:

```text
which implementation task it validates
which scenario or command to run
what result proves success
what the evidence does not prove
where failure should route
```

These should be readable sections first. Metadata can mirror the essentials, but metadata must not be the main content.

## 7. Implementation Targets

Likely files:

```text
packages/cli/src/commands/execution.ts
packages/core/src/task-execution-contract.ts
packages/core/src/workflow-state/resolve.ts
packages/core/src/workflow-state/latest-eligible-run.ts
templates/tasks-template.md
agents/tasks-manager.md
agents/task-review-agent.md
packages/core/src/instructions.ts
packages/core/src/ai-tools.ts
packages/core/src/sdd-docs/artifact-depth.ts
```

Likely tests:

```text
packages/core/src/task-execution-contract.test.ts
packages/core/src/workflow-state/resolve.test.ts
packages/cli/src/commands/cli-regression.test.ts
packages/core/src/sdd-docs/artifact-depth.test.ts
packages/core/src/instructions.test.ts
packages/core/src/ai-tools.test.ts
```

## 8. P0 Acceptance Criteria

1. After tasks close, if current `specs/<branch>/tasks.md` changes, execute no longer proceeds as if accepted tasks are fresh.
2. The repair route clearly points back to tasks repair/close and does not trap the user between execute close and tasks close.
3. Task readiness prefers readable task context sections and only falls back to minimal metadata anchors.
4. Generated tasks instructions tell agents to write executable context, not runtime forms.
5. Tests cover stale accepted tasks route and readable task context acceptance.
6. Existing public lifecycle remains `spec -> plan -> tasks -> execute -> ship`.
7. No removed command surface is restored.

## 9. Follow-up

After P0, improve real-flow validation:

- run a true LLM `spec -> plan -> tasks -> execute` flow on a non-trivial sample;
- review whether execute starts from task context without repairing `tasks.md`;
- tune examples and reviewers before adding any new runtime hard gate.

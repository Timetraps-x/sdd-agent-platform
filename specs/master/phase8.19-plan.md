# Phase 8.19 Plan — Tasks / Do / Test Sequential Accumulation and Batch Validation Orchestration

## Implementation strategy

1. 扩展 task contract，使 `/sdd:tasks` 能表达 implementation wave 与 validation batch。
2. 将 `verify.md` 渲染为 batch / wave validation plan，而不是仅复制 task validation matrix。
3. 在 runtime / run state 中加入 implementation-vs-verification split 的最小模型。
4. 调整 workflow resolver next-intent，让低风险 batchable task 可以顺序积累实现，到 batch / wave 边界再验证。
5. 强化 `/sdd:do` preflight，避免绕过 dependency、contract gap、affected-file conflict、verify-before-next blocker。
6. 强化 `/sdd:test` wave/batch 语义，让它消费 verify contract、聚合 evidence、调用 whole-wave workflow gate。
7. 保留 test failure repair 为后续 phase，只输出失败状态和扩展点。

## Likely files

### Task contract and parsing

- `packages/core/src/sdd-docs/task-parser.ts`
- `packages/core/src/sdd-docs/task-parser.test.ts`
- `packages/core/src/sdd-docs/document-hashes.ts`
- `templates/tasks-template.md`
- `schemas/contracts/sdd-task-contract.md`
- `packages/cli/src/help.ts`
- `packages/core/src/instructions.ts`
- `packages/core/src/ai-tools.ts`
- `.claude/commands/sdd/tasks.md`

### Verify contract and validation plan

- `packages/core/src/verification/verify-contract.ts`
- `packages/core/src/verification/verify-contract.test.ts`
- `packages/core/src/verification/validation-wave.ts`
- `packages/core/src/verification/validation-wave.test.ts`
- `packages/core/src/verification/test-runtime.ts`
- `packages/core/src/verification/test-runtime.test.ts`

### Runtime state and workflow resolver

- `packages/core/src/run-state/model.ts`
- `packages/core/src/run-state/run-state.ts`
- `packages/core/src/workflow-state/resolve.ts`
- `packages/core/src/workflow-state/resolve.test.ts`
- `packages/core/src/workflow-state/dependencies.ts`
- `packages/core/src/workflow-state/affected-file-conflicts.ts`
- `packages/core/src/status/project-status.ts`

### Gate and CLI UX

- `packages/core/src/workflow-gate/evidence-packet.ts`
- `packages/core/src/workflow-gate/hard-checks.ts`
- `packages/core/src/workflow-gate/policy.ts`
- `packages/cli/src/commands/test.ts`
- `packages/cli/src/commands/verify.ts`
- `packages/cli/src/renderers/workflow.ts`
- `packages/cli/src/commands/cli-regression.test.ts`
- `.claude/commands/sdd/do.md`
- `.claude/commands/sdd/test.md`

## Contract changes

### Per-task fields

```yaml
change_surface: frontend_only | backend_only | full_stack | docs_only | config_only | unknown
implementation_wave: wave-2
validation_batch: ui-render-wave-2
validation_timing: task_end | batch_end | wave_end
requires_verify_before_next: false
```

Rules:

- `validation_timing=batch_end|wave_end` requires `validation_batch` or a top-level validation wave declaration.
- `requires_verify_before_next=true` prevents downstream implementation from crossing that task until validation/gate passes.
- `frontend_only` forbids Maven/Gradle backend build validation unless explicitly elevated by human-approved contract change.
- `change_surface` and validation grouping participate in `tasks_contract_hash`.

### Top-level sections

`tasks.md` should converge on explicit sections:

- Implementation Waves
- Validation Waves / Batches
- Review Gate Declarations
- Task Contract Blocks

`hashTasksContract` already includes some wave/gate semantics; parser/runtime must catch up so hash-significant fields are typed and enforceable.

## Verify contract changes

`verify.md` should include:

```yaml
verification_batches:
  - id: ui-render-wave-2
    timing: batch_end
    tasks:
      - T21
      - T22
      - T23
    change_surface: frontend_only
    acceptance_mapping:
      T21:
        - AC-T21-copy
      T22:
        - AC-T22-image
      T23:
        - AC-T23-copy
    required_artifacts:
      - artifacts/ui-render-wave-2.md
    forbidden_validation:
      - maven_compile
      - gradle_build
    failure_policy:
      repair_flow: deferred
      rerun_scope: pending_design
```

`writeVerifyContract` must support tasks-stage refresh when tasks contract hash changes. `/sdd:test` must not call that refresh path.

## Runtime and next-intent changes

Add or derive minimal runtime projection:

```ts
implementationStatus: 'not_started' | 'running' | 'implemented' | 'blocked';
verificationStatus: 'not_run' | 'pending_batch' | 'ready_for_validation' | 'running' | 'pass' | 'blocked' | 'failed';
validationBatch: string | null;
```

Next-intent rules:

```text
if strict verify-before-next task is implemented but unverified:
  next = sdd test task <task_id>
else if current implementation wave has safe pending tasks:
  next = sdd do task <next_task>
else if validation batch/wave is ready:
  next = sdd test wave <wave> or sdd test batch <batch_id>
else if workflow gate requires human decision:
  next = decision card
else if validation/gate pass and ship readiness scope is satisfied:
  next = sdd ship --dry-run
```

Dependency readiness must distinguish:

- implementation dependency satisfied
- verification dependency satisfied
- ship/release readiness

## Migration strategy

- Existing tasks without new fields default to conservative behavior: `validation_timing=task_end`, `requires_verify_before_next=true` for high-risk/unknown tasks.
- Low-risk docs/frontend-only tasks may be inferred as batchable only when fields are explicit or generated by `/sdd:tasks` under current contract.
- Existing `sdd test task` remains supported.
- Existing `sdd test wave` remains supported and becomes the first target for batch-aware behavior.
- `sdd test batch` can be introduced after wave semantics are stable; 8.19 may initially map batch to wave if CLI scope is constrained.

## Validation plan

- Parser tests for new fields and frontend-only validation forbiddance.
- Verify contract tests for validation batch rendering and hash binding.
- Workflow resolver tests for continue-do vs batch-test next intent.
- `/sdd:do` preflight tests for verify-before-next and dependency readiness.
- Validation wave tests for batch scope, shared evidence mapping, and whole-wave gate decision.
- CLI regression tests for help/rendering/output shape.
- Typecheck and focused Phase 8 regression before full suite.

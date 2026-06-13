# Phase 8.14 Spec — Semantic Hashes and Durable Gap Substrate

## Goal

Make document compatibility and workflow blockers semantic and durable: raw markdown hashes remain useful for audit, but stale/gate decisions use stable contract hashes and queryable runtime gap records.

## Requirements

- Introduce doc hash and contract hash as separate concepts for `spec.md`, `plan.md`, `tasks.md`, and `verify.md`.
- Prioritize `tasks_contract_hash` and `verify_contract_hash` because they directly gate `/sdd:test`, latest eligible selection, and evidence compatibility.
- `tasks_contract_hash` must include task identity, acceptance refs, affected files, dependencies, risk tags, validation requirements, required artifacts, implementation wave declarations, validation wave declarations, and review gate declarations.
- `tasks_contract_hash` must ignore generated timestamps, run ids, physical payload names, generatedAt fields, sync-back notes, runtime status, validation output, implementation notes, and formatting-only markdown changes.
- `verify.md` must bind to `based_on_tasks_contract_hash`; `based_on_tasks_doc_hash` may remain diagnostic only.
- Durable gaps must be runtime records with partition/task/run/stage/gate/source/category/severity/status and evidence/proposal/source refs.
- Status, doctor, task evidence view, and later gates must consume durable gaps as structured blockers or warnings.
- Agent/team/LLM outputs may propose or classify gaps but must not directly close terminal gap state.

## Acceptance criteria

- AC-1: Formatting-only `tasks.md` edits change doc hash but do not change `tasks_contract_hash`.
- AC-2: Task acceptance, affected files, dependencies, risk, validation, artifact, wave, or gate semantics change `tasks_contract_hash`.
- AC-3: `verify.md` binds to `based_on_tasks_contract_hash` and stale inspection uses the contract hash by default.
- AC-4: Latest eligible selection and task evidence view can distinguish doc drift from semantic incompatibility.
- AC-5: Durable gaps are persisted, queryable, and visible in status, doctor, and task evidence view.
- AC-6: Gap terminal states are controlled by runtime/gate policy, not by agent/team/LLM role results.

## Out of scope

- Running validation waves.
- Adding agent-team runtime or LLM advisor execution.
- Applying semantic writeback.
- Making search/projection/status a source of gate truth.

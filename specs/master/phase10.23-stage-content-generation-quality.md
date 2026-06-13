# Phase 10.23 — Stage Content Generation Quality

## 1. Context

Recent real EMP runs showed two different strengths:

- another coding platform generated deeper `spec/plan/tasks/release` analysis, but lacked real execution evidence;
- this platform preserved real accepted refs and task evidence, but runtime handoff and close pressure sometimes pulled agents toward template compliance instead of better content.

This phase absorbs the content-depth strength without moving quality ownership into runtime.

```text
Bad direction: make runtime decide whether a document is excellent.
Better direction: make stage agents generate better semantic artifacts, while runtime keeps lightweight authority and safety guardrails.
```

## 2. Problem Statement

`spec.md`, `plan.md`, and `tasks.md` are the durable semantic artifacts that downstream agents and humans consume:

- `spec.md` should reduce requirement and intent guesswork before plan;
- `plan.md` should reduce design guesswork before tasks and execute;
- `tasks.md` should reduce execution guesswork before implementation and validation.

When templates, instructions, or close gates over-emphasize fixed fields, agents can produce documents that look valid but remain shallow. The failure mode is not missing runtime fields; it is weak generation and weak review pressure.

## 3. Target Outcome

Improve content quality through four surfaces:

1. stage-manager contracts that teach the generation chain;
2. reviewer contracts that find content gaps and provide repairable feedback;
3. templates that act as scaffolds with short examples and anti-examples;
4. instructions and AI-tool projections that keep runtime truth boundaries clear.

Runtime close must continue to consume only final artifact refs/hashes plus lightweight boundary facts. Reviewer side logs and manager side evidence may guide repair, but they do not become runtime primary truth.

## 4. Runtime Boundary

Runtime may still block unsafe continuation:

- canonical artifact missing;
- accepted ref/hash stale;
- lifecycle route broken;
- explicit downstream guesswork remains;
- tasks lack minimal implementation-to-validation handoff;
- dependency or rollback state is unsafe.

Runtime must not block only because:

- content could be more polished;
- a section does not match a preferred phrase;
- an optional quality checklist is incomplete;
- a reviewer finding exists but does not make continuation unsafe;
- the document lacks an obligation matrix or schema-shaped payload.

## 5. P0 Implementation

### 5.1 Stage managers

Update `spec-manager`, `plan-manager`, and `tasks-manager` contracts so each manager owns a concrete content-generation chain:

```text
spec:  surface request -> reframed problem -> real intent -> scope boundary -> AC/evidence target
plan:  code/data fact -> design implication -> technical decision -> risk control -> validation scenario
tasks: plan decision -> work-unit boundary -> dependency/rollback rationale -> completion evidence -> failure route
```

Managers must remove candidate/analyzer wording from final artifacts and keep side evidence separate from runtime truth.

### 5.2 Reviewers

Update `spec-reviewer`, `plan-review-agent`, and `task-review-agent` so reviews focus on repairable content gaps:

- shallow reframing;
- dense-but-shallow technical design;
- checklist-only or schema-first tasks;
- task splitting that tears rollback units;
- validation evidence that lacks expected result;
- design decisions leaked downstream.

Reviewers cannot declare runtime acceptance and cannot make their side logs required runtime evidence.

### 5.3 Templates

Keep required sections stable, but make templates less field-driven and more example-driven:

- add short good/bad guidance near critical chains;
- state that tables and metadata are support structures, not proof of quality;
- emphasize readable substance before close-quality summaries;
- keep parser-sensitive `sdd-task` anchors minimal and supportive.

### 5.4 Projections and stage docs

Update instructions, AI-tool generated entries, registry descriptions, and stage docs to repeat the same authority model:

```text
manager/reviewer/template improve content;
runtime accepts final artifact refs/hashes and lightweight boundary facts;
side evidence is useful but not runtime primary truth.
```

Do not introduce `/loom`, `.loom SQLite`, candidate/analyzer artifact identity, removed public lifecycle surfaces, or runtime-authored Markdown.

## 6. Acceptance Criteria

1. A phase document records the content-quality direction and runtime non-goals.
2. Stage-manager contracts include content-generation chains and final-artifact identity rules.
3. Reviewer contracts emphasize repairable content findings rather than format compliance.
4. Templates include concise good/bad guidance without adding heavy schemas.
5. Generated instructions and AI-tool projections preserve final artifact and runtime truth boundaries.
6. Focused tests pass for instructions, AI tools, starter documents, registry, stage collaboration, artifact depth, and CLI regression.
7. No removed lifecycle command surface is restored.

## 7. Follow-up

After P0, run a real `spec -> plan -> tasks` LLM stage flow against a small feature and compare the artifact substance against earlier EMP runs. Evaluate:

- whether spec reduces plan-side business rediscovery;
- whether plan connects code facts to decisions and validation;
- whether tasks are executable without hidden design work;
- whether runtime still avoids warning-only close traps.

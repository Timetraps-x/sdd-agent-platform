# Phase 9.16 Plan — Command Bundle Routing and Intra-Entry Stage Automation

## Approach

Implement a small command-bundle layer above runtime stages. Keep runtime stages authoritative; use bundle metadata only for Orchestrator/status/instruction/generated-entry projection.

## Steps

1. Add command bundle types and mapping.
2. Update workflow next-intent/status routing to include bundle, target runtime stage, resume mode, canonical command, display command, and bundle-internal auto-advance metadata.
3. Ensure accepted test evidence routes to `goal-verify` before ship readiness when goal verification or truthAlignment is missing.
4. Update instruction payloads and generated Claude Code entries for `/sdd:tasks` and `/sdd:test`.
5. Update CLI help and workflow gate registry text to remove legacy artifact path semantics from the happy path.
6. Add focused regression coverage for bundle mapping, generated entry text, and absence of legacy semantics.
7. Run focused automated checks and build.
8. Run real package install/init/generated slash-entry validation in a clean temp project.

## Constraints

- Do not add `/sdd:verifies` or `/sdd:goal-verify` as generated slash commands.
- Do not expose standalone verifies/goal-verify close commands as user-facing happy-path commands; route internal substages through `sdd tasks close --branch <branch> --target verifies` and `sdd test close --branch <branch> --target goal-verify`.
- Do not let runtime write Markdown.
- Do not reintroduce sync-back as a normal active route.

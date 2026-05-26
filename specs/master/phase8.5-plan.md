# Phase 8.5 Plan — External Capability Source Adapters

## Implementation strategy

1. Extend external source contracts with permissions, provenance, quarantine, compatibility, evidence type, and forbidden authority.
2. Keep built-in sources approved; mark unknown/future adapters explicitly.
3. Add validation for unsafe combinations such as authoritative external completion or missing provenance.
4. Surface source status in runtime registry inspect/validate output.

## Likely files

- `packages/core/src/router/agent-runtime.ts`
- `packages/core/src/registries/capability-sources.ts`
- `packages/core/src/registries/skill-capabilities.ts`
- `packages/core/src/router/runtime-registry.ts`
- `packages/core/src/router/runtime-validation.ts`
- `packages/cli/src/commands/registry/runtime.ts`
- `packages/cli/src/renderers/registry-runtime.ts`

## Research checkpoints

Before adding active host-specific fields for Codex, OpenCode, Figma, or named external skills, research the relevant host/tool behavior. If evidence is insufficient, keep the source as `future_adapter` or `unsupported`.

## Validation plan

- agent runtime validation tests
- registry CLI validation tests
- `npm run sdd -- agent-runtime validate --json`

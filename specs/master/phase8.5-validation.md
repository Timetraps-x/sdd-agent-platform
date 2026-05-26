# Phase 8.5 Validation — External Capability Source Adapters

## Status

PASS — external capability source adapters now declare permission, provenance, quarantine, host compatibility, evidence type, and forbidden-authority boundaries; unsupported host/tool behavior is explicit and validation fails closed for unsafe or incomplete sources.

## Required validation layers

### 1. Source contract coverage

- External sources include permissions, provenance, quarantine, compatibility, evidence type, and forbidden authority.
- Unknown host behavior is represented as unsupported/future adapter.

### 2. Safety checks

- Quarantined source cannot become authoritative.
- Missing provenance is visible.
- External output cannot become workflow truth.

### 3. Validation commands

```powershell
npm run typecheck
npm test -- --test-name-pattern "agent runtime|capability source|quarantine|registry"
npm run sdd -- agent-runtime validate --json
```

Observed evidence:
- Claude Code/Codex/OpenCode/Figma behavior was checked before encoding host-specific semantics; Codex/Figma and named external skills remain unsupported/future/quarantined where evidence is insufficient.
- `node --test --import tsx "packages/core/src/router/route-sdd-task.test.ts" "packages/core/src/registries/registries.test.ts"` passed 23/23.
- `node --test --import tsx --test-name-pattern "Phase 6 runtime|Phase 6.3 project agent runtime config" "packages/cli/src/commands/cli-regression.test.ts"` passed 2/2.
- `npm run typecheck` passed.
- `npm run sdd -- agent-runtime validate --json` returned `valid=true`.
- `npm run sdd -- capability-sources list` showed 13 sources, including `codex_host_future` denied, `figma_design_future` required/future, and `ui_ux_pro_max_external` quarantined.

## Completion rule

Mark PASS only after unsafe external source configurations fail closed and researched/unsupported host states are explicit.

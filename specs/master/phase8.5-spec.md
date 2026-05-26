# Phase 8.5 Spec — External Capability Source Adapters

## Goal

Model external skills, tools, hosts, and design systems as permissioned, provenance-backed capability sources/adapters instead of copying them into baseline packs or giving them lifecycle authority.

## Source classes

- Claude Code skills/commands/subagents.
- Codex skills/commands or equivalent host projections.
- OpenCode skills/commands or equivalent host projections.
- Figma and design tooling.
- UI/UX specialist skills such as `ui-ux-pro-max`.
- MCP tools, CLI tools, project/user-global materials, and open-source prompt/agent packs.

## Requirements

- Sources declare permissions, provenance, quarantine status, host compatibility, allowed evidence type, allowed use, and forbidden authority.
- Unknown or unverified host behavior is represented as unsupported/future adapter, not guessed.
- External output is advisory or candidate evidence until accepted by SDD runtime evidence policy.
- Runtime validation reports unsafe/quarantined/missing-provenance sources.

## Acceptance criteria

- AC-1: External source contract includes permission/provenance/quarantine/compatibility/authority fields.
- AC-2: Quarantined sources cannot be routed as authoritative.
- AC-3: Missing provenance or unknown host behavior is visible in validation.
- AC-4: External sources cannot override lifecycle gates.

## Out of scope

- Downloading or executing external packs.
- Copying external prompt content into baseline packs.
- Making host-specific UX core truth.

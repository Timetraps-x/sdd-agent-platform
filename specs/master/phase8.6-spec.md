# Phase 8.6 Spec — Capability Routing and Progressive Disclosure Runtime

## Goal

Make professional capabilities actively inform task routing and context/material selection while keeping disclosure scoped, explainable, and bounded by lifecycle risk.

## Requirements

- Routing selects professional domains and baseline packs from task stage, risk, affected files, stack evidence, validation needs, uncertainty, and context budget.
- Routing records selected domains, selected packs, considered/rejected external sources, reasons, evidence requirements, and permission ceiling.
- Progressive disclosure prevents all packs from loading by default.
- Capability route output is advisory/evidence-planning and cannot complete stages or pass gates.

## Acceptance criteria

- AC-1: Simple tasks select a narrow capability set.
- AC-2: UI/UX, security, DB/data, release, frontend, backend, and testing tasks trigger relevant domains.
- AC-3: Rejected external sources include reasons.
- AC-4: Route JSON includes capability decision detail.
- AC-5: Lifecycle risk authority remains separate.

## Out of scope

- Running external tools.
- Accepting capability output as validation PASS.
- Replacing command-team runtime.

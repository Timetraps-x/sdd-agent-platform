# Phase 9.23 Tasks — Runtime Surface Cleanup and Authority Reset

## Tasks

### T1 — Define removed surfaces

Boundary: enumerate active/legacy sync-back and old artifact surfaces that must not appear in new entries.

Acceptance:
- Covers help, errors, status, instructions, generated commands, skills, guides, doctor/status diagnostics.
- Includes `sync-back` and old artifact path patterns.

### T2 — Mark historical-only references

Boundary: document how Phase 9.8/9.10 historical sync-back records may be referenced without becoming active routes.

Acceptance:
- Historical records are explicitly superseded.
- No recovery/replay/apply route is preserved.

### T3 — Define runtime authority reset

Boundary: state that runtime consumes submitted refs/content/hash and writes SQLite only.

Acceptance:
- Runtime write boundary excludes `.md`.
- Agent/host Markdown production boundary is explicit.

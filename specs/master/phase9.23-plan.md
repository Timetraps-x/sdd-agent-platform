# Phase 9.23 Plan — Runtime Surface Cleanup and Authority Reset

## Approach

Document the cleanup boundary before any implementation. Treat `sync-back` and old artifact flags as removed user-facing surfaces, not compatibility targets.

## Steps

1. Update Phase 9 outline with Phase 9.23-9.30 continuation.
2. Define old-surface negative scope.
3. Define runtime authority reset for submitted `.md` refs/content/hash.
4. Update phase index/status with Phase 9.23 as the first new planned phase.
5. Ensure later phase docs depend on this cleanup baseline.

## Constraints

- Do not implement code in this phase.
- Do not expose sync-back as diagnostic, replay, recovery, inspect, apply, or close.
- Keep historical records marked superseded only.

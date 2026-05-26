# Phase 8.20 — Host Subagent Timeout UX and Background Fallback Hardening

## Status

planned

## Purpose

真实 Claude Code host subagent 在 foreground 模式下可能长时间无 stdout。当前 SDD 能在 timeout 后把结果包装成 `TIMED_OUT` artifact 并保持非权威边界，但用户体验上容易被误判为“卡死”。本 phase 记录后续优化，不在当前 pass 修复。

## Scope

- Foreground host invocation progress visibility.
- Timeout graceful termination + forced kill policy.
- Timeout artifact/runtime projection continuity.
- Low-risk workflow 不默认被真实 foreground host subagent 阻塞。
- Background/resident worker guidance for long-running advisory evidence.

## Non-goals

- 不改变 subagent evidence authority。
- 不让 timed-out evidence 推进 workflow gate。
- 不把真实 host eval 放进默认 deterministic eval。
- 不修复具体模型/gateway provider 性能问题。

## Linked documents

- `../phase8.20-spec.md`
- `../phase8.20-plan.md`
- `../phase8.20-tasks.md`
- `../phase8.20-validation.md`

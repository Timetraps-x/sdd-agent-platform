# Phase 8.10 Workflow UX and AI Host Adapter Contract

## 1. 定位

Phase 8.10 优化 SDD 在 Claude Code、Codex、OpenCode 等 AI coding hosts 中的 workflow UX。core/runtime 应表达 host-neutral workflow intent 和 canonical CLI command；具体 host adapter 再投影为 `/sdd`、Codex command、OpenCode command 或其他入口。

本阶段同时统一 inspection-vs-gate exit semantics 和 human/agent-facing Why/Next 输出，避免正常 lifecycle gap 被用户或 agent 误解为命令失败。

## 2. 依赖

- depends_on: Phase 8.9 Capability Visibility in Status, Doctor and Ship
- blocks: Phase 10 Code Graph Signals consumers
- required_by: Phase 10 optional graph signal consumers and future host adapters

## 3. 范围

- 定义 host-neutral workflow intent：next_stage、next_intent、canonical_command、blocking/gate semantics、evidence requirement。
- 扩展 host adapter contract，表达 host id、intent projection、permission projection、artifact return contract、unsupported behavior、exit semantics、provenance mapping、forbidden authority。
- Claude Code adapter 可以投影到 `/sdd` / `/sdd:plan` 等当前入口；Codex/OpenCode 行为不明确时先调研再落字段。
- inspection/navigation 命令默认 successful inspection => exit 0；gate/execution 命令 fail/blocked => non-zero。
- status/tasks/sync-back/ship/gap renderers 统一 Why/Next。

## 4. 非目标

- 不把 core 绑定到 Claude Code slash commands。
- 不新增大量 host-specific workflow 命令。
- 不让 Codex/OpenCode/Figma 未调研能力进入 active adapter。
- 不改变 `sdd test task` 和 `sdd ship --dry-run` 作为 gate 命令的非零语义。

## 5. 交付物

- `specs/master/phase8.10-spec.md`
- `specs/master/phase8.10-plan.md`
- `specs/master/phase8.10-tasks.md`
- `specs/master/phase8.10-validation.md`
- host-neutral workflow intent contract
- AI host adapter projection contract
- exit-code regression tests
- Why/Next renderer cleanup

## 6. 验收标准

- `sdd status` 缺 plan/tasks 时输出 lifecycle state 和 next intent，但默认 exit 0。
- `sdd test task` FAIL/BLOCKED 仍 exit 1。
- `sdd ship --dry-run` BLOCKED 仍 exit 1。
- core next 不输出单一 host 专属入口作为唯一 truth。
- Claude Code/Codex/OpenCode adapter contract 明确支持、unsupported 或 future_adapter 状态。
- 默认文本输出避免“命令失败但继续”的误导叙事。

## 7. 可被下游引用的产物

- `specs/master/phases/phase-8.10-workflow-ux-ai-host-adapter-contract.md`
- `specs/master/phase8.10-spec.md`
- `specs/master/phase8.10-plan.md`
- `specs/master/phase8.10-tasks.md`
- `specs/master/phase8.10-validation.md`
- host-neutral workflow intent and host adapter contract

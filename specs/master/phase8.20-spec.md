# Phase 8.20 Spec — Host Subagent Timeout UX and Background Fallback Hardening

## Goal

降低真实 host subagent 在 foreground 模式下长时间无输出带来的“卡住感”，同时保持 Phase 8 已确立的 evidence/advisory 权威边界：subagent 可以产出候选证据和诊断摘要，但不能推进 lifecycle、stage completion、sync-back 或 ship gate。

本 phase 是 Phase 8.19 之后、Phase 10 Code Graph Signals 之前的后续小阶段；本次仅登记，暂不实现。

## Requirements

- `sdd subagents run` foreground 模式必须在 host invocation 开始、等待中、即将 timeout、timeout 后给出可见状态。
- timeout 后必须先尝试 graceful termination，再在短 grace period 后强制终止仍未退出的 host 进程。
- timeout 结果必须继续写入 `TIMED_OUT` 的 `sdd-result` artifact，并进入 artifact ingestion / runtime projections。
- `TIMED_OUT` / `FAILED` subagent evidence 必须保持 non-authoritative / evidence-candidate，不能成为 latest eligible、validation PASS、sync-back apply 或 ship readiness 的依据。
- 低风险 direct/compact 工作流不应默认被真实 foreground host subagent 阻塞；高风险/full/research/security 可显式启用或路由到 background/resident worker。
- 用户可见输出必须清楚区分：host 正在运行、host timeout、证据已记录、主工作流未通过。
- eval 必须覆盖真实 host 可用但未按时返回、host 命令不可用、host 返回有效 `sdd-result` 三种路径。

## Acceptance criteria

- AC-1: Foreground host invocation 在无 stdout 的等待期间仍能输出 bounded progress/diagnostic 状态，避免用户误判为 SDD 卡死。
- AC-2: timeout 后存在 SIGTERM + grace period + forced kill 的明确策略，且不会无限等待 host 进程。
- AC-3: `TIMED_OUT` host result 会被写入 artifact、payload、attachment、ingestion 和 subagent projections。
- AC-4: `TIMED_OUT` / failed subagent result 不会进入 latest eligible selection，也不会关闭 workflow/test/ship gate。
- AC-5: route/next-intent 对低风险任务默认不要求真实 foreground host subagent；需要 subagent 时优先说明 background/resident worker 选项。
- AC-6: CLI/JSON 输出能同时呈现 summary refs、deep-read refs、host timeout reason、non-authoritative boundary 和 next action。
- AC-7: focused tests 和一个短超时真实-host eval 均能证明不会卡死、不会假 PASS。

## Out of scope

- 改变 subagent evidence 的权威等级。
- 让 external/user/global skills 获得 stage/sync-back/ship authority。
- 引入 Phase 10 code graph gate。
- 默认为所有任务启动真实 host subagent。
- 修复当前环境的模型/gateway 性能或 provider 路由问题。

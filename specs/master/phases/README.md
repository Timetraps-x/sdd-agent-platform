# Phase Artifacts Index

本目录保存当前分支的独立 phase artifact。每个小 phase 都有自己的文件，执行过程中可以独立调整目标、范围、非目标、交付物、验收标准、依赖与下游引用。

总方案和架构文档只引用这些 artifact，不复制完整内容，避免 phase 内容在多个文档中漂移。

## Phase 1

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 1.0 | [phase-1.0-lifecycle-research.md](phase-1.0-lifecycle-research.md) | [status](PHASE_STATUS.md) | Lifecycle Decision Model 调研、对比与定稿 |
| 1.1 | [phase-1.1-architecture-baseline.md](phase-1.1-architecture-baseline.md) | [status](PHASE_STATUS.md) | 架构基线 |
| 1.2 | [phase-1.2-runtime-skeleton.md](phase-1.2-runtime-skeleton.md) | [status](PHASE_STATUS.md) | Runtime 骨架 |
| 1.3 | [phase-1.3-contract-templates-adapters.md](phase-1.3-contract-templates-adapters.md) | [status](PHASE_STATUS.md) | Contract / Templates / Adapters Pack |
| 1.4 | [phase-1.4-commands-agents-workflows.md](phase-1.4-commands-agents-workflows.md) | [status](PHASE_STATUS.md) | Commands / Agents / Workflows Pack |
| 1.5 | [phase-1.5-sdd-parser-task-model.md](phase-1.5-sdd-parser-task-model.md) | [status](PHASE_STATUS.md) | SDD 文档读取与 Task 模型 |
| 1.6 | [phase-1.6-artifact-delegation-contract.md](phase-1.6-artifact-delegation-contract.md) | [status](PHASE_STATUS.md) | Artifact 与 Delegation Contract |
| 1.7 | [phase-1.7-claude-code-command-integration.md](phase-1.7-claude-code-command-integration.md) | [status](PHASE_STATUS.md) | Claude Code 命令接入 |
| 1.8 | [phase-1.8-single-task-loop.md](phase-1.8-single-task-loop.md) | [status](PHASE_STATUS.md) | 单 Task 执行闭环 |
| 1.9 | [phase-1.9-goal-verify-doctor.md](phase-1.9-goal-verify-doctor.md) | [status](PHASE_STATUS.md) | Goal-level Verify 与 Doctor 加固 |
| 1.10 | [phase-1.10-real-project-trial.md](phase-1.10-real-project-trial.md) | [status](PHASE_STATUS.md) | 真实项目验收试跑 |

## Phase 2

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 2.0 | [phase-2.0-ai-tool-entry-projection.md](phase-2.0-ai-tool-entry-projection.md) | [status](PHASE_STATUS.md) | AI 工具入口投影执行基线与小阶段拆分 |
| 2.1 | [phase-2.1-global-cli-install.md](phase-2.1-global-cli-install.md) | [status](PHASE_STATUS.md) | 全局 CLI 安装与 package/bin 硬化 |
| 2.2 | [phase-2.2-ai-tool-adapter-registry.md](phase-2.2-ai-tool-adapter-registry.md) | [status](PHASE_STATUS.md) | AI Tool Adapter Registry 与 Claude Code Adapter |
| 2.3 | [phase-2.3-init-update-generated-entries.md](phase-2.3-init-update-generated-entries.md) | [status](PHASE_STATUS.md) | Init / Update Generated Entries 闭环 |
| 2.4 | [phase-2.4-instruction-api-thin-entries.md](phase-2.4-instruction-api-thin-entries.md) | [status](PHASE_STATUS.md) | Instruction API 与薄入口改造 |
| 2.5 | [phase-2.5-detector-registry.md](phase-2.5-detector-registry.md) | [status](PHASE_STATUS.md) | Detector Registry 与 Mixed Stack 识别 |
| 2.6 | [phase-2.6-doctor-drift-check.md](phase-2.6-doctor-drift-check.md) | [status](PHASE_STATUS.md) | Doctor Drift Check 与 Update Check 模式 |
| 2.7 | [phase-2.7-entry-projection-e2e.md](phase-2.7-entry-projection-e2e.md) | [status](PHASE_STATUS.md) | 安装到入口投影 E2E 验收 |
| 2.8 | [phase-2.8-workflow-ux-status-syncback.md](phase-2.8-workflow-ux-status-syncback.md) | [status](PHASE_STATUS.md) | Workflow UX / Status / Run Inspect / Sync-back Hardening |
| 2.9 | [phase-2.9-claude-code-workflow-command-hardening.md](phase-2.9-claude-code-workflow-command-hardening.md) | [status](PHASE_STATUS.md) | Claude Code Workflow Command Hardening |
| 2.10 | [phase-2.10-init-onboarding-scaffold-hardening.md](phase-2.10-init-onboarding-scaffold-hardening.md) | [status](PHASE_STATUS.md) | Init Onboarding Scaffold Hardening |
| 2.11 | [phase-2.11-artifact-run-hygiene-hardening.md](phase-2.11-artifact-run-hygiene-hardening.md) | [status](PHASE_STATUS.md) | Artifact UX and Run Hygiene Hardening |

## Phase 3

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 3.0 | [phase-3.0-platform-extension-baseline.md](phase-3.0-platform-extension-baseline.md) | [status](PHASE_STATUS.md) | Platform Extension Baseline |
| 3.1 | [phase-3.1-tool-capability-registry-baseline.md](phase-3.1-tool-capability-registry-baseline.md) | [status](PHASE_STATUS.md) | Tool / Capability Registry Baseline |
| 3.2 | [phase-3.2-tool-plugin-loading-contract.md](phase-3.2-tool-plugin-loading-contract.md) | [status](PHASE_STATUS.md) | Tool / Plugin Loading Contract |
| 3.3 | [phase-3.3-delegation-queue-contract.md](phase-3.3-delegation-queue-contract.md) | [status](PHASE_STATUS.md) | Delegation Queue Contract |
| 3.4 | [phase-3.4-delegation-state-machine.md](phase-3.4-delegation-state-machine.md) | [status](PHASE_STATUS.md) | Delegation State Machine |
| 3.5 | [phase-3.5-worker-adapter-contract.md](phase-3.5-worker-adapter-contract.md) | [status](PHASE_STATUS.md) | Worker Adapter Contract |
| 3.6 | [phase-3.6-artifact-result-ingestion.md](phase-3.6-artifact-result-ingestion.md) | [status](PHASE_STATUS.md) | Artifact Result Ingestion |
| 3.7 | [phase-3.7-worktree-isolation-contract.md](phase-3.7-worktree-isolation-contract.md) | [status](PHASE_STATUS.md) | Worktree Isolation Contract |
| 3.8 | [phase-3.8-worktree-lifecycle-manager.md](phase-3.8-worktree-lifecycle-manager.md) | [status](PHASE_STATUS.md) | Worktree Lifecycle Manager |
| 3.9 | [phase-3.9-task-graph-planner.md](phase-3.9-task-graph-planner.md) | [status](PHASE_STATUS.md) | Task Graph Planner |
| 3.10 | [phase-3.10-wave-planner.md](phase-3.10-wave-planner.md) | [status](PHASE_STATUS.md) | Wave Planner |
| 3.11 | [phase-3.11-background-executor.md](phase-3.11-background-executor.md) | [status](PHASE_STATUS.md) | Background Executor |
| 3.12 | [phase-3.12-wave-executor.md](phase-3.12-wave-executor.md) | [status](PHASE_STATUS.md) | Wave Executor |
| 3.13 | [phase-3.13-local-run-index.md](phase-3.13-local-run-index.md) | [status](PHASE_STATUS.md) | Local Run Index |
| 3.14 | [phase-3.14-governance-policy.md](phase-3.14-governance-policy.md) | [status](PHASE_STATUS.md) | Governance Policy |
| 3.15 | [phase-3.15-workflow-entrypoint-unification.md](phase-3.15-workflow-entrypoint-unification.md) | [status](PHASE_STATUS.md) | Workflow Entrypoint Unification |

## Phase 4

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 4.0 | [phase-4.0-npm-package-distribution.md](phase-4.0-npm-package-distribution.md) | [status](PHASE_STATUS.md) | NPM Package Distribution / Public Install Baseline |
| 4.1 | [phase-4.1-package-metadata-hardening.md](phase-4.1-package-metadata-hardening.md) | [status](PHASE_STATUS.md) | Package Metadata Hardening |
| 4.2 | [phase-4.2-package-contents-install-smoke.md](phase-4.2-package-contents-install-smoke.md) | [status](PHASE_STATUS.md) | Package Contents and Install Smoke |
| 4.3 | [phase-4.3-npm-publish-dry-run-runbook.md](phase-4.3-npm-publish-dry-run-runbook.md) | [status](PHASE_STATUS.md) | NPM Publish Dry-run and Human Runbook |
| 4.4 | [phase-4.4-public-publish-adoption.md](phase-4.4-public-publish-adoption.md) | [status](PHASE_STATUS.md) | Public Publish and Adoption |

## Phase 5

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 5.0 | [phase-5.0-source-architecture-localization.md](phase-5.0-source-architecture-localization.md) | [status](PHASE_STATUS.md) | SDD Harness Engineering Reframe and Contract Freeze：完成定位重构、contract freeze、no-OS guardrail 和拆分路线 |
| 5.1 | [phase-5.1-context-risk-output-harness.md](phase-5.1-context-risk-output-harness.md) | [status](PHASE_STATUS.md) | Context / Risk / Output Harness：branch context、risk extraction、autonomy decision、输出结构 |
| 5.2 | [phase-5.2-workflow-agent-registry-harness.md](phase-5.2-workflow-agent-registry-harness.md) | [status](PHASE_STATUS.md) | Workflow / Agent Registry Harness：workflow gate、agent registry、slash command agent evidence |
| 5.3 | [phase-5.3-task-graph-run-evidence-harness.md](phase-5.3-task-graph-run-evidence-harness.md) | [status](PHASE_STATUS.md) | Task Graph / Run Evidence Harness：task graph、agent_fit、verification availability、run evidence、verifier |
| 5.4 | [phase-5.4-managed-assets-query-status-harness.md](phase-5.4-managed-assets-query-status-harness.md) | [status](PHASE_STATUS.md) | Managed Assets / Query Status Harness：managed manifest、doctor drift、status/doctor/run inspect/debug 边界 |
| 5.5 | [phase-5.5-eval-learning-context-pack-harness.md](phase-5.5-eval-learning-context-pack-harness.md) | [status](PHASE_STATUS.md) | Eval / Learning / Context Pack Harness：ERP trial eval、HarnessLearning、Project Context Pack |
| 5.6 | [phase-5.6-phase7-graph-handoff-hardening.md](phase-5.6-phase7-graph-handoff-hardening.md) | [status](PHASE_STATUS.md) | Phase 7 Graph Handoff Hardening：graph-ready harness metadata，不实现图谱 |
| 5.7 | [phase-5.7-hardening-regression-gate.md](phase-5.7-hardening-regression-gate.md) | [status](PHASE_STATUS.md) | Hardening / Regression Gate：真实 ERP 回归、agent evidence 叙事、对外 demo 对比 |
| 5.8 | [phase-5.8-semantic-document-contracts.md](phase-5.8-semantic-document-contracts.md) | [status](PHASE_STATUS.md) | Semantic Document Contracts：spec 需求契约、plan 技术方案桥接、tasks 执行证据契约 |
| 5.9 | [phase-5.9-task-contract-parser-inspect.md](phase-5.9-task-contract-parser-inspect.md) | [status](PHASE_STATUS.md) | Task Contract Parser / Inspect：task refs、agent/artifact/verification/autonomy 字段进入 runtime 可见性 |
| 5.10 | [phase-5.10-document-chain-verify-doctor.md](phase-5.10-document-chain-verify-doctor.md) | [status](PHASE_STATUS.md) | Document Chain Verify / Doctor：spec -> plan -> tasks -> artifacts 的验收链路检查 |

## Phase 6

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 6.0 | [phase-6.0-agent-skill-runtime-harness.md](phase-6.0-agent-skill-runtime-harness.md) | [status](PHASE_STATUS.md) | Agent / Skill / Team Runtime Harness：借鉴 Oh My OpenAgent/OpenCode 等开源轮子的 agent team/category/model/background/skill/team-mode 机制，但由 SDD contract、risk gate、evidence、tool permission 和 host adapter 控制，不重造 OpenCode/Claude Code/plugin/MCP/team runtime |
| 6.1 | [phase-6.1-resident-agent-worker-runtime.md](phase-6.1-resident-agent-worker-runtime.md) | [status](PHASE_STATUS.md) | Resident Agent Worker Runtime：在 Phase 6.0 router/team metadata 之上增加 worker claim、lease、heartbeat、status、inspect、run evidence 和 doctor stale visibility，不实现 daemon/tmux/远程 worker fleet |
| 6.2 | [phase-6.2-rc-stabilization.md](phase-6.2-rc-stabilization.md) | [status](PHASE_STATUS.md) | RC Stabilization：在后续大型 runtime 扩展前收口 core/CLI/test 维护边界、CLI UX、package hygiene 和 release-candidate validation，不扩新功能 |
| 6.3 | [phase-6.3-declarative-agent-skill-capability-runtime.md](phase-6.3-declarative-agent-skill-capability-runtime.md) | [status](PHASE_STATUS.md) | Declarative Agent/Skill Capability Runtime：将内置 agent/skill/source catalog 扩展为 built-in + project-config merged registry，支持非内置 agent/skill 的可校验调度，不导入任意 prompt |
| 6.4 | [phase-6.4-spec-partition-entry.md](phase-6.4-spec-partition-entry.md) | [status](PHASE_STATUS.md) | Spec Partition Entry：`/sdd:spec` 作为工作流分区入口，解析当前 Git branch 或显式 branch，`status` 只读查看分区状态，支持 spec revision/stale 检测 |
| 6.5 | [phase-6.5-parallel-branch-run-isolation.md](phase-6.5-parallel-branch-run-isolation.md) | [status](PHASE_STATUS.md) | Parallel Branch Run Isolation：run 绑定 partition/gitBranch/task/document snapshot，partition+task 查找 latest run，并保护 stale/wrong-branch/affectedFiles 冲突 |
| 6.6 | [phase-6.6-documentation-information-architecture.md](phase-6.6-documentation-information-architecture.md) | [status](PHASE_STATUS.md) | Documentation Information Architecture：冻结文档分类、迁移风险、runtime/generated/archive 边界和验证门禁，真实安装运行 SDD workflow 产出证据 |
| 6.7 | [phase-6.7-token-budget-output-dedup-runtime.md](phase-6.7-token-budget-output-dedup-runtime.md) | [status](PHASE_STATUS.md) | Token Budget and Output Dedup Runtime：集中 CLI JSON/compact 输出路径，减少 runtime renderer/instruction/evidence 重复输出，不改变机器可读合同 |
| 6.8 | [phase-6.8-project-document-language-runtime.md](phase-6.8-project-document-language-runtime.md) | [status](PHASE_STATUS.md) | Project Document Language Runtime：使用同一个项目级 `docs_language` 控制 SDD 文档 prose，runtime/CLI/JSON/contract 继续英文稳定 |
| 6.9 | [phase-6.9-runtime-trust-fast-path-hardening.md](phase-6.9-runtime-trust-fast-path-hardening.md) | [status](PHASE_STATUS.md) | Runtime Trust Layer and Fast Path Hardening：CER/PROV/attestation/policy 证据可信模型、真实项目 PASS 证据质量、policy-backed coverage、per-delegation routing、invocation ledger、sync-back 单调状态、doctor trust checks、命令 profiling/derived fast path 和 team-mode cost routing |
| 6.10 | [phase-6.10-context-budget-runtime-log-workers.md](phase-6.10-context-budget-runtime-log-workers.md) | [status](PHASE_STATUS.md) | Context Budget Runtime and Non-authoritative Log Workers：context profile、hash-backed evidence summary、context build、命令输出摘要、非权威 log worker/subagent 边界和输出预算回归 |

## Phase 7

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 7.0 | [phase-7.0-core-runtime-modularization.md](phase-7.0-core-runtime-modularization.md) | [status](PHASE_STATUS.md) | Core Runtime Modularization：已完成 package-local build、explicit core subpath exports、domain façade、CLI/core import boundary、doctor/router/routing/CLI registry 职责拆分和 CLI-owned doctor renderer，为代码知识图谱前置稳定模块边界 |
| 7.1 | [phase-7.1-runtime-architecture-storage-v2-research.md](phase-7.1-runtime-architecture-storage-v2-research.md) | [status](PHASE_STATUS.md) | Runtime Architecture and Storage v2 Research：优先调研 runtime source of truth、SQLite/specs/evidence 三层边界和 7.2 implementation handoff，不实现迁移 |
| 7.2 | [phase-7.2-runtime-storage-v2-implementation.md](phase-7.2-runtime-storage-v2-implementation.md) | [status](PHASE_STATUS.md) | Runtime Storage v2 Implementation：SQLite-first runtime state、branch-scoped evidence、旧 run directory 核心语义退出 |
| 7.3 | [phase-7.3-workflow-state-resolver-performance-read-path.md](phase-7.3-workflow-state-resolver-performance-read-path.md) | [status](PHASE_STATUS.md) | Workflow State Resolver and Performance Read Path：统一 status/tasks/doctor/sync-back 状态解析和 fast path |
| 7.4 | [phase-7.4-verification-contract-architecture.md](phase-7.4-verification-contract-architecture.md) | [status](PHASE_STATUS.md) | Verification Contract Architecture：`/sdd:verifies`、`verify.md`、V0-V4、task/group/release 级验证契约 |
| 7.5 | [phase-7.5-test-runtime-evidence-execution.md](phase-7.5-test-runtime-evidence-execution.md) | [status](PHASE_STATUS.md) | Test Runtime and Evidence Execution：`/sdd:test`、测试结果结构化、branch evidence、verify judgment 边界 |
| 7.6 | [phase-7.6-agent-capability-upgrade.md](phase-7.6-agent-capability-upgrade.md) | [status](PHASE_STATUS.md) | Agent Capability Upgrade：通过 agent/skill/material/capability routing 支撑规范对齐、不确定性收敛、性能分析和验证设计 |
| 7.7 | [phase-7.7-command-scoped-team-runtime.md](phase-7.7-command-scoped-team-runtime.md) | [status](PHASE_STATUS.md) | Command-scoped Team Runtime：将 team mode 抽象为 command role profile、summary/evidence contract、角色独立性和 token/context telemetry |
| 7.8 | [phase-7.8-syncback-ship-observability.md](phase-7.8-syncback-ship-observability.md) | [status](PHASE_STATUS.md) | Sync-back Approval, Ship and Observability：approval card、`/sdd:ship`、`release.md`、statusline/progress、doctor fast/deep 和 recover guidance |

## Phase 8

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 8.0 | [phase-8.0-code-knowledge-graph-baseline.md](phase-8.0-code-knowledge-graph-baseline.md) | [status](PHASE_STATUS.md) | 已由 Phase 8 Coding Runtime Convergence 与 Phase 11 Code Graph Signals 取代；保留为历史 graph baseline provenance，不再作为当前 Phase 8 执行目标 |
| 8.1 | [phase-8.1-verifies-centered-lifecycle-agent-team-separation.md](phase-8.1-verifies-centered-lifecycle-agent-team-separation.md) | [status](PHASE_STATUS.md) | Verifies-centered lifecycle、`/sdd:test` verify contract advancement、agent-team authority separation 和 Phase 8.1 风险矩阵报告 |
| 8.2 | [phase-8.2-risk-workflow-enforcement-human-readable-gates.md](phase-8.2-risk-workflow-enforcement-human-readable-gates.md) | [status](PHASE_STATUS.md) | Risk workflow enforcement matrix、pre-test/pre-sync-back gate consistency、human-readable gate output、subagent 非授权边界、sync-back/ship readiness 语义和 external taxonomy 精度收敛 |
| 8.3 | [phase-8.3-professional-capability-domain-contract.md](phase-8.3-professional-capability-domain-contract.md) | [status](PHASE_STATUS.md) | Professional Capability Domain Contract：建立 solution/architecture/backend/frontend/DB/testing/security/performance/observability/release/UI-UX 等专业能力域契约 |
| 8.4 | [phase-8.4-sdd-native-baseline-capability-packs.md](phase-8.4-sdd-native-baseline-capability-packs.md) | [status](PHASE_STATUS.md) | SDD-native Baseline Capability Packs：为 required professional domains 提供 thin but useful、渐进披露、非 host-specific projection 的 baseline packs |
| 8.5 | [phase-8.5-external-capability-source-adapters.md](phase-8.5-external-capability-source-adapters.md) | [status](PHASE_STATUS.md) | External Capability Source Adapters：将 Claude Code/Codex/OpenCode/Figma/UI-UX/MCP/open-source skills 建模为 permissioned、provenance-backed、quarantine-aware sources/adapters |
| 8.6 | [phase-8.6-capability-routing-progressive-disclosure.md](phase-8.6-capability-routing-progressive-disclosure.md) | [status](PHASE_STATUS.md) | Capability Routing and Progressive Disclosure Runtime：让 professional capabilities 参与 task route/context selection，并控制材料按需加载 |
| 8.7 | [phase-8.7-capability-evidence-boundaries-test-runtime.md](phase-8.7-capability-evidence-boundaries-test-runtime.md) | [status](PHASE_STATUS.md) | Capability Evidence Boundaries and Test Runtime：将 capability output 分类为 accepted/candidate/quarantined/diagnostic evidence，接入 `sdd test task` 但不直接 PASS |
| 8.8 | [phase-8.8-sync-back-capability-gate.md](phase-8.8-sync-back-capability-gate.md) | [status](PHASE_STATUS.md) | Sync-back Capability Gate：sync-back inspect/apply 消费 capability readiness，但只由 accepted runtime evidence 和 policy 写回完成态 |
| 8.9 | [phase-8.9-capability-visibility-doctor-ship.md](phase-8.9-capability-visibility-doctor-ship.md) | [status](PHASE_STATUS.md) | Capability Visibility in Status, Doctor and Ship：在 status/doctor/ship 展示 capability health、source safety、evidence readiness 和 release-critical gaps |
| 8.10 | [phase-8.10-workflow-ux-ai-host-adapter-contract.md](phase-8.10-workflow-ux-ai-host-adapter-contract.md) | [status](PHASE_STATUS.md) | Workflow UX and AI Host Adapter Contract：host-neutral workflow intent、canonical CLI、Claude Code/Codex/OpenCode adapter projection、inspection-vs-gate exit semantics 和 Why/Next 输出 |
| 8.11 | [phase-8.11-workflow-memory-authority-sync-back-canonicalization.md](phase-8.11-workflow-memory-authority-sync-back-canonicalization.md) | [status](PHASE_STATUS.md) | Workflow Memory Authority and Sync-back Canonicalization：runtime.sqlite 作为结构化 workflow memory 权威，branch evidence 保存唯一 payload，sync_back_decisions 成为 sync-back 当前状态事实源 |
| 8.12 | [phase-8.12-latest-eligible-run-task-centric-read-model.md](phase-8.12-latest-eligible-run-task-centric-read-model.md) | [status](PHASE_STATUS.md) | Latest Eligible Run and Task-centric Evidence Read Model：统一 latest eligible selector、document compatibility、task evidence view 和 Evidence Lookup / FTS-lite |
| 8.13 | [phase-8.13-workflow-document-ownership-ux-repartition.md](phase-8.13-workflow-document-ownership-ux-repartition.md) | [status](PHASE_STATUS.md) | Workflow Document Ownership and UX Repartition：`/sdd:tasks` owns tasks/verify/waves/gates，`/sdd:test` consumes verify，普通 UX 移除机械 `/sdd:syncback` |
| 8.14 | [phase-8.14-semantic-hashes-durable-gap-substrate.md](phase-8.14-semantic-hashes-durable-gap-substrate.md) | [status](PHASE_STATUS.md) | Semantic Hashes and Durable Gap Substrate：doc hash 与 contract hash 双轨，durable gaps 成为 runtime 可查询 blocker |
| 8.15 | [phase-8.15-agent-team-evidence-proposal-advisor-substrate.md](phase-8.15-agent-team-evidence-proposal-advisor-substrate.md) | [status](PHASE_STATUS.md) | Agent-Team Evidence / Proposal / LLM Advisor Substrate：agent-team 输出 evidence/proposal/advisory，不拥有 lifecycle authority |
| 8.16 | [phase-8.16-hybrid-workflow-gate-runtime.md](phase-8.16-hybrid-workflow-gate-runtime.md) | [status](PHASE_STATUS.md) | Hybrid Workflow Gate Runtime：deterministic hard checks + LLM advisor + runtime policy synthesis 产出 `WorkflowGateDecision` |
| 8.17 | [phase-8.17-validation-test-review-gate-separation.md](phase-8.17-validation-test-review-gate-separation.md) | [status](PHASE_STATUS.md) | Validation / Test / Review Gate Separation：validation waves、acceptance evidence map 与 review gates 消费 workflow-gate runtime |
| 8.18 | [phase-8.18-workflow-ux-migration-phase11-readiness.md](phase-8.18-workflow-ux-migration-phase11-readiness.md) | [status](PHASE_STATUS.md) | Workflow UX Consolidation, Migration, and Future Graph Readiness：收口普通 UX、legacy compatibility、real-case validation 与 Phase 11 advisory-only graph readiness |
| 8.19 | [phase-8.19-tasks-do-test-sequential-batch-orchestration.md](phase-8.19-tasks-do-test-sequential-batch-orchestration.md) | [status](PHASE_STATUS.md) | Tasks / Do / Test Sequential Accumulation and Batch Validation Orchestration：三段职责重编排，支持顺滑串行推进与 batch/wave 验证，暂不引入并行 do 或完整 repair flow |
| 8.20 | [phase-8.20-host-subagent-timeout-ux-hardening.md](phase-8.20-host-subagent-timeout-ux-hardening.md) | [status](PHASE_STATUS.md) | Host Subagent Timeout UX and Background Fallback Hardening：真实 host subagent foreground timeout、progress visibility、graceful termination 与 background fallback guidance |
| 8.21 | [phase-8.21-runtime-truth-and-gate-correctness-p0.md](phase-8.21-runtime-truth-and-gate-correctness-p0.md) | [status](PHASE_STATUS.md) | Runtime Truth and Gate Correctness P0：修复 T1-only ship、test 状态污染、gate scope、sync-back proposed 状态与 observed/accepted truth 解释 |
| 8.22 | [phase-8.22-terminal-replay-and-delegation-liveness.md](phase-8.22-terminal-replay-and-delegation-liveness.md) | [status](PHASE_STATUS.md) | Terminal Replay and Delegation Liveness：terminal delegation replay 幂等、新 attempt、retry metadata 与 dead-loop recovery |
| 8.23 | [phase-8.23-accepted-evidence-set-selection-pointer.md](phase-8.23-accepted-evidence-set-selection-pointer.md) | [status](PHASE_STATUS.md) | Accepted Evidence Set and Selection Pointer：保留 hash，分离 latest written payload 与 gate accepted evidence selection |
| 8.24 | [phase-8.24-runtime-performance-validation-observability.md](phase-8.24-runtime-performance-validation-observability.md) | [status](PHASE_STATUS.md) | Runtime Performance and Validation Observability：拆分 elapsed/active/waiting/validation/blocked duration，补齐 test_steps 与性能诊断 |
| 8.25 | [phase-8.25-migration-recovery-ux-mixed-0.4x-projects.md](phase-8.25-migration-recovery-ux-mixed-0.4x-projects.md) | [status](PHASE_STATUS.md) | Migration and Recovery UX for Mixed 0.4.x Projects：识别 legacy contract/path/hash drift，输出安全迁移与 replay plan |
| 8.26 | [phase-8.26-validation-evidence-cache-batch-performance.md](phase-8.26-validation-evidence-cache-batch-performance.md) | [status](PHASE_STATUS.md) | Validation Evidence Cache and Batch Performance：为 deterministic batch validation 建立安全 cache/reuse 与 evidence mapping |
| 8.27 | [phase-8.27-failure-repair-contract.md](phase-8.27-failure-repair-contract.md) | [status](PHASE_STATUS.md) | Failure Repair Contract：分类 contract/implementation/validation/artifact/environment/gate/migration repair 并驱动 next-intent recovery |
| 8.28 | [phase-8.28-full-lifecycle-professional-capability-adoption.md](phase-8.28-full-lifecycle-professional-capability-adoption.md) | [status](PHASE_STATUS.md) | Full Lifecycle Professional Capability Adoption：让专业能力从 spec 到 ship 全生命周期影响决策，但不获得 gate authority |

## Phase 9

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 9.0 | [phase-9.0-agent-team-sdd-stage-collaboration-runtime.md](phase-9.0-agent-team-sdd-stage-collaboration-runtime.md) | [status](PHASE_STATUS.md) | Agent-Team SDD Stage Collaboration Runtime：风险驱动的阶段协作控制平面，总体目标和边界 |
| 9.1 | [phase-9.1-spec-to-plan-stage-collaboration-runtime-mvp.md](phase-9.1-spec-to-plan-stage-collaboration-runtime-mvp.md) | [status](PHASE_STATUS.md) | Spec-to-Plan Stage Collaboration Runtime MVP：先跑 spec control loop，并生成 runtime-owned spec -> plan handoff |
| 9.2 | [phase-9.2-plan-to-tasks-stage-collaboration-runtime.md](phase-9.2-plan-to-tasks-stage-collaboration-runtime.md) | [status](PHASE_STATUS.md) | Plan-to-Tasks Stage Collaboration Runtime：plan-manager/team 产出 plan 与证据，runtime closure 后生成 plan -> tasks handoff |
| 9.3 | [phase-9.3-tasks-to-verifies-stage-collaboration-runtime.md](phase-9.3-tasks-to-verifies-stage-collaboration-runtime.md) | [status](PHASE_STATUS.md) | Tasks-to-Verifies Stage Collaboration Runtime：tasks-manager/team 产出 tasks 与证据，runtime closure 后生成 tasks -> verifies handoff |
| 9.4 | [phase-9.4-verifies-to-do-stage-collaboration-runtime.md](phase-9.4-verifies-to-do-stage-collaboration-runtime.md) | [status](PHASE_STATUS.md) | Verifies-to-Do Stage Collaboration Runtime：verifies-manager/team 产出 verify contract 与证据，runtime closure 后生成 verifies -> do handoff |
| 9.5 | [phase-9.5-do-to-test-stage-collaboration-runtime.md](phase-9.5-do-to-test-stage-collaboration-runtime.md) | [status](PHASE_STATUS.md) | Do-to-Test Stage Collaboration Runtime：implementer/reviewer/team 产出代码变更与证据，runtime closure 后生成 do -> test handoff |
| 9.6 | [phase-9.6-test-to-goal-verify-stage-collaboration-runtime.md](phase-9.6-test-to-goal-verify-stage-collaboration-runtime.md) | [status](PHASE_STATUS.md) | Test-to-Goal-Verify Stage Collaboration Runtime：test/validator team 产出测试证据，runtime closure 后生成 test -> goal-verify handoff |
| 9.7 | [phase-9.7-goal-verify-to-sync-back-stage-collaboration-runtime.md](phase-9.7-goal-verify-to-sync-back-stage-collaboration-runtime.md) | [status](PHASE_STATUS.md) | Goal-Verify Stage Collaboration Runtime：历史实现曾生成 goal-verify -> sync-back handoff；9.11 起 active downstream 改为 truthAlignment -> ship gate |
| 9.8 | [phase-9.8-sync-back-to-ship-stage-collaboration-runtime.md](phase-9.8-sync-back-to-ship-stage-collaboration-runtime.md) | [status](PHASE_STATUS.md) | Superseded Sync-Back Baseline：保留真实 LLM baseline，不再作为 AI coding happy-path stage |
| 9.9 | [phase-9.9-ship-stage-collaboration-runtime.md](phase-9.9-ship-stage-collaboration-runtime.md) | [status](PHASE_STATUS.md) | Ship Stage Collaboration Runtime：ship-manager/team 产出 readiness evidence，runtime 通过 truthAlignment/reconciliation gate 记录 final readiness truth |
| 9.10 | [phase-9.10-full-stage-chain-runtime-closure.md](phase-9.10-full-stage-chain-runtime-closure.md) | [status](PHASE_STATUS.md) | Historical Full Stage Chain Runtime Closure：固化 9-stage 真实 LLM baseline、chain read model 与 Markdown immutability 边界 |
| 9.11 | [phase-9.11-remove-sync-back-stage.md](phase-9.11-remove-sync-back-stage.md) | [status](PHASE_STATUS.md) | Remove Sync-Back Stage：从 active topology、CLI/status/instructions happy path 移除 sync-back |
| 9.12 | [phase-9.12-truth-alignment-runtime-projection.md](phase-9.12-truth-alignment-runtime-projection.md) | [status](PHASE_STATUS.md) | Truth Alignment Runtime Projection：用 SQLite projection 表示 accepted reality 与 declared truth 的一致性 |
| 9.13 | [phase-9.13-truth-reconciliation-evidence-selection.md](phase-9.13-truth-reconciliation-evidence-selection.md) | [status](PHASE_STATUS.md) | Truth Reconciliation and Evidence Selection：追加式纠偏、accepted evidence pointer、stale/superseded/quarantine 隔离 |
| 9.14 | [phase-9.14-ship-gate-truth-alignment.md](phase-9.14-ship-gate-truth-alignment.md) | [status](PHASE_STATUS.md) | Ship Gate from Truth Alignment：ship 不再消费 sync-back handoff，而是消费 aligned/reconciled truth |
| 9.15 | [phase-9.15-eight-stage-real-llm-validation.md](phase-9.15-eight-stage-real-llm-validation.md) | [status](PHASE_STATUS.md) | Eight-Stage Real LLM Validation：clean real LLM chain 验证 8-stage 到 ship_ready 且 runtime 不写 Markdown |
| 9.16 | [phase-9.16-command-bundle-routing-intra-entry-stage-automation.md](phase-9.16-command-bundle-routing-intra-entry-stage-automation.md) | [status](PHASE_STATUS.md) | Command Bundle Routing and Intra-Entry Stage Automation：`/sdd:tasks` 映射 tasks+verifies，`/sdd:test` 映射 test+goal-verify，并支持 bundle/targetRuntimeStage/resumeMode 路由 |
| 9.17 | [phase-9.17-lifecycle-risk-entry-authority.md](phase-9.17-lifecycle-risk-entry-authority.md) | [status](PHASE_STATUS.md) | Lifecycle/Risk Entry Authority：仅 `/sdd` 与 `/sdd:spec` 拥有生命周期/风险决策权，其他 `/sdd:*` 只做 stage-local semantic binding |
| 9.18 | [phase-9.18-stage-route-binding-re-entry-rules.md](phase-9.18-stage-route-binding-re-entry-rules.md) | [status](PHASE_STATUS.md) | Stage Route Binding and Re-entry Rules：定义 `/sdd:do T1` 与 `/sdd:do 做登录` 等语义绑定、歧义、边界扩张和回流规则 |
| 9.19 | [phase-9.19-runtime-sqlite-contract-projection-p0.md](phase-9.19-runtime-sqlite-contract-projection-p0.md) | [status](PHASE_STATUS.md) | Runtime SQLite Contract Projection P0：Markdown 承载语义合约/证据，SQLite 承载 runtime mutable projection/event |
| 9.20 | [phase-9.20-accepted-evidence-selection-gate-authority-unification.md](phase-9.20-accepted-evidence-selection-gate-authority-unification.md) | [status](PHASE_STATUS.md) | Accepted Evidence Selection and Gate Authority Unification：gate 只消费 runtime-selected accepted evidence set，不消费 raw directory contents |
| 9.21 | [phase-9.21-truth-reconciliation-routing-minimal-rework-frontier.md](phase-9.21-truth-reconciliation-routing-minimal-rework-frontier.md) | [status](PHASE_STATUS.md) | Truth Reconciliation Routing and Minimal Rework Frontier：truth drift 路由到 owner stage 和最小受影响 frontier，避免默认全链路重跑 |
| 9.22 | [phase-9.22-phase9-target-effects-real-validation-matrix.md](phase-9.22-phase9-target-effects-real-validation-matrix.md) | [status](PHASE_STATUS.md) | Phase 9 Target Effects and Real Validation Matrix：用真实 CLI/generated-entry/LLM-style stage-flow 验证 Phase 9 目标效果 |
| 9.23 | [phase-9.23-runtime-surface-cleanup-and-authority-reset.md](phase-9.23-runtime-surface-cleanup-and-authority-reset.md) | [status](PHASE_STATUS.md) | Runtime Surface Cleanup and Authority Reset：清理新入口中的 sync-back / old artifact 语义，并重置 runtime-only authority 边界 |
| 9.24 | [phase-9.24-six-bundle-internal-stage-graph.md](phase-9.24-six-bundle-internal-stage-graph.md) | [status](PHASE_STATUS.md) | Six-Bundle User Model and Internal Stage Graph：用户可见六 bundle 与内部八 runtime stage 的映射、续跑和显示规则 |
| 9.25 | [phase-9.25-runtime-current-state-authority.md](phase-9.25-runtime-current-state-authority.md) | [status](PHASE_STATUS.md) | Runtime Current-State Authority：生命周期、task、validation-unit、gate、accepted evidence current state 由 SQLite 持有 |
| 9.26 | [phase-9.26-contract-projections-and-stale-cascade.md](phase-9.26-contract-projections-and-stale-cascade.md) | [status](PHASE_STATUS.md) | Contract Projections and Stale Cascade：task/validation-unit projections、source refs/hash、schema/projector version 与 stale cascade |
| 9.27 | [phase-9.27-evidence-graph-selection-pointer-authority.md](phase-9.27-evidence-graph-selection-pointer-authority.md) | [status](PHASE_STATUS.md) | Evidence Graph and Selection Pointer Authority：accepted evidence set、selection pointer freshness 与 rejected/superseded/quarantined/stale 隔离 |
| 9.28 | [phase-9.28-manager-team-context-capability-contracts.md](phase-9.28-manager-team-context-capability-contracts.md) | [status](PHASE_STATUS.md) | Manager, Team, Context, and Capability Contracts：stage-manager、agent-team、context pack、capability registry 的职责和权限边界 |
| 9.29 | [phase-9.29-advisory-nextintent-status-projection.md](phase-9.29-advisory-nextintent-status-projection.md) | [status](PHASE_STATUS.md) | Advisory NextIntent and Status Projection：nextIntent 作为建议而非强制 gate，并统一 status/instructions/slash/CLI 投影字段 |
| 9.30 | [phase-9.30-unified-entries-and-real-validation.md](phase-9.30-unified-entries-and-real-validation.md) | [status](PHASE_STATUS.md) | Unified Entries and Real Validation：统一 slash/CLI/instruction do/test/ship 入口，并通过真实 CLI/generated-entry/stage-manager flow 验证 |
| 9.31 | [phase-9.31-document-hash-boundary-and-metadata-simplification.md](phase-9.31-document-hash-boundary-and-metadata-simplification.md) | [status](PHASE_STATUS.md) | Document Hash Boundary and Metadata Simplification：拆分 raw/normalized/contract hash、accepted dependency edge、current observed state，并简化 Markdown runtime metadata |
| 9.32 | [phase-9.32-risk-lifecycle-active-runtime-contract-p0.md](phase-9.32-risk-lifecycle-active-runtime-contract-p0.md) | [status](PHASE_STATUS.md) | Risk Lifecycle Graph and Active Runtime Contract P0：风险-生命周期 graph、Active Runtime Contract projections、graph-aware status/instructions/doctor、stage-local preflight-first |
| 9.33 | [phase-9.33-artifact-governance-and-evidence-hygiene.md](phase-9.33-artifact-governance-and-evidence-hygiene.md) | [status](PHASE_STATUS.md) | Artifact Governance and Evidence Hygiene：证据权威分层、PASS command output 默认不生成、test-index artifact 移除/read-model-only、derived/legacy diagnostic ref 不可满足 primary gate |

## Phase 10

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 10.0 | [phase-10.0-architecture-regularization-workflow-stall-reduction.md](phase-10.0-architecture-regularization-workflow-stall-reduction.md) | [status](PHASE_STATUS.md) | Architecture Regularization and Workflow Stall Reduction：把 architecture/stage 文档方向落为严格 Phase 10.1-10.8 实现顺序 |
| 10.x | [phase-10.x-implementation-gap-map.md](phase-10.x-implementation-gap-map.md) | [status](PHASE_STATUS.md) | Implementation Gap Map：汇总代码与 architecture/stage/model/algorithm 文档的理念不一致，并按严格实现顺序映射到 Phase 10.1-10.8 |
| 10.1 | [phase-10.1-thin-projection-reader-skeleton.md](phase-10.1-thin-projection-reader-skeleton.md) | [status](PHASE_STATUS.md) | Thin Projection Reader Skeleton：先提供 projection-read-first 最小 authority read/render 边界 |
| 10.2 | [phase-10.2-runtime-adapter-kernel-boundary.md](phase-10.2-runtime-adapter-kernel-boundary.md) | [status](PHASE_STATUS.md) | Runtime Adapter / Runtime Kernel Boundary：side-effect command -> typed request -> kernel decision -> state write |
| 10.3 | [phase-10.3-command-effect-taxonomy-basic-command-obligation.md](phase-10.3-command-effect-taxonomy-basic-command-obligation.md) | [status](PHASE_STATUS.md) | Command Effect Taxonomy + Basic CommandObligation：建立 effect 分类、required command、legality result |
| 10.4 | [phase-10.4-kernel-decision-point-base-ledger.md](phase-10.4-kernel-decision-point-base-ledger.md) | [status](PHASE_STATUS.md) | KernelDecisionPoint Base Ledger：为 candidate、selection、blocker、repair 提供可引用裁决账本 |
| 10.5 | [phase-10.5-accepted-evidence-selection.md](phase-10.5-accepted-evidence-selection.md) | [status](PHASE_STATUS.md) | Accepted Evidence Selection：统一 `candidate -> selected_for_evaluation -> accepted_selection` |
| 10.6 | [phase-10.6-handoff-fsm-plan-stage-vertical-slice.md](phase-10.6-handoff-fsm-plan-stage-vertical-slice.md) | [status](PHASE_STATUS.md) | Handoff FSM + Plan-stage Vertical Slice：accepted_selection -> accepted_handoff -> graph advance |
| 10.7 | [phase-10.7-stagewave-wave-obligations-do-test-checkpoint.md](phase-10.7-stagewave-wave-obligations-do-test-checkpoint.md) | [status](PHASE_STATUS.md) | StageWave / Wave-aware Obligations / Do-Test Checkpoint：durable wave、assignment、checkpoint unlock |
| 10.8 | [phase-10.8-spec-coordination-and-projection-drift-closure.md](phase-10.8-spec-coordination-and-projection-drift-closure.md) | [status](PHASE_STATUS.md) | Spec Coordination + Full Projection Drift Closure：spec entrance 与 generated/status/instructions/doctor/ai-tools drift 收口 |

## Phase 11

| Phase | Artifact | Status | 定位 |
|---|---|---|---|
| 11.0 | [phase-11.0-code-graph-signals.md](phase-11.0-code-graph-signals.md) | [status](PHASE_STATUS.md) | Code Graph Signals：原 Phase 10 后移，提供 changed refs、impact、public API、fanout、impacted tests、confidence 和 reasons 等可选图谱信号 |

## 引用规则

- phase 的可执行边界以本目录下对应文件为准。
- 每个 phase 的 `spec / plan / tasks / validation` 必须按 phase 短命名留存在 `specs/master/`，例如 `phase1.0-spec.md`。
- 顶层 `spec.md / plan.md / tasks.md / validation.md` 只作为索引入口，不作为可覆盖的执行文档。
- phase 执行中如果目标、范围或验收变化，优先更新对应 phase artifact，再同步该 phase 命名的 spec/plan/tasks/validation。
- 上游总方案和架构文档只维护索引、顺序和关键原则，不复制每个 phase 的完整细节。

## 命名与位置规范

- 每个小 phase 一个独立 artifact，统一放在 `specs/master/phases/`。
- 文件命名使用 `phase-<major>.<minor>-<kebab-title>.md`，例如 `phase-1.5-sdd-parser-task-model.md`。
- `docs/research/` 和 `docs/architecture/` 只维护战略、架构原则和 phase artifact 索引；不作为具体 phase 的执行边界。
- phase 命名执行文档放在 `specs/master/`，命名为 `phase<major>.<minor>-<spec|plan|tasks|validation>.md`。

## Phase Artifact 必备结构

每个 phase artifact 至少包含：

1. 定位
2. 依赖
3. 范围
4. 非目标
5. 交付物
6. 验收标准
7. 可被下游引用的产物

## 依赖元数据语义

- `depends_on`：当前 phase 的直接前置 phase，只列必须完成后才能进入本 phase 的 artifact。
- `blocks`：当前 phase 直接阻塞的下游 phase，必须等于其他 phase `depends_on` 中直接引用当前 phase 的反向集合。
- `required_by`：当前产物的直接消费者，语义与 `blocks` 保持一致；跨大阶段的未来消费者不要混入当前 phase dependency graph。phase 完成状态见 `PHASE_STATUS.md`。
- `next_phase_candidate`：用于表达 Phase 1.10 之后可能进入的下一大阶段，不参与 Phase 1 内部倒置检查。
- 依赖图只表达直接依赖，不写 transitive closure；需要传递关系时由图遍历推导。

## Phase 1 直接依赖矩阵

| Phase | depends_on | blocks / required_by |
|---|---|---|
| 1.0 | `[]` | 1.1, 1.10 |
| 1.1 | 1.0 | 1.2, 1.3, 1.4, 1.7, 1.10 |
| 1.2 | 1.1 | 1.3, 1.5, 1.6, 1.7, 1.8, 1.10 |
| 1.3 | 1.1, 1.2 | 1.4, 1.5, 1.6, 1.9, 1.10 |
| 1.4 | 1.1, 1.3 | 1.7, 1.8, 1.9, 1.10 |
| 1.5 | 1.2, 1.3 | 1.7, 1.8, 1.9, 1.10 |
| 1.6 | 1.2, 1.3 | 1.8, 1.9, 1.10 |
| 1.7 | 1.1, 1.2, 1.4, 1.5 | 1.8, 1.9, 1.10 |
| 1.8 | 1.2, 1.4, 1.5, 1.6, 1.7 | 1.9, 1.10 |
| 1.9 | 1.3, 1.4, 1.5, 1.6, 1.7, 1.8 | 1.10 |
| 1.10 | 1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9 | `[]` |

## 文档引用关系

- `docs/research/自建_SDD_subagent_工作流平台方案.md`：维护总体路线、Phase 1 小阶段索引和 Phase 2/3/4 战略边界。
- `docs/architecture/sdd-agent-platform-architecture.md`：维护架构边界、contract 总览、Phase 1 路线映射和 Phase 2/3/4 接入点。
- `docs/research/lifecycle-decision-model-research.md`：维护 Phase 1.0 的 lifecycle decision research、Baseline 对比、Final Model、routing algorithm 和 architecture handoff。
- `specs/master/phases/*.md`：维护每个小 phase 的目标、范围、非目标、交付物、验收标准和直接依赖。
- `specs/master/phase*-{spec,plan,tasks,validation}.md`：维护每个 phase 的执行 spec、plan、tasks 和 validation，按 phase 短命名留存。
- `specs/master/spec.md`、`specs/master/plan.md`、`specs/master/tasks.md`、`specs/master/validation.md`：只维护索引，不承载可被覆盖的当前 phase 内容。
- 下游文档引用上游产物时使用 artifact 路径，不复制完整 phase 内容。
- `specs/master/phases/PHASE_STATUS.md`：维护每个 phase 的执行状态，完成验证后必须更新。

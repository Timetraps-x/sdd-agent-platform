# Phase 8.23 Spec — Accepted Evidence Set and Selection Pointer

## 背景

现有 hash 模型解决的是 artifact payload 完整性、可追溯性、不可静默覆盖问题。真实项目中重复 artifact hash 明显，但真正的 bug 不是 hash 本身，而是 gate truth 使用 `active` payload 作为 accepted evidence，导致“最新写入”和“已接受证据”混淆。

## 目标模型

### ArtifactPayload

不可变物理 payload：

- payloadId
- runId/sourceRunId
- logicalRef
- physicalPayloadPath
- digest
- status: active/candidate/superseded/legacy

### EvidenceSet

一次 gate 接受的 evidence closure：

- evidenceSetId
- branchSlug
- scopeKind: task/batch/wave/sync_back/ship
- scopeId
- sourceRunId
- documentContractHashes
- gateDecisionId
- status: candidate/accepted/rejected/superseded

### EvidenceSetItem

- evidenceSetId
- payloadId
- logicalRef
- role
- required: boolean
- digestAtSelection

### SelectionPointer

当前 accepted truth 指针：

- branchSlug
- scopeKind
- scopeId
- selectedEvidenceSetId
- selectedAt
- selectedByGateDecisionId
- reason

## 功能需求

### FR-1 Gate packet 消费 selection

`buildWorkflowGateEvidencePacket()` 必须优先通过 selection pointer resolve accepted evidence set。只有当前 scope 没有 selection 时，才允许 legacy fallback。

### FR-2 Gate PASS 更新 selection

workflow gate PASS 时创建 accepted evidence set，并更新 selection pointer。BLOCKED/FAILED 只能创建 candidate/rejected evidence set，不更新 accepted pointer。

### FR-3 Active 不等于 accepted

`artifact_payloads.status=active` 只用于最新写入 UX，不参与 gate PASS 判定。

### FR-4 Digest drift scoped to selected set

digest drift 只检查 selection pointer 引用的 items。未被选择的旧 payload drift 进入 doctor warning，不阻塞当前 task gate。

### FR-5 Legacy fallback

旧 runtime 无 evidence set 时：

- 根据 latest eligible run + required artifacts 构造 virtual evidence set；
- 标记 `source=legacy_active_payloads`；
- doctor 建议运行 migration/rebuild。

## 不变量

- Hash 必须保留；它是 payload integrity guard。
- Selection pointer 是可变指针；payload 是不可变事实。
- Gate decision 是 selection pointer 变更的唯一 authority。
- Candidate/quarantined/advisory evidence 不得进入 accepted set，除非有 deterministic/policy-backed acceptance。

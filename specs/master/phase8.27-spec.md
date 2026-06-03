# Phase 8.27 Spec — Failure Repair Contract

## 背景

当前 blocked gap 把多类失败混在一起：artifact 缺失、delegation terminal、validation command 不可执行、contract drift、真实代码验证失败、环境缺失。没有 repair contract 时，status 容易反复推荐同一个失败动作。

## Repair types

- `contract_repair`：spec/plan/tasks/verify contract 不一致。
- `implementation_repair`：代码行为/编译/测试失败。
- `validation_command_repair`：verify command 不可执行或设计错误。
- `artifact_repair`：required artifact missing/digest drift/result block invalid。
- `environment_repair`：JDK/Maven/Node/env/external service 缺失。
- `gate_policy_repair`：gate policy inputs 不满足。
- `migration_repair`：legacy 0.4.x document/runtime mismatch。

## Repair record

```ts
interface RepairRecord {
  repairId: string;
  branchSlug: string;
  taskId?: string;
  repairType: RepairType;
  repairOfRunId?: string;
  repairOfGateDecisionId?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'superseded';
  affectedTasks: string[];
  blockers: string[];
  recommendedCommands: string[];
  requiredEvidence: string[];
  createdAt: string;
  resolvedAt?: string;
}
```

## 功能需求

### FR-1 Classifier

每个 hard check / test failure / doctor issue 必须映射到 repair type。

### FR-2 Next intent repair routing

如果有 open blocking repair：status 推荐 repair path，而不是重复原 do/test。

### FR-3 Repair closure

repair resolved 条件必须是新的 accepted evidence/gate decision，不是手工关闭文本。

### FR-4 Repair visibility

Gap report 输出 repair type、owner、next command、required evidence。

## 不变量

- Repair record 不代表成功；只有 accepted evidence 可关闭。
- LLM/subagent 可以建议 repair，但不能 resolve repair。
- Sync-back/ship 必须检查 open blocking repairs。

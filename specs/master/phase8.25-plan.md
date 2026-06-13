# Phase 8.25 Plan — Migration and Recovery UX for Mixed 0.4.x Projects

## 1. Detector

新增 doctor check 或 workflow recovery helper：

```ts
interface MixedVersionRecoveryIssue {
  kind: 'legacy_artifact_ref' | 'missing_contract_hash' | 'non_executable_validation' | 'strict_stale_contract_drift' | 'legacy_syncback_state';
  severity: 'info' | 'warn' | 'blocking';
  file?: string;
  taskId?: string;
  current?: string;
  expected?: string;
  safeFixAvailable: boolean;
}
```

## 2. Recovery plan renderer

CLI 输出：

- summary；
- safe mechanical fixes；
- requires evidence replay；
- exact next commands。

可接入：

- `sdd doctor --latest-only`
- `sdd status`
- 可选 `sdd recover plan --branch <branch>`

## 3. Artifact ref canonicalization diagnostics

实现 helper：

- 输入 `specs/<branch>/artifacts/x.md`。
- 输出 canonical `artifacts/x.md`。
- 标记为 mechanical path contract fix。
- 不直接修改，除非 fixer dry-run/apply 被显式调用。

## 4. Strict stale reason refinement

文件：`workflow-state/latest-eligible-run.ts`、document hash helpers。

- rejection reason 从 generic `strict_stale` 扩展为 hash dimension。
- status text 保持简洁，JSON 输出详细。

## 5. Optional fixer

如果本 phase 实现 fixer：

- dry-run 默认。
- `--apply` 需要显式用户命令。
- 修改前生成 patch preview。
- 不处理业务语义。

## 风险

- 迁移 UX 不能绕过 correctness；所有修复都应让用户重新产生 accepted evidence。
- legacy compatibility mapping 只能用于诊断，不应成为长期 gate fallback。

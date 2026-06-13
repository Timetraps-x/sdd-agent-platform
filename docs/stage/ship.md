# Ship Stage 技术文档

## 1. 文档边界

本文定义固定五阶段 public lifecycle 中的 `ship` stage。

```text
spec -> plan -> tasks -> execute -> ship
```

`ship` 是上线前 readiness / closure / gate surface，不等于实际发布动作，不执行 push、tag、deploy 或外部发布。

## 2. Stage 定位

`ship` 消费 execute close 后的 accepted evidence、checkpoint result、truth alignment 和 readiness projections，判断当前 branch 是否可以进入人工或自动发布前确认。

`ship` 不替代 execute 运行验证，不补写 implementation evidence，不把 release summary 当成 runtime truth。

## 3. 输入

| 输入 | 说明 |
|---|---|
| execute accepted evidence refs | implementation / review / validation / checkpoint / evidence-judgment 的 accepted refs |
| truthAlignment projection | execute closure 产生的 declared truth 与 accepted reality 对齐状态 |
| release readiness evidence | ship-validator / release-reviewer / ship-manager 候选 evidence |
| lifecycle graph state | 当前 branch 的 legal next action / blocker route |

## 4. 输出

| 输出 | 说明 |
|---|---|
| ship readiness artifact | 出货前检查结果 |
| release review artifact | release impact / rollback / final risk review |
| ship manager closure request | ship close 候选请求 |
| ship_ready health | runtime 接受 ship close 后的最终 lifecycle health |

Ship evidence 写入：

```text
.sdd/runs/<branch>/ship/*.md
```

## 5. Gate 规则

Ship 必须阻塞以下情况：

- execute 尚未 close；
- truthAlignment 非 aligned；
- execute accepted evidence refs stale；
- validation / checkpoint / evidence judgment 存在 blocking gap；
- release review 或 readiness evidence 缺失；
- lifecycle graph 不允许进入 ship。

## 6. 用户入口

```bash
sdd ship --branch <branch> --dry-run
sdd ship close --branch <branch>
```

如果 ship 被阻塞，应按 runtime 给出的 owner stage route 回到最小受影响 stage 修复。

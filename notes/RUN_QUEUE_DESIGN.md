# 生产队列设计（daemon run engine）

> 适用于 `daemon/runs.mjs` 及其持久化表 `runs` / `doc_ops`。本文记录当前实现而非愿景，作为后续修改队列行为时的约束。

## 1. 目标与边界

- 所有付费生成只由 daemon 发起，Web 端只通过 `POST /api/runs` 创建 run 并订阅/查询状态。
- 平台账号级默认只允许 **一个在途 run**（单 worker 串行）；排队、轮询、取消、重启恢复都经过同一个 worker。
- 付费事实不能因为本地进程退出而丢失：run、幂等键、远端 runId、已落地/待落地产物都必须先持久化。
- 产物是 OSS 签名 URL，可能过期；平台返回 COMPLETED 后要尽快落盘，失败时保留原始 URL 并进入可恢复状态。
- 不负责：模型客户端直连（已移除）、审批 UI（见 `approvals.mjs` / server 路由）、画布文档写入的事务日志（单独用 `doc_ops` 补偿）。

## 2. 组成

| 文件 | 职责 |
|---|---|
| `daemon/runs.mjs` | run 状态机、单 worker、提交、轮询、产物落地、重试、取消、启动恢复 |
| `daemon/db.mjs` | `runs` 表（含 `idempotency_key`、`remote_run_id`、`outputs_json`、`pending_outputs_json`、`cancel_requested_at`、`started_at`）、`doc_ops` 表 |
| `daemon/gateway.mjs` | 调 `solgrid` CLI：`runTool`、`getRun`、`getRunByKey`、`stopRun`、`uploadFile` |
| `daemon/server.mjs` | `/api/v1/runs` 路由、服务启动/关闭、SSE `run.updated`、审批边界 |
| `daemon/video-edit.mjs` | 视频片段重生成复用的 run 队列与状态等待 |

## 3. 状态机

```
queued ──execute()──► submitting ──submit success / lookup found──► running
                           │                                         │
                           │ 校验/参数错误、未创建                     ├─ COMPLETED ─► settleOutputs()
                           ▼                                         │                 ├─ 全部落地 ─► completed
                        failed                                      │                 └─ 有 pending ─► parked ──retry──► settleOutputs()
                                                                    ├─ FAILED/BLOCKED/TIMED_OUT ─► failed
                                                                    ├─ STOPPED ─► stopped
                                                                    └─ 总超时且已查询平台 ─► uncertain

queued/submitting/running/parked ──cancel()──► stopped（parked 允许 stopped；终止态保持不变）
```

| 状态 | 含义 | 是否持久化/可恢复 |
|---|---|---|
| `queued` | 已入队，尚未开始本次执行 | 是；`nextQueued()` 会取 |
| `submitting` | CLI 提交请求进行中，可能已经付费但尚未拿到 remoteRunId | 是；启动恢复处理 |
| `running` | 已拿到 `remoteRunId`，轮询平台中 | 是；启动恢复轮询 |
| `parked` | 平台已完成，但至少一个产物还没落地；保存了 `outputs` 与 `pendingOutputs`（含原始 URL/base64/hex） | 是；按尝试次数自动重试，重启也会恢复 |
| `completed` | 全部产物已落地并写回节点 | 终态 |
| `failed` | 明确未创建/明确失败/参数问题 | 终态 |
| `uncertain` | 可能已付费或结果未知，不能自动重判 | 终态，由用户决定是否重试 |
| `stopped` | 用户取消 | 终态 |

`startedAt` 属于**当前执行尝试**：每次 `queued -> execute()` 都重置为当前时间；`submitting -> 重新入队 -> execute()` 也重置。已有 `remoteRunId` 的 `running` 恢复保留原 `startedAt`，但判定超时前必须先查询一次平台（见第 7 节）。

## 4. 单 worker 与调度

`loop()` 持有进程内 `busy` 标志：

1. 先处理 `recoveryQueue`（启动恢复、`parked` 重试定时器入队）；
2. 再取 `store.nextQueued()`，执行新的 `queued` run；
3. 两者都为空才退出 `busy = false`。

因此**恢复中的 run 与新提交的 run 不会同时在途**；`schedulePartialRetry()` 和 `recover()` 只负责往 `recoveryQueue` 放 id，不直接调用 gateway。恢复的 `parked` 也走同一 worker。

## 5. 入队与提交

- `enqueue()` 生成 `run.id` 与 `idempotency_key` 并**先写数据库**；`body` 中的 data URL 先 materialize 为 `asset:<projectId>/<file>`，再 `sanitizeParams` 入库；执行时使用 materialized body。
- `execute()` 先重置 `startedAt`，准备 body，写临时 body 文件，状态置 `submitting`，调用 `gateway.runTool()`。
- 提交异常分类：
  - 参数/校验类错误：`outcome = absent` → `failed`（明确不会扣费）；
  - 网络/超时等可能已创建：用**同一个持久化幂等键** `getRunByKey()` 找回；
  - 找到 remoteRunId → `running`；明确 `tool_run_not_found` → `failed`（提交被拒绝）；
  - 查询仍失败 → `uncertain`，不能当成没创建。
- 提交后如果用户已取消（`shouldStop`），会尝试 `stopRun(remoteRunId)`，不再进入 poll。

## 6. 轮询、超时与取消

边界值（当前默认，改动需先确认）：

| 值 | 默认 | 环境变量 |
|---|---|---|
| 等待结果总预算（图片/音频） | 10 分钟 | `CANVAS_RUN_IMAGE_TIMEOUT_MS` / `CANVAS_RUN_AUDIO_TIMEOUT_MS` |
| 等待结果总预算（视频） | 30 分钟 | `CANVAS_RUN_VIDEO_TIMEOUT_MS` |
| 轮询起始间隔 | 2 秒 | `CANVAS_POLL_START_MS` |
| 轮询最大间隔 | 8 秒 | `CANVAS_POLL_MAX_MS` |
| 单文件下载超时 | 2 分钟 | `CANVAS_ASSET_DOWNLOAD_TIMEOUT_MS` |

规则：

- 每轮 poll 先看本地 `shouldStop`（已取消/终止），再查平台；
- 超时 deadline 到达时**不能直接本地判死**：至少调用一次 `getRun()`；平台返回 `COMPLETED` 仍走 `settleOutputs()` 找回产物；只有平台非终态或查询失败且已超时才标记 `uncertain`；
- `COMPLETED` 优先于超时判定；
- 失败重试/取消不覆盖用户已取消的状态；
- `cancel()` 先写 `cancelRequestedAt`，有 `remoteRunId` 时尝试 `stopRun`，最后置 `stopped`；正在进行中的提交/轮询/产物落地每轮检查 `shouldStop`，不会再把 cancelled 改回完成。

## 7. 产物落地与 `parked`

`settleOutputs(run, raw)`：

1. 首次从平台 raw 产物生成 `pendingOutputs`（每项含 `index/mime/url|base64|hex/attempts/error`）；恢复时从数据库读取已保存的 pending；
2. 逐项落盘：base64/hex 写项目资产，URL 下载（带单文件超时），视频自动抽 poster；
3. 成功项进 `outputs`，失败项 `attempts += 1` 并保留在 `nextPending`；
4. `nextPending` 为空 → `completed`，写回节点；
5. **只要 `nextPending` 非空** → `parked`，`outputs` 即使为空也保存，`pendingOutputs` 保留完整原始下载地址/内容；有成功项则先写回节点；
6. 只要还有 `attempts < MAX_OUTPUT_ATTEMPTS` 就调用 `schedulePartialRetry()`。**平台已完成后的产物重试不再受等待结果 deadline 限制**（晚到的 COMPLETED 也要尽量落盘）。

重试边界（当前默认）：

| 值 | 默认 | 环境变量 |
|---|---|---|
| `parked` 自动重试间隔 | 5 秒 | `CANVAS_PARTIAL_RETRY_MS` |
| 单个产物最大下载尝试次数 | 5 次 | `CANVAS_OUTPUT_MAX_ATTEMPTS` |

> 说明：约 20 秒是 `5 秒 × 5 次` 的自动重试窗口；2 分钟是单次下载超时，两者不是同一个边界值。若产品要调整间隔，必须先确认再改，并同步本文与测试。

`parked` 是**已找到付费结果但尚未完全落地**，不是 `failed`；attempt 用尽后仍保留 `parked`（保留原始 URL 和 outputs），daemon 重启/恢复时会再次尝试；不会自动改判 `failed` 或丢弃 URL。取消 `parked` 会按用户意图置 `stopped`。

## 8. 启动恢复

`recover()` 在 daemon 启动时：

1. 先执行 `retryDocOps()` 补偿上次未写回节点的 `doc_ops`；
2. 取未完成 run：`submitting`、`running`、`parked`，放入 `recoveryQueue`，交给同一个 `loop()`；
3. 恢复规则：
   - `parked` → `settleOutputs(current, null)`，从持久化的 `pendingOutputs` 继续；
   - `running`（有 `remoteRunId`）→ `poll(current)`；即使已超过 deadline 也先查询一次平台；
   - `submitting` 无 `remoteRunId` → 按持久化 `idempotencyKey` 调 `getRunByKey`：
     - 找到 → `running` 后 poll；
     - `tool_run_not_found` → 重新置 `queued` 并执行；执行入口会重置 `startedAt`；
     - 其他查询失败 → `uncertain`。
   - `queued` 的旧 run 由 `nextQueued()` 取出执行；`execute()` 起始即重置 `startedAt`，不会继承崩溃前的旧时间。

恢复队列与 `partialRetryQueue` 会做去重；恢复过程不会绕过 worker 另起并发 poll。

## 9. 结果写回与 `doc_ops`

- 产物落地成功后 `writeResultNodes()` 生成节点更新/新增 op，经 `applyDocOps()` 调用 `applyOps(docStore, ...)`；
- 写回失败不会回滚产物文件与 `outputs`，而是把 op 存入 `doc_ops` 并由 `retryDocOps()` 最多补偿 20 次（5 秒间隔）；
- 节点回填补偿与 run 产物状态是两套独立持久化：产物已落地时 `run.status=completed`，节点写回可稍后补偿。

## 10. 不变量（修改前必须保持）

1. 同一时刻最多一个 run 在调用付费网关（单 worker）；恢复轮询也排队；
2. 付费提交前 `idempotencyKey` 已落库，重试/恢复永不换 key；
3. deadline 不能早于“最后一次平台查询”把任务判成 `uncertain`；
4. 新的执行/重新提交必须重置 `startedAt`；已有远端 run 的恢复保留原开始时间但先查询平台；
5. 任意产品（一个或多个、0 个或多个成功）中只要还有 pending，就保留 `parked` 与原始 URL，不直接 `failed`；
6. 取消不能被轮询结果覆盖；终态（除 `parked -> stopped`）不被改写；
7. 平台已完成后的产物重试由 attempts 控制，不受等待结果 deadline 阻止；
8. `loop()` 单个 run 的未预期异常必须被记录并使队列继续；`submitting/running` 异常按 `uncertain` 收口，避免队列永久忙死。

## 11. 本轮审计记录

已确认并修复：

- Q1 轮询/下载无总超时 → 总预算、下载超时、单 worker 释放；
- Q2 取消后轮询仍写回 → 每轮读本地状态，取消停止远端；
- Q3 恢复并发 → 恢复进入同一 `recoveryQueue`，不另起 poll；
- Q4 提交超时丢结果 → 持久化幂等键找回；
- Q5 多产物部分失败/单产物失败 → 统一进入 `parked` 保留 pending URL 与重试；**覆盖 0 个产物成功**；
- Q6 重启超时直接 uncertain / startedAt 未重置 → 超时前至少查一次平台；重新执行/入队重置 startedAt；新增 Q6a/Q6b smoke；
- 审计补充：平台晚到 COMPLETED 后的产物下载失败不再受 deadline 阻止；恢复队列与 partial retry 去重；单 run 未预期异常使 worker 继续并收敛状态；产物尺寸解析已统一走 `daemon/image-size.mjs`。

仍保留的边界（非本轮回归，设计上接受）：

- `parked` 自动重试次数用尽后仍为 `parked`，需要 daemon 重启恢复或后续手动处理，不会自动丢弃 URL 或误标 failed；
- `submitting` 恢复时若幂等键查询持续失败，按 `uncertain` 收口，交由用户确认重试，不自动重提付费；
- 取消/删除项目与进行中产物写回之间的竞态由 `shouldStop` 与 `doc_ops` 补偿兜底，不保证瞬间取消。

## 12. 测试对应

- `daemon/smoke-queue.mjs`：Q1–Q6、部分产物、单产物失败、超时后重启平台已完成、提交崩溃重提重置 startedAt、恢复串行；
- `daemon/smoke-runs.mjs`：提交失败分类、参数校验、视频/音频映射、幂等、取消等；
- 任何改变状态转换、重试次数、超时值或调度顺序的修改，必须同步本文档、回归测试与 `CHANGELOG.md`。

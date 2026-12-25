# 生成编排架构（UI → runSolgridGeneration → daemon）

> 范围：浏览器端发起的所有付费图片 / 视频 / 音频生成，以及图片编辑、重试、运行历史重试。
> 目标：付费调用只有一个 UI 编排入口，组件和 API 传输层不各自拼装生成流程。

## 1. 分层与边界

```
Canvas 节点组件 / 对话框（只收集输入、展示结果）
        │  onGenerate / onRetry / onConfirm
        ▼
project.tsx 页面编排层
  handleGenerateNode  决定目标节点（原节点或新节点）与模式
  handleRetryNode     只解析 mode + prompt，统一转 handleGenerateNode
  runSolgridGeneration  唯一付费生成编排入口
  maskEditImageNode / generateAngleNode  准备目标节点/明确参考图后转 runSolgridGeneration
        │
        ▼
web/src/services/api/solgrid.ts   只做 HTTP 传输：createRun / getRun / waitRun / catalog
        │
        ▼
daemon run 队列（runs.mjs）       唯一的付费提交、幂等、轮询、落盘、重试、恢复执行者
        │
        ▼
项目资产 + 节点回填（daemon 为准，前端只做 UI 合并）
```

### 各层职责

| 层 | 应该做 | 禁止做 |
|---|---|---|
| 节点组件 / 对话框 | 收集 prompt、参数、蒙版/角度选择；触发 `onGenerate` / `onRetry` / `onConfirm` | 直接 `createRun`、自己轮询、自己拼参考图或费用确认 |
| `project.tsx` 编排层 | 目标节点决策、图上下文参考图收集、rawBody 解析、费用预估与确认、loading/AbortController、调用 `runSolgridGeneration`、结果合并 | 让不同按钮各写一套 run 流程 |
| `services/api/solgrid.ts` | 纯传输：`createRun`、`getRun`、`waitRun`、`listCatalog`、`cancelRun` | 业务确认、节点状态、参考图选择 |
| daemon | 事实源：run 队列、幂等键、超时、产物落盘、`doc_ops` 回填 | 依赖 UI 组件状态或让 UI 直接决定重试策略 |

## 2. 唯一 UI 付费入口：`runSolgridGeneration`

函数位于 `web/src/pages/canvas/project.tsx`。所有 image / video / audio 的 UI 付费请求最终都进入它；它是浏览器端唯一直接调用 `createRun` 和 `waitRun` 的位置。

输入：

```ts
runSolgridGeneration(sourceNode, mode, prompt, tool, options?)
```

- `sourceNode`：本次结果的目标节点（首次生成可能是新建节点；重试时是原节点或新建的承接节点）；
- `mode`：`image | video | audio`；
- `prompt`：本次提示词；
- `tool`：已确定的 `{ provider, endpoint }`（调用方从节点配置或默认工具解析）；
- `options`（仅准备型编辑使用）：
  - `references`：显式参考图 storageKey 列表（蒙版、角度等已明确准备的上下文；缺省时从画布节点/连线收集）；
  - `size` / `count`：显式覆盖尺寸与输出数（如蒙版局部重绘固定原图尺寸和单输出）。

统一流程：

1. **收集参考图**：没有显式 `references` 时，调用 `buildNodeGenerationContext` 从节点/连线收集上游参考图；没有 storageKey 的图片先 `uploadImage` 落盘，只传 asset key；
2. **解析参数**：解析 `rawBody`，组装 prompt、references、size、count、视频/音频参数；
3. **费用预估与确认**：读取 catalog 价格、估算费用，弹出与首次生成相同的 `Modal.confirm`；
4. **设置状态**：确认后才设置 `runningNodeId`、`startGenerationRequest` 和节点 loading（取消确认不会留下 loading）；
5. **提交/等待**：`createRun` 一次，`waitRun` 等待；daemon 完成产物落地与节点回填；
6. **结果合并**：优先拉取 daemon 最新项目文档合并结果；失败时按 image/video/audio 元数据兜底；
7. **收尾**：统一清理 `runningNodeId`、run id 与 AbortController，错误统一写回节点 errorDetails；
8. **返回结果**：成功返回 `{ final, outputs } | null`，调用方只做自己特有的后处理（如蒙版尺寸不一致警告），不再重复写节点。

## 3. 调用入口盘点（本轮审计）

| 入口 | 修改前 | 修改后 |
|---|---|---|
| 首次生成 `handleGenerateNode` | 已调用 `runSolgridGeneration` | 保持；负责原节点覆盖/新建承接节点与 text Agent 路由 |
| 图片重试 `handleRetryNode` | image 分支直接 `runSolgridImageEdit` → `createRun`，跳过费用确认、不重新收集参考图；批量缩略图重试忽略 `imageId` | 所有类型只解析 `mode + prompt` 后调用 `handleGenerateNode` → `runSolgridGeneration`；走同一费用确认和参考图收集；节点覆盖/新建策略与首次生成一致 |
| 蒙版局部重绘 `maskEditImageNode` | 直接 `runSolgridImageEdit`，独立提交、等待、回写 | 创建蒙版节点与目标节点后，把来源/蒙版 storageKey、固定尺寸、count=1 作为 `options` 传给 `runSolgridGeneration`；确认、等待、回写、错误处理统一；成功后只做尺寸不一致警告 |
| 多角度生成 `generateAngleNode` | 直接 `runSolgridImageEdit` | 准备来源节点与目标节点后，显式 references 传给 `runSolgridGeneration` |
| 运行历史重试 `RunHistoryLauncher` | 直接调用客户端 `retryRun` → `POST /runs/:id/retry`，服务端从旧 body 重新入队，跳过 UI 确认、参考图收集和节点状态 | 组件接收 `onRetryRun` 回调；项目页按 `run.nodeId` 找当前节点并调用 `handleRetryNode`，统一走 `runSolgridGeneration`；客户端 `retryRun` 函数已移除，不再由 UI 直接调用 |
| 节点右键重试 | 有内容且偏好“新建”时走 `handleGenerateNode`，否则走 `handleRetryNode` | 保持路由；`handleRetryNode` 现在也统一回 `handleGenerateNode`，不再有 image 专用分支 |
| 批量图片缩略图重试 | `onRetryBatchImage` 传 `imageId`，`handleRetryNode` 实际未消费 | 收敛为节点级重试（与当前生成结果模型一致）；`imageId` 仍保留参数兼容，逐图独立重试属于未来数据模型扩展，不是本轮隐藏旁路 |
| 费用确认/取消 | 仅 `runSolgridGeneration` 有统一确认；重试、蒙版、角度可绕过 | 所有上述媒体生成路径都经过 `runSolgridGeneration` 的统一确认；蒙版/角度是显式对话按钮 + 共享二次费用确认 |

排查结果：修改后 `web/src` 中 `createRun(` 与 `waitRun(` 只出现在 `runSolgridGeneration`（以及 API 传输定义本身）；`runSolgridImageEdit` 已删除；`web` 侧不再有 `retryRun` 调用。

## 4. 修改约束

1. 任何新的 UI 付费生成能力，必须传入 `runSolgridGeneration` 或先准备目标节点/显式 references 后调用它；禁止在组件或对话框中新增 `createRun` / `waitRun`。
2. 重试不是新流程：解析出 mode 与 prompt 后复用首次生成入口，确保确认、参考图、错误处理、节点状态与首次一致。
3. 确认必须在创建 run 之前；用户取消确认不得创建 run 或留下 loading。
4. 参考图只传 storageKey/URL；没有 key 时先落盘，禁止把 base64 传给 daemon。
5. 费用、节点合并与错误提示放在编排层；组件只发事件/展示。
6. `services/api/solgrid.ts` 不承载确认和重试策略；daemon `/api/v1/runs/:id/retry` 是低层 API（仍用于 daemon 自身 smoke/调试），浏览器 UI 不调用它；UI 重试一律回到 `runSolgridGeneration`。
7. 编辑类生成（蒙版、角度）如果需要特殊参考图或尺寸，用 `options.references/size/count` 表达，不复制提交/等待/回写代码。
8. 改变费用确认、重试策略或生成参数的默认边界值，按 `AGENTS.md` 先确认并更新本文档。

## 5. 验证

- `tsc --noEmit` 通过；
- `eslint src` 0 errors / 0 warnings；
- Web 测试 19 pass；
- 生成入口静态排查：`web/src` 仅 `runSolgridGeneration` 内调用 `createRun`/`waitRun`；
- F8 相关路径（节点重试、右键重试、批量缩略图重试、运行历史重试、蒙版/角度）统一经过 `runSolgridGeneration` 的确认、参考图收集、等待与回写。

相关实现：`web/src/pages/canvas/project.tsx`、`web/src/components/canvas/run-history-launcher.tsx`、`web/src/services/api/solgrid.ts`。生产队列状态机见 [RUN_QUEUE_DESIGN.md](RUN_QUEUE_DESIGN.md)。

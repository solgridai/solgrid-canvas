# 更新日志

[English](CHANGELOG.md) | **简体中文**

## Unreleased

## 0.6.5 - 2027-01-01

+ [新增] Agent 可以自己新建画布，并把链接给你；空画布上也能直接放内容。以前要先手动建一块。

+ [新增] 空画布上有一句可以直接说给 Agent 的话。安装完成时也会给出第一句话，重启 Agent 后粘贴就能开始。

+ [新增] 没选过模型时，自动用推荐的模型，登录后就能生成。新画布的视频默认 480p、5 秒，出片更快，随时可以改。

+ [调整] 模型列表显示名字，不再显示接口路径；选了就能用的排在前面。

+ [修复] Agent 从外面连着画布时，顶栏会显示它已连接，例如「Claude Code 已连接」。以前一直写着未连接。

+ [修复] Agent 往空画布上放的内容会自动移到视野里。以前可能被顶栏挡住。

+ [修复] 在「偏好设置」里选的默认模型，刷新后不再丢失。

## 0.6.3 - 2026-12-30

+ [调整] SolGrid Canvas 有了自己的标志：一块画布上嵌着 SolGrid 的星。顶栏、浏览器标签页图标和 README 里原项目的三角标都换成了它。
+ [修复] 没装 solgrid CLI 或没登录时点生成，会说明还差哪一步，并打开写着安装命令的面板。以前只提示“还没有默认模型”。没选默认模型时，也会直接打开能选的「偏好设置」，不再让人去「渠道」里找。

+ [新增] 首页和 `npm start` 会提醒：要生成，还需要安装 solgrid CLI 并登录。

+ [文档] 安装说明补上 SolGrid 技能；有了它，Agent 才能搜 TikTok、YouTube 上的视频。

+ [文档] README 和安装说明补充了如何导入示例项目；空画布入口文案改为「打开画布」。

## 0.6.2 - 2026-12-25

+ [修复] 安全问题：打开过画布后，本机其他端口上的网页可以直接发起付费生成，或替你点批准。现在 daemon 只接受画布自己的地址发来的修改。

+ [修复] 画布页面开着时，按 Ctrl+C 也能停止。以前 daemon 会一直等页面关闭。

+ [修复] Windows 上 `npm run stop` 停止 daemon 后可能因 Node 断言崩溃；现在可以正常退出。

+ [新增] `npm run stop` 可以停止画布，包括在后台运行的。

+ [修复] 不再和原版 infinite-canvas 共用浏览器存储。以前两者用同一个地址打开时，画布可能删掉原版保存的素材和模型配置。旧版本存在浏览器里的语言、主题、画布位置和媒体文件仍然可以读取。

+ [修复] 浅色主题下，视频节点的播放图标可以看清了。

## 0.6.1 - 2026-12-23

+ [调整] 合并 Dependabot 的 web 依赖升级：React 19.3.1、i18next 27、react-i18next 18、three 0.187、ESLint 10 及兼容的 react-hooks 插件，并刷新锁文件。`npm audit` 报告 0 个漏洞；本次升级暂时保留原有 react-hooks 规则集。

+ [修复] macOS CI 清理竞态：daemon 关闭时终止仍在运行的 gateway 子进程，smoke 测试清理临时目录遇到 ENOTEMPTY 时自动重试。

+ [修复] 在费用确认里点取消后，新节点不再一直显示“生成中”。受影响的有：对已有内容的节点再次生成、局部重绘、多角度；现在节点保留提示词和模型，可以直接再次生成。

+ [文档] 发版说明改为用 Release 附带的压缩包全局安装；原来的 `npm install -g github:…` 装完无法启动。

## 0.6.0 - 2026-12-23

+ [调整] 视频节点改为显示封面和一个大播放按钮，不再内嵌播放器。点按钮或双击节点，在预览窗口里播放。视频多的画布移动时不再反复加载。

+ [修复] 深色主题下，节点上方工具条的文字、图标、边框和分隔线可以看清了。

+ [优化] 审批列表有变化时才更新，不再一直轮询。连接断开时每 5 到 30 秒检查一次，页面隐藏时暂停。

+ [修复] 重启后，超时的任务会先到平台再查一次，查不到才标为「结果未知」。重新提交的任务重新计时。

+ [修复] 素材库读取失败时，「我的资产」会显示错误和重试按钮，并且不写入任何内容；以前可能用空列表覆盖素材库。很早的版本只存在浏览器里的素材不会迁移过来。

+ [修复] 任务只有一个产物、又下载失败时，会继续重试下载；以前会直接判为失败。

+ [修复] 你和 Agent 同时编辑一张画布时，保存过程中的新改动、画布设置，以及连到刚新增节点的连线都不会丢。

+ [修复] 重试图片会重新收集参考图，并再次请你确认费用。局部重绘、多角度和运行历史里的重试也一样。

+ [修复] 平台较晚才完成的产物仍会下载，队列里的意外错误也会得到处理。

+ [修复] `install --agent claude` 和 `install --agent codex` 不再崩溃，并且可以重复执行；Claude Code 能找到技能包了。

+ [新增] `mcp-config` 打印给其他客户端用的 MCP 配置，`doctor --json` 以 JSON 输出检查结果。

+ [调整] `npm start` 会先检查构建，过期时自动重新构建。

+ [修复] 允许导入的目录如果经过符号链接（例如 macOS 的 `/var`），通过 MCP 导入不再被误拒；上传失败时会说明原因。

+ [调整] MCP 工具补上英文说明和标注。

+ [修复] 没有安装 solgrid CLI 时，「渠道」设置里直接给出安装和登录命令。

+ [调整] 3D 库随应用一起打包，不再从 CDN 加载。

+ [新增] 画布列表为空时可以「打开示例」，内容是一支做好的 30 秒短片。

+ [调整] 第一次打开某张画布时自动缩放到适合窗口的大小；界面语言默认跟随浏览器。

+ [修复] 运行历史里的统计文字会跟随界面语言。

+ [文档] 新的 README、AI 安装文档，以及用户、参考和开发文档。其中 README、AI 安装文档、用户文档和更新日志有中英两版。

+ [调整] 包名改为 `@solgridai/canvas` 和 `solgrid-canvas-web`，不发布到 npm。

+ [调整] 自动测试增加 macOS、Windows 和视频编辑；每个 Release 附带压缩包。

## 0.5.1 - 2026-12-22

+ [修复] 资产 Range 请求支持后缀形式 `bytes=-N`，返回文件末尾 N 字节。

+ [修复] 生成产物尺寸解析统一使用 `daemon/image-size.mjs`，补齐 WebP（VP8/VP8L/VP8X）宽高解析。

+ [调整] daemon、MCP、ACP 的版本号统一读取仓库根目录 `VERSION`，不再在运行时源码中重复硬编码。

+ [修复] 增量 op 幂等缓存持久化到 SQLite，daemon 重启后同一 idempotencyKey 不会重复应用。

## 0.5.0 - 2026-12-22

+ [修复] 付费审批边界：浏览器身份仅接受 daemon 下发的 HttpOnly cookie + 同源 Origin，`x-canvas-client: web` 不再能冒充画布；视频片段重生成也要求画布 UI 发起。

+ [修复] daemon 仅接受本机 Host（127.0.0.1 / localhost），防止 DNS rebinding；Vite dev/preview 默认绑定 127.0.0.1，代理通过 `changeOrigin` 转发本机 Host。

+ [修复] Markdown 节点 XSS：渲染后使用 DOMPurify 消毒，marked 与 DOMPurify 随插件打包，不再运行时从 esm.sh 加载；移除未使用的 SVG 节点插件及其官方登记。

+ [修复] Windows 下调用 solgrid CLI 的搜索词命令注入：改用 cmd 兼容参数引用，拒绝引号/变量展开符并增加 gateway 冒烟测试。

+ [修复] 资产响应统一加 `X-Content-Type-Options: nosniff`；生成资产链路拒绝 `image/svg+xml`，旧 SVG 资产不再按同源 SVG 提供。

+ [修复] 生成队列统一生命周期：图片/音频超时 10 分钟、视频 30 分钟；单 worker 串行恢复；取消后不被远端结果覆盖；提交超时使用持久化幂等键找回；部分产物进入 `parked` 并后台重试。

+ [修复] 同步层：并发编辑时把本地未提交 op 重放到服务端最新文档；拖动期间保留远端新增节点；切项目只取消本地等待，不取消旧项目的付费任务；确认取消不再留下 loading；viewport 改存 localforage；仅对真实版本冲突重试。

+ [调整] 删除浏览器直连模型（OpenAI/Gemini）旧代码、旧渠道/API Key 持久化与本地 Agent token 配置；生成只保留 Solgrid CLI。

+ [调整] 移除外部插件系统与插件目录；Markdown、HTML、便利贴、3D 全景迁移为原生节点。

+ [优化] Solgrid 生成不再把参考图读取成 base64；优先传已有 asset storageKey，缺少 key 的参考图先落盘再提交。

+ [调整] 「我的资产」迁移到 daemon 文件系统：记录写入 `common/library.json`，直接上传的文件落到 `common/assets`，资产库不再把业务数据/base64 存在 localforage；删除 WebDAV 同步和提示词库/提示词来源代码，参考 Skill 改由 Solgrid 网站获取。

+ [修复] 视频片段重生成沿用源节点的 provider/endpoint；源模型不支持首尾帧或视频重编辑时直接提示，不再静默回退到 wan2.7。

+ [优化] 前端性能：稳定节点回调与面板渲染函数、索引化 @ 引用、rAF 合帧拖拽/框选/连线、拖拽期间不写项目 store、总览缩放显示轻量节点、小地图/侧栏 memo 化；视频有 poster 时才 preload=none，无 poster 时用 metadata 首帧作封面。

+ [优化] 视频封面自动生成：daemon 用 ffmpeg 抽首帧存为项目/ common assets 下的 JPEG；上传、生成、片段编辑结果自动带 poster，旧视频首次显示时按需补生成；有封面时视频节点 preload=none。

+ [清理] 删除上游 Docker/Vercel/Render 部署配置、canvas-agent、第三方中转站图片、旧 analytics/统计、未引用的 store/UI 文件；只保留 web/package-lock.json，移除 CodeMirror/axios/class-variance-authority/@ant-design/icons 等未使用依赖，shadcn 改为 devDependency。新增 GitHub Actions（typecheck、bun test、daemon smoke）；E2E 默认关闭真实扣费生成并支持跨平台 Chrome 路径。

+ [清理] 添加 ESLint flat config、lint script 与 CI lint；清理 i18n 中已删除的插件/WebDAV/提示词来源/旧 Agent 连接等残留文案；画布卡片颜色迁移到语义主题 token；project.tsx 的中文 UI 文案迁入 i18n 并补齐 en-US；增加中英翻译 key 一致性测试。

+ [清理] 剩余 UI/内容固定色迁入 `canvasContentColors` 与 CSS 变量；修复缺失的 assets.uploadFailed 文案；颜色硬编码现在只保留在主题/CSS token 定义文件中。

+ [清理] 完成剩余 i18n 迁移：业务 TS/TSX 中用户可见中文全部迁入 `cleanup.*` 词条并补齐英文；剩余 CJK 仅为注释、错误识别正则、内部映射与语言名。ESLint 达到 0 errors / 0 warnings。

+ [修复] 深色主题下画布库项目卡片仍使用浅色背景，导致标题和操作图标发白不可读。

+ [修复] uploadImage 不再在拉取失败时保存远程签名 URL 作为节点内容；旧视频封面按需生成并限制并发，视频卡片始终使用 preload=none，避免同屏视频占满 localhost 连接。

+ [修复] 首页品牌统一为 SolGrid Canvas，并修复首页大标题被背景裁剪、下沿显示不全的问题。

## 0.4.1 - 2026-12-21

+ [调整] 适配 solgrid CLI 0.7.1：安装文档与 `doctor` 的 Node 要求提升到 ≥22.19；CLI 的 `HTTPS_PROXY` / `HTTP_PROXY` / `NO_PROXY` 由 daemon 原样透传。

+ [新增] 画布 Agent 面板自动探测并支持 Claude Code、Codex、pi coding agent、OpenCode；支持 `CANVAS_ACP_AGENT` 指定 Agent，更新 Agent 选择提示、doctor 和安装文档。

+ [修复] 视频片段重生成拼回后画面晚于原声、片尾丢失，以及从 0 秒开始重做时直接返回原片；按帧对齐切点、裁回新片段长度并移除 `-shortest`，新增中段/开头/片尾/无音轨回归测试。

+ [调整] 仓库迁移到 `solgridai/solgrid-canvas`：克隆地址、GitHub 链接和版本检查 URL 全部改为 HTTPS。

## 0.4.0 - 2026-12-10

+ [调整] daemon HTTP API 统一到 `/api/v1`：成功返回 `{data,meta?}`，失败返回结构化 `{error:{code,message,details}}`；移除旧 `/api/*` 路径。

+ [调整] 项目列表默认返回摘要（`?include=document` 取完整文档）；工具目录收敛为 `/catalog`、`/tools/inspect`；布局/资产诊断迁到 `/diagnostics/*`。

+ [调整] Agent 发送消息接口改为 `conversations/:id/messages`。

+ [新增] Chrome CDP E2E：独立临时 daemon/Vite 画布、真实图片生成、项目摘要/详情、ops 分组、资产与诊断、浏览器渲染，支持 `npm run e2e`。

## 0.3.6 - 2026-12-10

+ [修复] 图片尺寸误显示为 1024×1024：`readImageMeta` 加载失败/超时不再兜底 1024；生成结果优先使用 daemon 写入的尺寸；daemon 读取项目时按资产文件头自动修复已有的 1024 元数据。

## 0.3.5 - 2026-12-09

+ [修复] 视频默认带声音：wan3.0 / wan3.0-prime 显式 audio=true，Seedance 显式 generate_audio=true（未指定时）；同时把 wan3.0-prime 纳入 wan3 family 路由。

+ [修复] Seedance 2.0 fast 生成视频无声音：前端未继承全局「生成声音」导致 params 缺 generateAudio，daemon 又显式发送 generate_audio:false；现在前端回填全局默认，daemon 未指定时不再强制 false。

## 0.3.4 - 2026-12-09

+ [新增] 提示词面板「参考内容」缩略图支持双击聚焦到对应画布节点，并关闭当前提示词面板。

+ [调整] 图片/视频的分辨率信息条移到左上角；视频保持常显，图片在悬停显示操作按钮时淡出，避免互相遮挡。

+ [调整] 片段重生成遇到 480P 源片时显示提示：wan2.7 片段接口仅支持 720P/1080P，生成片段会缩放回原片分辨率；避免误以为可以原生输出 480P。

+ [新增] 视频节点在画布上直接显示真实分辨率（与图片节点共用「图片/视频信息」开关，读取 video metadata），显示在节点左上角。

+ [修复] 视频节点信息里的尺寸显示节点预览尺寸而不是素材真实分辨率；打开信息面板时读取视频 metadata 的 videoWidth/videoHeight。

## 0.3.3 - 2026-12-08

+ [修复] 右键菜单项增加主题色悬停背景；组悬浮菜单把「信息」放回最左侧，组布局/颜色/收起/锁定排在信息之后，只读模式不显示组写操作。

## 0.3.2 - 2026-12-04

+ [修复] 收起组拖动后组框恢复成展开大小：客户端与 daemon 的组框重算都跳过收起状态的组。

+ [优化] 清理组设置遗留参数与未使用 helper；侧栏定位收起组成员时自动展开组；白板底图解析支持多入边和仅有 storageKey 的图片。

+ [修复] 收起组后拖动整个组，组内成员会脱离组：拖动整组时保留成员的 groupId，不再按收起后缩小的组框重新判断归属。

## 0.3.1 - 2026-12-03

+ [调整] 组颜色下拉只显示色块圆点（去掉色值和「无背景」），默认使用第一个颜色；组布局图标改为九点图标。

+ [调整] 组节点信息里的「状态」改为派生状态：成员数/空组 + 已展开/已收起 + 已锁定/未锁定，不再显示无意义的 idle。

+ [调整] group 默认自由布局（free）；固定布局下拖动组内成员会按拖动后的空间顺序重排并吸附，自由布局保留任意位置。

+ [调整] 组布局/颜色/收起/锁定直接放进组节点悬浮菜单：布局和颜色是下拉，收起/锁定是按钮；移除单独的「组设置」弹窗和二级菜单。

+ [新增] 白板节点：支持空白画布和图片底图标注，画笔/矩形/椭圆/直线/箭头/橡皮擦、固定色板、撤销重做；保存为合成 PNG，可作为参考图与原图一起参与生图。

+ [新增] 图片节点「发送到白板」和拖拽图片到白板节点；白板引用上游图片，不复制原图。

+ [修复] 白板保存后重新打开只剩纯白背景：空白模式保存出的合成图仍被当作空白底图，现改为只要存在合成图就加载它。

+ [修复] 图片节点通过引用连线接到白板时没有自动成为底图；打开白板时从入边解析图片节点作为底图。

## 0.3.0 - 2026-12-03

+ [调整] 新建组自动命名「组 1 / 组 2 / …」（框选打组与工具栏新建组一致），避免所有组都叫“组”。

+ [修复] 解散/删除组后成员残留 groupId：客户端用 null 表示删除 metadata 字段，daemon 合并时真正删除；`canUngroup` 只认真实存在的组；读取项目时清理指向不存在组的 groupId。

+ [修复] 多选组内成员时，选择工具栏也显示「组设置」（按成员 groupId 回退找组），不必先选中组框。

+ [调整] 组操作入口统一：组上方工具栏和选择工具栏新增「组设置」（布局/颜色/收起/锁定），右键菜单不再重复组布局/颜色/收起/锁定；组不再显示重复的删除按钮（解散组已移除组框）。

+ [修复] 框选或拖动已有节点进入组时，按组布局自动排列（不仅限于拖放目标判定路径）。

+ [调整] 移除独立 zone 分区：工具栏/类型/渲染入口删除，统一用 group 承担分区与泳道能力。

+ [新增] group 增强：背景颜色、宫格/水平/垂直布局（默认宫格）、加入成员自动排列、锁定组（成员禁止移动/加入/移出/删除）、收起/展开（成员隐藏并缩成文件夹条）、整体拖动。组名仍可双击修改，左侧大纲继续显示组层级。


+ [修复] 浏览模式按钮不可点、与「居中聚焦」拥挤：眼睛按钮被误嵌套在 focus 按钮内部，继承 `disabled={!selectedCount}`；已移出并与选择/移动按钮组成视图模式组，加分隔线。

+ [修复] 新节点生成后老图片节点回退显示原提示词：把编辑草稿（composerContent）转交给新节点并从老节点清除，面板回退到 metadata.prompt，与老图一致。

+ [修复] 图片节点信息显示原图像素尺寸（`naturalWidth × naturalHeight`），没有原图元数据时才回退显示画布尺寸。

+ [修复] 生图结果节点框尺寸（反馈 #5）：修正合并顺序——先 mergeGeneratedNodes 再按产物尺寸 fit，避免本地 success 节点覆盖 fresh 的宽高；尺寸会通过 op 写回 daemon。

+ [修复] 生图结果节点尺寸按产物真实宽高比自适应（反馈 #5 后续）：生成完成后按 340×240 上限 fit，保持节点中心不变，方图不再套默认 4:3 框。

+ [修复] 生图新节点参考连线（反馈 #5 补充）：修正实际生图分支——图片节点新建结果时继承上游输入连线，不再连旧节点；此前改到的是另一条不可达分支。

+ [修复] 生图参考图与 UI 对齐（反馈 #5）：任何图片节点再次生成都不再把自己已生成的图作为参考；新节点模式不连旧节点，改为继承全部上游资源连线（图片/视频/音频/文本，组展开到成员），UI 与请求一致。

+ [修复] 反推提示词（反馈 #7）：点击后创建文本节点并把图片本地路径交给已连接的本地 Agent，由 Agent 用文件工具读图后 `canvas_write_text` 写回；不依赖 solgrid 文本模型，Agent 不支持读图时写入原因。

+ [修复] alibaba-image 参数透传（反馈 #4）：支持 `prompt_extend` / `negative_prompt` / `seed` / `enable_thinking`；局部编辑/重绘默认 `prompt_extend:false`，普通文生图仍用平台默认。

+ [修复] rev 只跟踪文档内容（反馈 #3）：viewport 保存不再推进 rev / updatedAt、不计入自动快照、不广播；`apply_ops` 返回 `changed`，409 带 `changedScope: "document"`，MCP `canvas_apply_ops` 新增 `retryOnConflict`。

+ [修复] 局部重绘/涂鸦沿用原图像素尺寸（反馈 #6）：请求 `size` 用原图 `naturalWidth×naturalHeight`，输出尺寸不一致时提示实际尺寸；节点记录本次请求尺寸。

+ [修复] 画布节点渲染崩溃（`showNodeLabels is not defined` / `remoteHighlighted`）：补齐 CanvasNode / CanvasToolbar 的 prop 声明与传参，并修掉对齐属性误挂右键菜单、吸附函数类型、`nodeBounds` 导入等一批类型遗漏；`tsc --noEmit` 与 Vite 转换阶段通过。

+ [修复] 画布侧栏打开即崩（`tab is not defined`）：0.3.0 的「最近改动」区块误用了父组件的 tab 状态、且 CanvasNodesTab 未接收 recentChanges；现已传入并由组件自行判断，侧栏恢复正常。

+ [修复] 兼容历史 op 字段：`update_node.patch.text` / `add_node.node.text` 自动映射到 `metadata.content`；工具描述与错误提示补全正文写法（正文写 `metadata.content`，`text` 为兼容别名）。

+ [修复] Agent 输入框发送成功后立即清空（原草稿不再残留）；发送失败恢复原文并保留期间新输入；外部清空只在非组字期执行，不影响输入法组字与光标。

+ [新增] 性能基线脚本 `scripts/perf-baseline.mjs`：500 节点项目的保存/读取/列举/批量移动/快照耗时（本机当前约 8/3/2/11/6 ms）。

+ [优化] 渲染性能：图片节点与侧栏缩略图改为 `loading="lazy"` + `decoding="async"`，大画布只解码进入视口的图片。


+ [新增] 对齐 / 分布与对象吸附：多选工具栏提供左/中/右、上/中/下对齐与水平/垂直等距；拖动时对其他节点的边和中心线吸附并显示参考线，按住 Shift 临时关闭吸附。

+ [新增] 画布错误边界：节点渲染异常时保住整页，展示错误说明与「重试」按钮，不丢画布。

+ [优化] `/health` 自检：返回版本、根目录、pid、运行时长、项目数与回收站条目数；单项损坏不影响健康检查。

+ [新增] 资产完整性检测：`GET /api/projects/:id/assets/integrity` 返回被引用资产总数、缺失文件、未被引用文件；「检查布局」弹窗同时展示缺失 / 孤儿数量。

+ [新增] 备份导出：画布列表一键把全部项目（含资产）打包为 zip，文件名带日期。

+ [优化] Agent 写入的撤销粒度：远端批次应用前先提交本地待定历史，Agent 一次写入独立成一步；撤销 Agent 改动不会连带回退用户刚做的操作。

+ [新增] Agent 视口分离：MCP `canvas_set_viewport` 只广播 `agent.viewport`，前端临时应用并跳过持久化；Agent 不再需要改项目 viewport 就能把用户带到目标位置。

+ [新增] `apply_ops` 幂等键与失败定位：同一 `idempotencyKey` 10 分钟内只生效一次（返回 `deduped`），失败返回 `failedOpIndex` / `opType` / `opId`；MCP `canvas_apply_ops` 支持 `idempotencyKey`。

+ [新增] 布局检查：daemon 与 MCP 共用 `validateLayout`，检查非整数几何、图片/视频比例、成员出框、groupId 失效、组框重叠、组框压非成员；顶栏「检查布局」弹窗展示问题并可定位，新增 MCP 工具 `canvas_validate_layout`。

+ [新增] 组框自动跟随：成员拖动 / 缩放 / 删除 / 新增 / 绝对定位后，组框按 24/52 内边距自动重算；锁定的组不自动调整。

+ [优化] 快捷键面板补充浏览模式、画布搜索、撤销重做、右键锁定；右键菜单按「节点操作 / 内容操作」分区。

+ [新增] 便签自动撑高：编辑时内容超出显示「内容已超出」提示，失焦后按内容自动增高（只增不减，最多 1600px）。

+ [新增] Agent 改动可见：`project.ops` 广播带 `origin` 与受影响 `nodeIds`；Agent / 生成回填改动的节点高亮 5 秒，顶部提示「Agent 更新了画布（N 个节点）」并可一键定位。
+ [新增] 大纲面板新增「最近改动」：最近 5 条来源 / 节点数 / 时间，点击定位到首个受影响节点。

+ [新增] 缩放控件新增「适配全部」：一次把所有节点装进视口；视口仍按项目持久化，重新打开回到上次位置。

+ [优化] 小地图：生成中 / 失败节点用状态色标出，配合已有视口框与点击定位，大画布更容易发现异常节点。

+ [新增] 画布内搜索（Ctrl/Cmd+F）：按标题 / 提示词 / 内容查找节点，↑↓ 选择、Enter 定位、Esc 关闭。

+ [优化] 大纲面板新增快速筛选（全部 / 选中 / 失败 / 生成中），配合已有状态色点与点击定位，200+ 节点时更容易找到目标。

+ [新增] 选项「节点标题常显」：外观面板开关，写入画布 meta `showNodeLabels`；常显时标题层级下沉、选中/悬停节点置顶，缩放到 0.4 以下自动隐藏。

+ [新增] 项目数据格式 `schemaVersion`：保存时记录版本；读取到更高版本的项目时拒绝加载并提示升级；损坏或高版本项目在列表里跳过，不影响其它画布。

+ [新增] 写入前保留 `project.json` / `canvas.json` 的上一版 `.bak`；daemon 启动自检发现 `canvas.json` 损坏时自动从 `.bak` 恢复，坏文件保留为 `.corrupt` 供排查。
+ [优化] 启动自检会报告节点几何字段异常的节点数量。

+ [新增] 版本历史：自动快照（每 5 分钟或 20 次写入，保留最近 50 份，存 `projects/<id>/.snapshots/`）+ 手动命名快照；顶栏「版本历史」可查看、回滚、删除，回滚前自动保存当前状态。

+ [新增] 项目回收站：删除画布改为整目录移入 `~/.solgrid-canvas/trash/`，可在画布列表的「回收站」里恢复或彻底删除；启动时自动清理超过 30 天（`CANVAS_TRASH_DAYS`）的条目。
+ [新增] 节点删除后 toast 提供「撤销」（按删除前快照恢复节点与连线）。
+ [调整] 删除画布确认文案注明可在回收站恢复。

+ [新增] 画布浏览/只读模式：工具栏眼睛按钮或 Shift+L 进入，编辑/拖动/缩放/删除/新建/粘贴/撤销全部禁用，查看、播放、缩放平移保留；顶部常驻「浏览模式」条与退出按钮；纯前端门，不阻 MCP/Agent 写入。

+ [新增] 逐节点几何锁（右键「锁定位置 / 解除锁定」）：锁定后拖不动、缩不了、删不掉，带锁角标与提示；只锁 UI，MCP/Agent 写入不受限；`canvas_get_state` 透出 `locked`。

## 0.2.3 - 2026-11-27

+ [修复] 视频节点：预览弹窗关闭后仍在播放（Modal 补 `destroyOnHidden`）；点击节点即播放——内容默认不接管指针，工具栏可切「交互/移动」，双击节点打开查看弹窗。
+ [修复] 右键「发送到对话」多个节点只有第一个能插入：label 改为按整张画布编号（与 @ 提及一致），marker 不再撞名。
+ [修复] 写错字段不再静默：`update_node` / `add_node` / `update_meta` 含未知字段直接报错；改节点标题必须用顶层 `title`，写 `metadata.title` 会报错并提示。
+ [修复] 几何坐标统一取整（位置与宽高），存量小数坐标随下一次写入归一。
+ [新增] `canvas_apply_ops` 支持 `place_nodes{placements}` 绝对定位与 `set_viewport`（与前端 op 方言对齐）。
+ [新增] `canvas_fit_group`：按成员与 24/52 内边距重算分组框。
+ [新增] `canvas_get_state` 支持 `mode:"summary"`、`types` / `bbox` 过滤与 `limit` / `offset` 分页。
+ [新增] Agent 每轮返回 `turnId`，`/api/agent/status` 可按会话查本轮状态；忙时 409 带当前 `turnId`。
+ [文档] 工具描述补充：`viewport` 是项目级单值，改动会影响正在看画布的人。

+ [修复] 画布编辑框输入法问题：便签 / Markdown / HTML / 文本节点 / 提示词输入框在组字期间不再回写宿主，编辑期以本地草稿为准，避免被父级重渲染覆盖（拼音落字、输入丢字）。
+ [修复] contentEditable 编辑器（提示词、Agent 输入框）编辑中不再重建 DOM，光标不再被重置；失焦后才对齐外部改动。
+ [修复] 节点标题框与输入框的 Enter 在输入法组字/刚结束 120ms 内不再被当成提交，选词不会误关闭编辑。
+ [优化] 节点标题悬停回调改为稳定引用，修复 CanvasNode 的 memo 被击穿导致每次按键全量重渲染（大画布输入延迟）。

+ [修复] `/api/agent/permissions` 轮询一直 500：ACP manager 缺少 `listPermissions`（当初只加了路由和前端轮询，方法没实现），打开 Agent 面板后 daemon 每轮都报 `agent.listPermissions is not a function`；补上待决权限查询。

## 0.2.2 - 2026-11-26

+ [修复] Agent 输入框用中文输入法时，候选字浮层与默认提示文案重叠；组词/输入过程中隐藏提示文案。
+ [修复] 数量 N > 1 时多出来的产物节点没带生成参数，面板按默认 1:1 显示、节点宽高也不是产物比例；现在按产物真实比例建节点，标题复用原节点并加 `-1`/`-2` 后缀，同时带上 `size` / `count` / `generationMode`。

## 0.2.1 - 2026-11-26

+ [修复] 关闭 Agent 会话改用 ACP `session/close` 请求（原先是通知，对端忽略），删项目时 Agent 侧 MCP 子进程不退出、Windows 下目录被锁导致删除 500。
+ [修复] 删除项目前先关闭该项目的 Agent 会话；目录仍被占用时返回 409 并提示，而不是 500。
+ [修复] ACP Agent 进程退出后作废连接并让挂起请求立即失败，不再每个请求卡满 120s 超时。
+ [调整] dev 模式的 Vite 代理按请求现读 `~/.solgrid-canvas/daemon.json` 的 token，daemon 换 token 后不再需要同步 `.env.local`。
+ [调整] 移除 GitHub Pages / 官方插件发布 workflow 与上游文档站 `docs/`（`plugins-dist` 产物无消费者）。

## 0.2.0 - 2026-11-26

+ [修复] run 完成后回填画布失败会进入 SQLite `doc_ops` 队列，5 秒后重试，daemon 重启后继续补偿；超过 20 次停止重试并保留原始 ops。
+ [优化] catalog 首次冷启动增加 in-flight 合并，多个页面同时打开只跑一次 `tools categories/list`；`tools:q:v2` 查询缓存超过 24h 自动清理。
+ [新增] `POST /api/projects/:id/assets/gc`：按画布/聊天/timeline 引用和 7 天保护清理孤儿资产。
+ [修复] 全量 PUT 已存在画布必须带 `expectRev`；节点 metadata 必须是对象，避免错误结构静默落库。
+ [修复] MCP `canvas_apply_ops` / `canvas_place_artifacts` schema 改为 `oneOf`；未知产物 kind 直接报错，不再静默降级为文本。
+ [新增] 审批服务端成本估算与 `maxCostSpark`；超过上限 400，单次审批最多 50 个节点。
+ [修复] 平台 cost 对象 `{value,currency}` 正确解析为 `costSpark`；运行详情按额度/登录/超时/不可用/参数给出降级提示。
+ [修复] 浮动 Agent 面板支持高度调整，移除整行拖动条；浏览器 E2E 验证 440×720。
+ [修复] Agent 面板挂载时查询 ACP 状态，避免顶部「已连接」与面板「未连接」不一致。
+ [测试] 新增 `daemon/e2e-browser.mjs` 浏览器 E2E 脚本；真实图片、视频、审批弹窗、设置开关、重启恢复均验证。
+ [新增] 偏好设置新增「允许 Agent 自动发起生成」开关；开启后 MCP 生成请求自动通过审批，每日花费上限由 solgrid 平台控制。
+ [修复] ACP `request_permission` 增加可查询权限列表与前端轮询兜底，权限决策只允许画布 UI 确认。
+ [修复] 统一画布写入校验：全量 PUT 与 ops 共用节点/连线/几何校验，已有画布 PUT 必须带 expectRev。
+ [修复] ACP 会话创建增加 single-flight，避免 prepare 与首轮 prompt 并发创建两个会话。
+ [修复] transcript 在 done / error 时立即落盘，避免 400ms 防抖窗口内丢失最后一段消息。
+ [修复] 审批状态持久化到 `~/.solgrid-canvas/approvals.json`，daemon 重启后仍能回读 pending/expired。
+ [修复] Agent 生成审批改为异步批量：`canvas_run_nodes` 立即返回 `approvalId`，新增 `canvas_get_approval` / `canvas_wait_approval`；审批弹窗轮询兜底并显示队列数量。
+ [修复] 节点几何字段统一校验：`position.x/y`、`width/height` 归一化为数字，兼容顶层 x/y，非法值直接报错，避免静默写出坏画布。
+ [修复] `/api/runs` 与审批决策只接受画布 UI 请求，Agent/MCP 不能绕过审批直接发起付费生成。
+ [修复] 配置节点显示生成产物预览；视频节点补上「查看视频」和侧栏预览。
+ [修复] 浮动 Agent 窗口支持调整高度，拖动改为小把手，不再占用整行。
+ [修复] 新对话创建后预启动 ACP 会话，首轮发送前就能选择模型。
+ [修复] Agent 思考/工具调用按「过程」折叠，显示总耗时与单条耗时；计划卡默认折叠。
+ [修复] Agent 响应期间输入框保持可编辑；并发 prompt 返回 409 + Retry-After，不再硬拒 400。
+ [修复] run 队列显示排队位次；`canvas_place_artifacts` 支持 row/column/grid；inbox 不存在时自动创建。
+ [修复] 拒绝 AVIF/SVG 等未支持图片格式并提示转码，避免转发给下游后才失败。
+ [修复] `canvas_list_tools` 返回 invocationEnabled / unavailableReason，端点不可用可见。
+ [文档] 补充 `add_edge` 字段、`op.type`、`update_meta` 可写键与 `canvas_get_state` 的 viewport 返回说明。
+ [文档] 标注 solgrid CLI 最低版本 0.7（需要 tools 子命令）。
+ [修复] catalog 对同时属于 video/image 的工具按 bucket 分别去重，magic-hour 等不再从生图列表消失。
+ [优化] `/api/tools`、`/api/tools/catalog`、`/api/tools/detail` 改为缓存优先（搜索/目录 24h、详情 7d），不再每次请求都调用 solgrid CLI。

+ [修复] 节点模型下拉改用平台 catalog 分类数据，不再用 `tools list -q "image generation"` 文本搜索导致「暂无数据」。

+ [调整] 适配 solgrid CLI 0.7：工具搜索与模型目录改用 `solgrid tools list` / `tools categories`，不再依赖 `discover -q`。

## 0.1.4 - 2026-11-25

+ [修复] 文生音频等端点的 `output` 为数组/嵌套对象时没有识别产物：递归解析 `audio`/`data`/`output` 等形状；平台 completed 但没有产物时改为 failed，不再返回空结果。

## 0.1.3 - 2026-11-25

+ [修复] Agent/MCP 修改节点提示词后，已打开的提示词面板会同步新内容，不再用旧本地草稿覆盖回归。

## 0.1.2 - 2026-11-25

+ [调整] 移除 GitHub Actions 的 Docker 镜像构建 workflow。

+ [修复] 悬浮的 Agent 面板支持按住顶部「拖动窗口」自由移动，位置持久化并限制在视口内。

## 0.1.1 - 2026-11-25

+ [修复] 支持 alibaba `/v1/video/wan3.0` 视频端点：480P/720P/1080P、首帧/尾帧、参考图/视频/音频映射，不再落到“暂不支持的模型族”。

+ [修复] 切换画布时自动收起右侧本地 Agent 面板；切换/离开时清空旧会话状态并校验 projectId，避免 `/projects//agent/conversations/.../transcript` 404。

+ [修复] 画布 MCP serverName 按「项目 + 会话」唯一化，避免部分 ACP 实现把 serverName 当全局键时第二个会话冲突。

+ [修复] 图片/视频/音频生成与节点「重新生成」遵循「新建节点 / 原地覆盖」偏好；默认新建时源节点不再被标成失败；有内容节点的失败提示条 4 秒后自动消失。

+ [新增] 底部工具栏可在「外观」里切换到底部/左侧，左侧模式不遮挡画布中部节点。
+ [新增] Agent 面板支持「悬浮/停靠」切换，悬浮时不占用画布宽度。

+ [修复] 导出→导入画布改为自包含：资产复制到新项目目录，节点/会话里的 storageKey 与资产 URL 全部重写。
+ [修复] 生成失败/重试时保留上一次已产出的图片、视频、音频或文本，并显示“已保留上次结果”提示。
+ [修复] 新建画布时旧画布的节点/会话被写入新项目：切换项目先清空状态，未完成 restore 前禁止保存。
+ [修复] 生成费用预估对同一 meter 只取一档，避免 image_tier 多档被累加导致报价翻倍。
+ [修复] `/api/approvals` 顶层 prompt 丢失：支持 params.prompt / 顶层 prompt / 节点 metadata.prompt 回退。
+ [修复] `add_node` 传 JSON Canvas `type:"file"` 时按 x-solgrid.nodeType 或 metadata.mimeType 还原语义类型。
+ [修复] Agent 模型下拉跨 provider 重名：选项值带上 provider，避免同名模型被合并。
+ [修复] ACP 错误保留 `error.data.details`；面板不再在 session 建立失败时显示“没有找到 ACP Agent”。
+ [修复] `canvas_get_state` 摘要补充文本内容与 pluginColor，插件节点不用逐个 get_node。
+ [修复] 旧版 ACP 的 `tool_call_update` 缺少 toolCallId 时按最近 in_progress 工具兜底收尾。
+ [修复] 离开画布时发送 session/close；连续新建节点自动错位，不再叠在画布中心。
+ [修复] 右键菜单把「发送到对话」与节点操作分组，避免夹在复制/删除之间。
+ [调整] Agent prompt 自动附带当前画布 projectId，减少先列全部项目再猜画布。
+ [文档] AI_SETUP 增加 ACP 方法契约；README 增加 Agent 兼容性说明。


+ [新增] 文本节点改为「用本地 Agent 生成」：节点面板不再显示空模型/未接入提示，点击生成会把 nodeId + 要求发给 Agent，Agent 通过新 MCP 工具 `canvas_write_text` 写回节点；失败/超时会标记节点错误。


+ [新增] 恢复上游扩展节点：便利贴、Markdown、HTML（以本地插件形式随构建产物发布，默认启用）。


+ [新增] ACP 支持 WorkBuddy：自动探测 CodeBuddy Code CLI（`codebuddy --acp` / `cbc --acp`），不可用时可用 `CANVAS_ACP_COMMAND/ARGS` 指定；不接受 MCP 注入的实现会自动退化为纯对话。
+ [文档] AI_SETUP 增加 WorkBuddy/CodeBuddy 的 MCP 与 ACP 配置说明。


+ [修复] 右键「发送到对话」后引用显示成纯文本：首次加载当前对话时不再清空刚加入的引用，只有真正切换对话才清空。


+ [修复] 右键「发送到对话」后输入框看不到引用：现在会把节点 marker 插入输入框（与 @ 选中的 token 一致），并自动切到对话页。


+ [修复] Agent 对话里的 `@` 引用画布资产恢复可用：面板会把当前画布快照喂给候选列表，发送时把引用的 nodeId/标题/类型写入 prompt 上下文，并清空引用。
+ [新增] 节点右键菜单新增「发送到对话」：把该节点作为引用加入 Agent 对话（效果等同 @），并自动打开对话面板。


+ [调整] Agent 面板改为「对话 / 历史」两个标签页：历史页以列表展示本画布的会话（标题、预览、时间、当前标记），支持刷新、新建、删除；点击列表项切回对话页。


+ [新增] 画布内 Agent 对话按画布隔离，并且每个画布可建多个对话：右侧面板标签切换、新建、删除；transcript 落盘到项目 `agent/` 目录，重启后保留。
+ [调整] ACP 每个对话独立 session（resume 各自上下文），旧版单一会话自动迁移为「默认会话」。


+ [新增] 节点信息面板显示资产的本机文件路径（支持批量图片列出多份），可一键复制；daemon 新增 `/api/meta` 返回项目目录。


+ [修复] rawBody 契约统一：文档里是字符串，提交时统一解析为对象；daemon 兼容字符串并校验类型，非法值返回 400（不再静默走 family）。
+ [修复] 画布生成/重试/MCP 现在会把节点 rawBody 真正传给 daemon；rawBody 内的 data URL 会落成项目资产再上传。
+ [新增] 未知模型族可用「生成骨架」：`/api/tools/detail` 返回 `skeleton`，参数面板一键填入，MCP `canvas_inspect_tool` 同样可用。



+ [修复] DSH 集成不再假设桌面版：`install --agent dsh` 会按 `DSH_PROFILE` 探测当前 profile（或 `--profile` 显式指定），`sync-config --from` 默认同样探测；画布 ACP 支持 PATH 里的 `dsh` CLI 与 DSH 内部启动环境。


+ [修复] 版本检查与更新日志改查本项目仓库（solgridai/solgrid-canvas），不再误报上游 v0.20.0；更新日志过滤掉 Unreleased。
+ [调整] 顶栏移除插件市场与文档入口；GitHub 图标改指向本项目；插件源默认留空。

## 0.1.0 - 2026-11-20

+ [新增] 首个发布版本：本地画布 + solgrid 生成（图片/视频/音频）+ 成本预估 + 蒙版局部重绘 + 视频片段重生成 + MCP/ACP 双向 Agent 集成 + 生产模式托管。

+ [新增] 新增本地 daemon（零运行时依赖，仅用 Node 内置模块）：画布项目以目录形式落盘，`canvas.json` 采用 JSON Canvas 1.0，节点与连线可被 Agent 和 Obsidian 直接读写；提供项目读写接口与 SSE 变更广播。
+ [调整] 画布项目不再保存在浏览器 localforage，改为由 daemon 托管并双向同步，浏览器只保留内存镜像。
+ [调整] 画布文档写入时剔除 dataURL 与 blob URL，节点只保留 assetId / storageKey；资产层接入前暂不支持内联图片。
+ [修复] 画布编辑产生的 `blob:` 临时地址不再写入 canvas.json，避免刷新后出现无法解析的死链。
+ [新增] daemon 新增资产层：上传即写入 `projects/<id>/assets/<sha256>.<ext>`（内容寻址去重），读取支持 Range；图片、视频、音频不再保存到浏览器 IndexedDB。
+ [新增] daemon 新增 run 队列：`solgrid run` 提交 → `runs get` 轮询 → 产物自动落地 → 记账 cost；幂等键入队落盘、启动可恢复。
+ [新增] daemon 新增工具目录接口（`discover` / `inspect`，缓存 24 小时），供画布动态生成模型与参数表单。
+ [调整] 节点 `storageKey` 改为 `asset:<projectId>/<sha256>.<ext>`，与项目目录里的资产文件一一对应。
+ [新增] 画布图片/视频节点可直接选择 solgrid 模型（provider + endpoint）并生成：daemon 按模型族（alibaba 图像 / wan 视频 / seedance）转换请求体，参考素材经 `files upload` 转公网 URL，产物落 `assets/`。
+ [调整] 图片/视频节点的模型选择器改为平台模型目录（`/api/tools`），不再依赖渠道配置；未选模型时点击生成会提示先选模型。
+ [新增] 生成前弹出确认框，明确 provider / endpoint 与"费用以平台计费为准"。
+ [修复] 视频生成的画布参数与平台枚举对齐：`vquality`（"480"/"720"/"1080"）归一化为平台要求的 `480p`/`720P`，视频比例由画布尺寸推断（首尾帧模式固定 adaptive）。
+ [修复] 提交被平台拒绝（本地参数错误、无幂等键）时标记为 failed 并保留原因，不再误标 uncertain。
+ [新增] 图片/视频节点新增「高级参数 / raw JSON」：展示该端点请求体字段（来自 `inspect`）与参考价，留空用画布参数自动构建，填写后原样作为请求体发送——平台任意端点都能跑。
+ [新增] 设置页「渠道」改为渠道列表：Solgrid 内置渠道（只读、无需 API Key），可展开查看平台目录里的生图/生视频/音频模型（来自 daemon 缓存，非硬编码）。
+ [新增] 偏好设置新增默认模型：默认生图、默认生视频、默认声音模型，按平台目录选择。
+ [调整] 图片/视频节点未单独选模型时使用偏好设置里的默认模型；节点面板显示"使用默认模型"。
+ [新增] 画布右下角「运行历史」：项目内所有生成任务（状态/模型/耗时/花费/错误），支持取消、用同参数重试、删除记录，并可查看画布参数与实际请求体。
+ [新增] 运行记录保存"实际请求体"（built body），失败排查与复现不用再翻 daemon 日志。
+ [调整] 画布改动改为增量 op 提交（节点增删改/连线/元信息），不再每次拖动都整份 PUT；服务端按 op 应用并记录 op 日志（带 revision 冲突检测，失败自动回退整份保存）。
+ [修复] 生成完成时 daemon 把结果写回 `canvas.json` 对应节点：刷新或重开页面也能看到结果，不再停在 loading。
+ [修复] 刷新页面时若该节点仍有活跃 run，不再标记"生成已中断"，而是保持 loading 并轮询文档，daemon 写回后自动显示。
+ [修复] 图片节点的「蒙版局部修改」「多角度」「重新生成」改走 solgrid，不再因为找不到渠道而弹渠道配置；未配置默认模型时给出明确提示。
+ [修复] Agent / 另一个标签页改了画布后，当前页面不用再手动刷新：SSE 刷新的文档会同步到画布本地状态（拖拽/缩放中会延后到操作结束，避免跳动）。
+ [修复] 双击节点标题重命名时悬浮工具条挡住标题：悬停/选中/重命名中的节点层级高于工具条；鼠标移到标题上时工具条自动隐藏。
+ [修复] 输入法组字时占位符与候选文字重叠：组字期间隐藏占位符并暂停输入框 DOM 重建。
+ [修复] 多产物（数量 N > 1）由 daemon 统一写回：第一张回填节点、其余在右侧建节点，刷新前后一致；前端不再各自建节点，避免重复。
+ [修复] 节点「停止」会同时取消 daemon 队列里的 run，避免点了停止平台仍继续计费。
+ [修复] 画布「数量 N」>1 时所有产物都会落到画布（首张回填当前节点，其余在右侧建节点），不再只取第一张。
+ [调整] 移除本地代理：删除 `canvas-proxy` 与设置页「本地代理」页签，渠道与 WebDAV 请求改为直连；删除已下线的 `/image`、`/video` 工作台文件与渠道编辑器组件。
+ [新增] MCP server（stdio，零依赖）：把画布暴露给本地 Agent——读项目/节点、批量改画布、本机文件导入、自动布点、发起生成、等待结果、取消。
+ [新增] 产物布点引擎：图片一列、文本一列，从锚点右侧自动排布并避让已有节点，Agent 不需要自己算坐标。
+ [新增] 生成审批：Agent 发起生成时画布弹出确认框，用户点「允许本次生成」才会入队；拒绝或超时不产生费用。
+ [新增] `solgrid-canvas` CLI：`daemon` / `mcp` / `doctor` / `install --agent codex|claude|dsh`，安装时注册 MCP 并安装技能包；DSH 会直接写入 profile 的 `cordis.patch.yml`（自动备份）而不是只打印 JSON。
+ [调整] 清理旧 Agent 代码：删除本地 canvas-agent 面板/连接/日志/历史/技能视图、canvas-agent 协议客户端、技能 store、站点工具、agent-url 引导与画布 ops 桥接；Agent 面板只保留 ACP 链路。
+ [新增] 发布准备：daemon 可直接托管构建后的前端（SPA fallback + HttpOnly cookie 鉴权），`npm start` 一条命令启动完整产品；新增 `solgrid-canvas setup` 与 `AI_SETUP.md`（喂给本地 Agent 自动安装与配置）。
+ [新增] 视频片段重生成：视频节点工具栏新增入口，悬浮窗里选时间区间、写修改要求，本地 ffmpeg 裁剪/抽帧 → 平台生成 → 拼回原视频（保留原音轨）。两种衔接模式：首尾帧 i2v（默认，拼接最稳）/ 整段重编辑；支持 720P/1080P、费用预估、取消任务、替换原节点或新建子节点。
+ [新增] 生成前成本预估：确认框显示参考图/输出数量、视频时长与分辨率，并按 catalog 的 price.rates 估算 Spark（如 4.29 / 65），实际以平台结算为准。
+ [修复] 入队时把 data URL 参考图落成项目资产再脱敏入库，避免参考图被日志脱敏替换成占位符（smoke-runs 覆盖）。
+ [调整] 回退"裁剪+回贴"的局部重绘实验（拼接感明显），恢复原蒙版编辑：整图 + 蓝色蒙版作为参考，模型输出整图。裁剪/羽化实现保留在 git 历史（5b43bca）备查。
+ [调整] Agent 改为复用上游的右侧停靠面板（可拖宽、带折叠动画），数据层换成 daemon 的 ACP 会话；移除自绘抽屉。
+ [修复] Agent 对话框没反应：SSE 的 `agent.event` 没有派发到面板（此前补丁锚点未命中），现在 Agent 流式消息、审批请求都能实时到达；面板另加 2.5s 轮询兜底。
+ [修复] MCP 导入路径白名单：`canvas_import_local` / `canvas_place_artifacts` 只允许项目目录、inbox 与 `CANVAS_IMPORT_ROOTS`，拒绝 `~/.ssh` 等敏感目录。
+ [修复] 画布写入冲突不再整份 PUT 覆盖：op 带 rev，409 时把本地 op 重放到最新文档（字段级 patch），多次冲突才采纳服务端。
+ [新增] ACP 会话持久化：sessionId 写入项目目录 `agent-session.json`，daemon 重启后自动 `session/resume` 接上上下文。
+ [新增] `solgrid-canvas sync-config`：把桌面版 DSH 的 provider 定义与默认模型同步到 ACP profile（按 id 合并、幂等、自动备份、不含凭证），并映射成 `acp` 行的默认模型。
+ [修复] `solgrid-canvas` 技能缺少 YAML frontmatter（name/description），导致 DSH 技能发现不到；补上后 ACP 会话与桌面会话都能看到并加载。
+ [新增] 画布内嵌「本地 Agent」对话（ACP）：daemon 以 stdio 拉起 ACP Agent（默认 DSH 桌面版），`session/new` 注入 canvas MCP，支持消息流、工具调用过程、停止、模型切换与权限确认；模型与凭证完全来自本地 Agent。
+ [新增] 音频生成接入 solgrid：节点可选平台音频模型（minimax t2a_v2 / elevenlabs text-to-speech / stability 与 elevenlabs 的音效与音乐），音频设置里的音色/格式/语速会映射到对应契约，产物（hex/base64/URL 三种形状）落 `assets/`。
+ [调整] 文本节点提示"暂未接入 solgrid"；移除 `/image`、`/video` 两个独立工作台页面与顶部导航入口。

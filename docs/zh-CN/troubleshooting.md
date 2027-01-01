# 常见问题

[English](../en/troubleshooting.md) | **简体中文** · [全部文档](README.md)

先运行 `npm run doctor`，它会检查常见原因并给出处理命令。

## 启动

**网页打不开，或提示端口被占用。** 17371 可能被其他程序或旧的画布占用，原版 infinite-canvas 用的也是这个端口。如果是旧的画布，运行 `npm run stop` 再重新启动；如果是其他程序，换一个端口启动：`CANVAS_PORT=17372 npm start`。PowerShell 里用：`$env:CANVAS_PORT=17372; npm start`。

**提示「前端还没构建」。** 用 `npm start` 启动，不要用 `npm run daemon`；或者先运行 `npm run build`。

**全部返回 401。** 先打开 http://127.0.0.1:17371/ ，网页在这里取得访问 cookie。开发模式下，检查 `web/.env.local` 里的 `CANVAS_TOKEN` 是否和 `~/.solgrid-canvas/daemon.json` 一致。

**Windows 上构建报权限错误。** 把临时目录指到仓库里：`$env:TMP="$PWD\.tmp-build"; $env:TEMP=$env:TMP; npm run build`。

## 生成

**「还没有安装 solgrid CLI」。** 运行 `npm i -g @solgridai/cli` 和 `solgrid login`，再点刷新。如果已经装了却找不到，请在能运行 `solgrid --version` 的终端里重新启动画布。

**看不到模型，或提示登录错误。** 运行 `solgrid whoami`，报错就运行 `solgrid login`。

**没有默认模型。** 目录里没有画布能直接用的推荐模型时会这样提示。在「配置 → 偏好设置」里选，或在节点上选。

**任务显示「结果未知」。** 画布没能确认结果，可能已经扣费。重新生成前，先到 SolGrid 账号里查一下。

**一直在排队。** 任务一个一个执行，视频可能要几分钟，可以看「运行历史」。如果你同时在别处使用 SolGrid，那边的任务会占用唯一的名额。

**需要代理。** 启动前设置 `HTTPS_PROXY`，它会传给 solgrid CLI。

## 视频

**「片段重生成」失败。** 确认在启动画布的终端里能运行 `ffmpeg -version` 和 `ffprobe -version`，或用 `CANVAS_FFMPEG`、`CANVAS_FFPROBE` 指定完整路径。

**源模型不支持。** 重新生成整段，或换用支持的模型生成的视频。

## Agent

**看不到画布工具。** 安装后要重启 Agent。DSH 请确认装进了正在使用的 profile。运行 `node bin/solgrid-canvas.mjs doctor` 可以看到找到了哪些 Agent。

**Agent 面板找不到 Agent。** 确认 Agent 自己的命令能运行并已登录，然后重启画布。可以用 `CANVAS_ACP_AGENT` 指定一个。

**能对话，但看不到画布。** 这个适配器不接受 MCP 服务，请从 Agent 那边注册，见[接入 Agent](agents.md)。

**导入文件提示 Not allowed。** 把文件放到 `~/.solgrid-canvas/inbox`，或把它所在的目录加进 `CANVAS_IMPORT_ROOTS`。

## 还是没解决

到 [Issues](https://github.com/solgridai/solgrid-canvas/issues) 提问，附上 `npm run doctor` 的输出、系统版本和操作步骤。发之前请去掉令牌和不想公开的素材。见 [SUPPORT.md](../../SUPPORT.md)。

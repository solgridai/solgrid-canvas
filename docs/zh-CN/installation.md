# 安装

[English](../en/installation.md) | **简体中文** · [全部文档](README.md)

想让 Agent 代劳，把 [AI_SETUP.zh-CN.md](../../AI_SETUP.zh-CN.md) 发给它。

## 需要什么

| | 用途 |
|---|---|
| Node.js 22.19 或更高、git | 运行画布 |
| 有余额的 [SolGrid](https://solgrid.ai) 账号，solgrid CLI 0.7 或更高 | 生成图片、视频和音频 |
| ffmpeg 和 ffprobe | 视频封面，重做视频里的一段 |

没有账号也可以打开画布、整理素材、查看示例。

## 安装并启动

```bash
git clone https://github.com/solgridai/solgrid-canvas.git
cd solgrid-canvas
npm start
```

第一次启动会安装依赖并构建前端，大约一分钟，然后打开 http://127.0.0.1:17371 。使用期间不要关终端，按 Ctrl+C 停止。想放在后台运行，用 `npm start -- --detach`，停止用 `npm run stop`。

## 开通生成

```bash
npm i -g @solgridai/cli
solgrid login
```

`solgrid login` 会打开浏览器。登录后就能生成，画布会先用推荐的模型；想换别的，在「配置 → 偏好设置」里选。

## 让 Agent 能搜视频和资料

画布的技能只管画布本身。要让 Agent 搜 TikTok、YouTube 上的视频，或用 SolGrid 的其他工具，把这句话发给它：

> 按 https://solgrid.ai/SKILL.md 安装 SolGrid 技能。

这些工具也走上面装好的 solgrid CLI，按用量收费。

## 安装 ffmpeg

| 系统 | 命令 |
|---|---|
| macOS | `brew install ffmpeg` |
| Windows | `winget install Gyan.FFmpeg` |
| Debian、Ubuntu | `sudo apt install ffmpeg` |

## 检查

```bash
npm run doctor
```

它会列出哪些已经就绪，缺少的会给出要执行的命令。

## 更新

```bash
git pull
npm start
```

代码有变化时会自动重新构建。画布数据不在这个文件夹里，不受影响。跨多个版本更新前，建议先[备份](data-and-privacy.md#备份)。

## 卸载

1. 停掉画布，删除 `solgrid-canvas` 文件夹。
2. 移除 Agent 里的注册：`claude mcp remove --scope user solgrid-canvas` 或 `codex mcp remove solgrid-canvas`。
3. 删除技能包 `~/.agents/skills/solgrid-canvas` 和 `~/.claude/skills/solgrid-canvas`。
4. 画布数据在 `~/.solgrid-canvas`，确定不再需要时才删除。

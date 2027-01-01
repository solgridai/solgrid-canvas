<div align="center">

<img src="docs/assets/logo.svg" width="96" alt="">

# SolGrid Canvas

**开源的无限画布，和你自己的 Agent 一起做视频和动画。**<br>
剧本、参考图、分镜、镜头和配乐放在同一块画布上，存在你自己的电脑里。

[![CI](https://github.com/solgridai/solgrid-canvas/actions/workflows/ci.yml/badge.svg)](https://github.com/solgridai/solgrid-canvas/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node 22.19+](https://img.shields.io/badge/node-22.19%2B-339933.svg)](https://nodejs.org)

[English](README.md) | **简体中文**

[快速开始](#快速开始) · [文档](docs/zh-CN/README.md) · [接入 Agent](docs/zh-CN/agents.md) · [路线图](ROADMAP.md) · [参与贡献](CONTRIBUTING.md)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/canvas-zh-dark.jpg">
  <img src="docs/assets/canvas-zh-light.jpg" alt="画布上的一支 30 秒短片：脚本、产品图、六个镜头的提示词、首帧和视频，以及成片">
</picture>

*应用自带的示例：一支 30 秒短片，从脚本到成片。*

## 能做什么

- **整支片子放在一起。** 每个镜头的提示词、首帧和视频都在一处。人物或产品图连到需要它的镜头上，就会作为参考。有五秒不满意，就只重做那五秒。
- **接入你正在用的 Agent。** Claude Code、Codex、DSH、WorkBuddy、pi、OpenCode 都可以读画布、排镜头、放素材、请求生成，也可以直接在画布里和它们对话。
- **作品和花费都由你掌握。** 项目就是电脑上的普通文件，格式开放。Agent 要花钱生成时，默认必须先经你同意。

![Agent 在画布上搭分镜](docs/assets/agent-storyboard.gif)

*Agent 通过 MCP 排分镜，图片是之前生成好的。*

## 快速开始

需要 [Node.js](https://nodejs.org) 22.19 或更高版本，以及 git。

```bash
git clone https://github.com/solgridai/solgrid-canvas.git
cd solgrid-canvas
npm start
```

第一次启动大约一分钟，然后会打开 http://127.0.0.1:17371 。点「打开画布」先看看，这一步不需要账号。

如果想通过一个示例更直观的了解画布项目，可以导入 [示例项目](https://github.com/solgridai/solgrid-canvas/raw/refs/heads/main/web/public/examples/orveil.zip)。

**要生成图片、视频和音频**，还要装 SolGrid CLI，并登录一个有余额的 [SolGrid](https://solgrid.ai) 账号。只装画布不能生成：

```bash
npm i -g @solgridai/cli
solgrid login
```

**要让 Agent 搜 TikTok、YouTube 上的视频，或查别的资料**，再给它装上 SolGrid 技能。把这句话发给它：

> 按 https://solgrid.ai/SKILL.md 安装 SolGrid 技能。

**要重做视频里的一段**，还需要安装 ffmpeg。运行 `npm run doctor` 可以看到缺什么。

### 让 Agent 帮你装

> 按 https://github.com/solgridai/solgrid-canvas/blob/main/AI_SETUP.zh-CN.md 安装 SolGrid Canvas，装完告诉我哪些已经好了，哪些还要我自己做。

## 接入你的 Agent

```bash
node bin/solgrid-canvas.mjs install --agent claude   # 或 codex、dsh
```

重启 Agent 后发这句话：「新建一块画布，帮我排 3 个镜头：一只猫清晨在窗台上发现一只小鸟。」它会建好画布，把链接给你。其他 MCP 客户端运行 `node bin/solgrid-canvas.mjs mcp-config` 获取配置。详见[接入 Agent](docs/zh-CN/agents.md)。

## 使用前要知道的

- **画布免费，生成收费。** 模型运行在 SolGrid 上，从你的余额里扣费，每次生成前会显示预估费用。[费用说明](docs/zh-CN/generation.md)
- **文件存在你的电脑上，生成时用到的除外。** 生成时，提示词和连到该节点的素材会上传到 SolGrid。画布不收集使用数据。[数据说明](docs/zh-CN/data-and-privacy.md)
- **还没有时间线。** 最后的剪辑请在剪辑软件里完成，时间线是[路线图](ROADMAP.md)上的下一项。
- **还在早期。** 1.0 之前可能会有较大改动。自动测试覆盖 macOS 和 Linux，Windows 只覆盖一部分。

## SolGrid 平台介绍

[SolGrid](https://solgrid.ai) 是一个连接创意需求与创作者的平台，目前以视频、动画等数字创意为主。品牌、团队和个人可以找到适合项目的创作者，先看预览再下单；创作者也可以通过 SolGrid 接到创意制作的订单。

SolGrid 为创作者提供开源素材库、教学视频和[制作工具](https://solgrid.ai/tools)。你可以在素材库里找参考和灵感，通过教学视频学习制作流程，调用图像、视频和音频模型完成创作。

## 基于 infinite-canvas

本项目从 [basketikun/infinite-canvas](https://github.com/basketikun/infinite-canvas) v0.20.0 修改而来，感谢原作者和贡献者，名单见 [CREDITS.md](CREDITS.md)。

之后的主要改动：改为本地 daemon，项目以文件形式保存；统一通过 SolGrid 排队生成；通过 MCP 和 ACP 接入 Agent；移除了直连模型、插件市场和提示词库。两个项目互不兼容，提问题时请提交到你正在使用的那一个。

## 参与贡献

欢迎用中文或英文反馈问题、改文档、写代码。先看 [CONTRIBUTING.md](CONTRIBUTING.md)，编程 Agent 请先读 [AGENTS.md](AGENTS.md)。安全问题请[私下报告](SECURITY.md)。

## 许可证

本项目使用 MIT 许可证，见 [LICENSE](LICENSE)。

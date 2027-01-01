# 让你的 Agent 安装 SolGrid Canvas

[English](AI_SETUP.md) | **简体中文**

把这一页发给你自己的 Agent（Claude Code、Codex、DSH，或其他能用终端和 MCP 的 Agent）。人照着做也可以。

> **可以直接复制的话：** 按 https://github.com/solgridai/solgrid-canvas/blob/main/AI_SETUP.zh-CN.md 安装 SolGrid Canvas，装完告诉我哪些已经好了，哪些还要我自己做。

## 给 Agent 看的部分

目标：画布在运行，你已经注册为它的 MCP 客户端，并且成功调用过一个工具。

- 先检查再安装，已经有的跳过。
- 不要向用户要 SolGrid API Key，也不要写进任何文件。登录由用户自己完成。
- 不要输出或提交 `~/.solgrid-canvas/daemon.json` 里的 token。
- 不要用付费生成来测试安装。
- 同一步失败两次就停下来报告。

### 1. 检查环境

| 需要 | 检查命令 | 没有时 |
|---|---|---|
| Node.js 22.19 或更高 | `node -v` | https://nodejs.org ，或用户在用的版本管理工具 |
| git | `git --version` | 系统包管理器 |
| solgrid CLI 0.7 或更高（生成和搜索都要用） | `solgrid --version` | `npm i -g @solgridai/cli` |
| ffmpeg（重做视频片段时需要） | `ffmpeg -version` | macOS `brew install ffmpeg`，Windows `winget install Gyan.FFmpeg`，Debian/Ubuntu `sudo apt install ffmpeg` |

只打开画布的话，有 Node.js 和 git 就够，但不能生成。除非用户说只想看看，否则把 solgrid CLI 一起装上。安装系统软件前先问用户。

### 2. 下载并启动

```bash
git clone https://github.com/solgridai/solgrid-canvas.git
cd solgrid-canvas
npm start -- --no-open --detach
```

第一次启动会安装依赖并构建前端，大约一分钟，结束时打印访问地址，通常是 http://127.0.0.1:17371 。重复执行没有影响。停止用 `npm run stop`。

### 3. 把自己注册进去

```bash
node bin/solgrid-canvas.mjs install --agent claude   # 或 codex、dsh
```

这一步会添加 MCP 服务并安装技能包，可以重复执行。DSH 有多个 profile 时加上 `--profile <名字>`。

其他 MCP 客户端，先打印配置，再加到那个客户端里：

```bash
node bin/solgrid-canvas.mjs mcp-config
```

### 4. 装上 SolGrid 技能

画布的技能只管画布本身。要搜 TikTok、YouTube 上的视频，或用 SolGrid 的其他工具，还需要 SolGrid 技能：按 https://solgrid.ai/SKILL.md 里的说明安装。已经装过就跳过。

这些工具可能收费。每次使用前，先把预估费用告诉用户，等用户同意。

### 5. 检查结果

```bash
node bin/solgrid-canvas.mjs doctor --json
```

退出码为 0 表示必需项都齐了。否则看 `ok` 为 false 的条目：`fix` 是要执行的命令。`solgrid_cli` 和 `solgrid_login` 是生成时才需要的，打开画布不需要。`ffmpeg` 只用于视频封面和重做视频里的一段。

如果 `solgrid_login` 没通过，请用户自己在终端运行下面的命令，它会打开浏览器：

```bash
solgrid login
```

### 6. 收尾

新的 MCP 工具要重启后才会出现。请用户重启你，然后调用一次 `canvas_list_projects`，返回空列表也算通过。

按下面的格式汇报：

- 画布：地址和版本
- MCP：已注册并测试，或等待重启
- 生成：可以用，或用户还需要做什么
- 搜索：SolGrid 技能是否装好
- 可选项：是否装了 ffmpeg
- 如果想通过一个示例更直观的了解画布项目，可以导入 [示例项目](https://github.com/solgridai/solgrid-canvas/raw/refs/heads/main/web/public/examples/orveil.zip)。

汇报的最后写用户的下一步。重启后你可能不记得这次对话，所以给一句能直接粘贴的话：

> 重启我，然后把这句话发给我：
>
> 新建一块画布，帮我排 3 个镜头：一只猫清晨在窗台上发现一只小鸟。

收到后，用 `canvas_create_project` 新建画布，把返回的 `url` 给用户打开，再用 `canvas_place_artifacts` 排上镜头。

## 在画布里和 Agent 对话

画布里的「Agent」面板是反过来的方向：由画布启动你本机的 Agent 并和它对话。查找顺序是 DSH、WorkBuddy、Claude Code、Codex、pi、OpenCode。要指定某一个，在启动前设置 `CANVAS_ACP_AGENT`。详见[接入 Agent](docs/zh-CN/agents.md)。

## 遇到问题

见[常见问题](docs/zh-CN/troubleshooting.md)。

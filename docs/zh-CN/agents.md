# 接入 Agent

[English](../en/agents.md) | **简体中文** · [全部文档](README.md)

和自己的 Agent 配合有两种方式，可以同时用。

| | 怎么工作 | 适合 |
|---|---|---|
| 从 Agent 出发 | Agent 通过 MCP 操作画布 | 在终端或 Agent 应用里开始的工作 |
| 在画布里 | 「Agent」面板通过 ACP 启动你本机的 Agent | 一边看画布一边对话 |

![Agent 在画布上搭分镜](../assets/agent-storyboard.gif)

*录自真实的 MCP 调用，图片是之前生成好的。*

## 从 Agent 出发（MCP）

```bash
node bin/solgrid-canvas.mjs install --agent claude   # 或 codex、dsh
```

这一步会注册服务并安装[技能包](../../skills/solgrid-canvas/SKILL.md)。重启 Agent 后可以试试：

- 「新建一块画布，帮我排 3 个镜头：一只猫清晨在窗台上发现一只小鸟。」
- 「读一下我的画布，哪些镜头还没有视频？」
- 「把这段剧本拆成六个镜头，排到画布上。」
- 「给镜头 3 生成一张首帧，最多花 20 Spark。」

其他客户端，把下面的配置加到它的 MCP 设置里。`node bin/solgrid-canvas.mjs mcp-config` 会打印填好路径的版本：

```json
{
  "mcpServers": {
    "solgrid-canvas": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/solgrid-canvas/daemon/mcp.mjs"]
    }
  }
}
```

全部工具见 [MCP 工具参考](../reference/mcp-tools.md)（英文）。

### Agent 能做什么，不能做什么

- 能新建画布，也能读取和修改这台电脑上的所有画布。它的改动会高亮，可以撤销。
- 没有你的同意不能花钱，除非你在「配置 → 偏好设置」里打开了自动生成。
- 只能导入项目目录、`~/.solgrid-canvas/inbox`，以及 `CANVAS_IMPORT_ROOTS` 里列出的目录中的文件。
- 接触不到 SolGrid API Key。

## 在画布里（ACP）

打开「Agent」面板，画布会使用找到的第一个 Agent：

| Agent | 需要安装并登录 |
|---|---|
| DSH | `dsh` 或桌面版，建议 0.2.2-rc.5 及以上 |
| WorkBuddy | CodeBuddy Code CLI，即 `codebuddy` 或 `cbc` |
| Claude Code | `claude`，第一次会用 npx 下载适配器 |
| Codex | `codex`，第一次会用 npx 下载适配器 |
| pi | `pi`，第一次会用 npx 下载适配器 |
| OpenCode | `opencode` |

要指定某一个，或使用别的 ACP 适配器，在启动画布前设置：

```bash
CANVAS_ACP_AGENT=codex npm start
CANVAS_ACP_COMMAND=npx CANVAS_ACP_ARGS='["-y","your-acp-adapter"]' npm start
```

Agent 用的是它自己的模型、账号和技能。你输入的内容，以及它从画布读到的内容，会发给它的模型供应商。

有些适配器不接受画布传入的 MCP 服务。这时仍能对话，但它看不到也改不了画布，请改用上面从 Agent 出发的方式。

### DSH 的 profile

DSH 的设置按 profile 分开，要装进你正在用的那个，例如 `install --agent dsh --profile desktop`。想让画布使用同样的供应商和默认模型，运行：

```bash
node bin/solgrid-canvas.mjs sync-config --from desktop --profile acp
```

不会复制凭证，修改前会先备份原文件。

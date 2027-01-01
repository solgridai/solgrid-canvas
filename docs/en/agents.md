# Connect an agent

**English** | [简体中文](../zh-CN/agents.md) · [All docs](README.md)

There are two ways to work with your own agent. You can use both.

| | How | Good for |
|---|---|---|
| From your agent | The agent controls the canvas over MCP | Work that starts in your terminal or agent app |
| Inside the canvas | The **Agent** panel starts your local agent over ACP | Chatting while you look at the canvas |

![An agent building a storyboard](../assets/agent-storyboard.gif)

*Recorded from real MCP calls. The images had been generated earlier.*

## From your agent (MCP)

```bash
node bin/solgrid-canvas.mjs install --agent claude   # or: codex, dsh
```

This registers the server and installs the [skill](../../skills/solgrid-canvas/SKILL.md). Restart the agent, then try:

- "Create a canvas and lay out 3 shots: at dawn, a cat on the windowsill spots a small bird."
- "Read my canvas and tell me which shots have no video yet."
- "Break this script into six shots and lay them out on the canvas."
- "Generate a first frame for shot 3, 20 Spark at most."

For other clients, add this to their MCP settings. `node bin/solgrid-canvas.mjs mcp-config` prints it with your real paths:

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

All tools are listed in the [MCP reference](../reference/mcp-tools.md).

### What an agent can and cannot do

- It can create canvases, and read and edit every canvas on this computer. Its changes are highlighted, and you can undo them.
- It cannot spend money without your approval, unless you turned that on in Settings.
- It can import files only from the project folder, `~/.solgrid-canvas/inbox` and folders you list in `CANVAS_IMPORT_ROOTS`.
- It never sees a SolGrid API key.

## Inside the canvas (ACP)

Open the **Agent** panel. The canvas uses the first agent it finds:

| Agent | What must be installed and signed in |
|---|---|
| DSH | `dsh`, or the desktop app. 0.2.2-rc.5 or later is recommended. |
| WorkBuddy | The CodeBuddy Code CLI, `codebuddy` or `cbc` |
| Claude Code | `claude`. The adapter is downloaded with npx the first time. |
| Codex | `codex`. The adapter is downloaded with npx the first time. |
| pi | `pi`. The adapter is downloaded with npx the first time. |
| OpenCode | `opencode` |

To choose one, or to use another ACP adapter, set this before starting the canvas:

```bash
CANVAS_ACP_AGENT=codex npm start
CANVAS_ACP_COMMAND=npx CANVAS_ACP_ARGS='["-y","your-acp-adapter"]' npm start
```

The agent uses its own model, account and skills. What you type, and what it reads from the canvas, goes to that agent's provider.

Some adapters do not accept an MCP server from the canvas. Chat still works, but the agent cannot see or edit the canvas. Use MCP from the agent's side instead.

### DSH profiles

DSH keeps settings per profile, so install into the one you use, for example `install --agent dsh --profile desktop`. To give the canvas the same provider and default model, run:

```bash
node bin/solgrid-canvas.mjs sync-config --from desktop --profile acp
```

Credentials are not copied, and the file is backed up first.

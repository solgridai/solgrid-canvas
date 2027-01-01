# Set up SolGrid Canvas with an AI agent

**English** | [简体中文](AI_SETUP.zh-CN.md)

Give this page to your own agent (Claude Code, Codex, DSH or any agent with a terminal and MCP). A person can follow the same steps.

> **Prompt to copy:** Install SolGrid Canvas by following https://github.com/solgridai/solgrid-canvas/blob/main/AI_SETUP.md, then tell me what is ready and what I still need to do.

## For the agent

Goal: the canvas is running, you are registered as its MCP client, and you have called one tool successfully.

- Check before you install. Skip what is already there.
- Never ask for a SolGrid API key or write one anywhere. The user signs in themselves.
- Never print or commit the token in `~/.solgrid-canvas/daemon.json`.
- Do not start any paid generation to test the setup.
- Stop and report if a step fails twice.

### 1. Check the basics

| Needed | Check | If missing |
|---|---|---|
| Node.js 22.19 or later | `node -v` | https://nodejs.org or the user's version manager |
| git | `git --version` | the system package manager |
| solgrid CLI 0.7 or later, for generating and searching | `solgrid --version` | `npm i -g @solgridai/cli` |
| ffmpeg, for redoing part of a video | `ffmpeg -version` | macOS `brew install ffmpeg`, Windows `winget install Gyan.FFmpeg`, Debian/Ubuntu `sudo apt install ffmpeg` |

Only Node.js and git are required to open the canvas, but it cannot generate without the solgrid CLI. Install the CLI too, unless the user only wants to look around. Ask the user before installing system packages.

### 2. Get the code and start it

```bash
git clone https://github.com/solgridai/solgrid-canvas.git
cd solgrid-canvas
npm start -- --no-open --detach
```

The first start installs and builds the web app, which takes about a minute. It prints the address, normally http://127.0.0.1:17371. Running it again is safe. To stop it, use `npm run stop`.

### 3. Register yourself

```bash
node bin/solgrid-canvas.mjs install --agent claude   # or: codex, dsh
```

This adds the MCP server and installs the skill. It can be run again safely. For DSH with several profiles, add `--profile <name>`.

For any other MCP client, print the configuration and add it to that client:

```bash
node bin/solgrid-canvas.mjs mcp-config
```

### 4. Add the SolGrid skill

The canvas skill covers the canvas only. To search TikTok and YouTube, or to use other SolGrid tools, you also need the SolGrid skill: install it by following https://solgrid.ai/SKILL.md. Skip this if you already have it.

These tools can cost money. Tell the user the estimated cost before each use and wait for a yes.

### 5. Check the result

```bash
node bin/solgrid-canvas.mjs doctor --json
```

Exit code 0 means everything required is in place. Otherwise look at entries where `ok` is false: `fix` says what to run. `solgrid_cli` and `solgrid_login` are needed to generate, not to open the canvas. `ffmpeg` is needed only for video covers and redoing part of a video.

If `solgrid_login` is not ok, ask the user to run this themselves. It opens a browser:

```bash
solgrid login
```

### 6. Finish

New MCP tools appear after a restart. Ask the user to restart you, then call `canvas_list_projects`. An empty list is a pass.

Report in this form:

- Canvas: address and version
- MCP: registered and tested, or waiting for a restart
- Generating: ready, or what the user still has to do
- Searching: whether the SolGrid skill is installed
- Optional: whether ffmpeg is installed
- For a more intuitive look at a canvas project, import the [example project](https://github.com/solgridai/solgrid-canvas/raw/refs/heads/main/web/public/examples/orveil.zip).

End the report with the user's next step. After a restart you may not remember this conversation, so give them something to paste:

> Restart me, then send this:
>
> Create a canvas and lay out 3 shots: at dawn, a cat on the windowsill spots a small bird.

When they send it, call `canvas_create_project`, give them the `url` to open, and lay out the shots with `canvas_place_artifacts`.

## Let the canvas talk to your agent

The **Agent** panel inside the canvas works the other way: the canvas starts your local agent and chats with it. It looks for DSH, WorkBuddy, Claude Code, Codex, pi and OpenCode, in that order. To choose one, set `CANVAS_ACP_AGENT` before starting. See [Connect an agent](docs/en/agents.md).

## If something goes wrong

See [Troubleshooting](docs/en/troubleshooting.md).

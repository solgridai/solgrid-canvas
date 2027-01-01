# Installation

**English** | [简体中文](../zh-CN/installation.md) · [All docs](README.md)

To have an agent do this for you, give it [AI_SETUP.md](../../AI_SETUP.md).

## What you need

| | Needed for |
|---|---|
| Node.js 22.19 or later, git | Running the canvas |
| A [SolGrid](https://solgrid.ai) account with a balance, and the solgrid CLI 0.7 or later | Generating images, video and audio |
| ffmpeg and ffprobe | Video covers, and redoing part of a video |

You can open the canvas, arrange material and view the example without an account.

## Install and start

```bash
git clone https://github.com/solgridai/solgrid-canvas.git
cd solgrid-canvas
npm start
```

The first start installs and builds the web app, which takes about a minute, then opens http://127.0.0.1:17371. Keep the terminal open while you work, and press Ctrl+C to stop. To run it in the background, use `npm start -- --detach`, and `npm run stop` to stop it.

## Turn on generation

```bash
npm i -g @solgridai/cli
solgrid login
```

`solgrid login` opens a browser. You can generate as soon as you are signed in: the canvas starts with a recommended model. To use another one, choose it in **Settings → Preferences**.

## Let your agent search for videos and data

The canvas skill covers the canvas only. To let your agent search TikTok and YouTube, or use other SolGrid tools, send it this:

> Install the SolGrid skill by following https://solgrid.ai/SKILL.md.

These tools use the same solgrid CLI and are charged by use.

## Install ffmpeg

| System | Command |
|---|---|
| macOS | `brew install ffmpeg` |
| Windows | `winget install Gyan.FFmpeg` |
| Debian, Ubuntu | `sudo apt install ffmpeg` |

## Check everything

```bash
npm run doctor
```

It lists what is ready and prints the command for anything missing.

## Update

```bash
git pull
npm start
```

The web app is rebuilt when the code has changed. Your canvases are kept outside this folder and are not affected. Before a large jump in versions, make a [backup](data-and-privacy.md#back-up).

## Uninstall

1. Stop the canvas and delete the `solgrid-canvas` folder.
2. Remove the agent registration: `claude mcp remove --scope user solgrid-canvas` or `codex mcp remove solgrid-canvas`.
3. Delete the skill folders `~/.agents/skills/solgrid-canvas` and `~/.claude/skills/solgrid-canvas`.
4. Your canvases are in `~/.solgrid-canvas`. Delete that folder only if you no longer want them.

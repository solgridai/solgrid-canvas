# Data and privacy

**English** | [简体中文](../zh-CN/data-and-privacy.md) · [All docs](README.md)

## Where things are

Everything is in `~/.solgrid-canvas` (set `CANVAS_HOME` to use another folder):

| Path | Contents |
|---|---|
| `projects/<id>/canvas.json` | Nodes and connections in the open [JSON Canvas](https://jsoncanvas.org) format |
| `projects/<id>/assets/` | Images, video and audio |
| `projects/<id>/agent/` | Conversations with your agent |
| `projects/<id>/.snapshots/` | Version history |
| `common/` | My Assets |
| `inbox/` | Files an agent may import |
| `trash/` | Deleted canvases, kept for 30 days |
| `canvas.db` | Run history and settings |
| `daemon.json` | The local access token. Do not share it. |

The browser keeps only interface preferences such as theme and zoom.

## What leaves your computer

| When | What | To |
|---|---|---|
| You generate | The prompt, parameters and files on connected nodes | SolGrid, and the model provider it uses |
| You open the model list | A catalog request | SolGrid |
| You use the Agent panel or MCP | What you type and what the agent reads | Your agent's provider |
| The app checks for updates | A request for the version file and changelog | GitHub |

The canvas has no analytics or telemetry.

## Security on your computer

- The daemon listens on `127.0.0.1` only. Do not expose the port to a network; there are no user accounts.
- Requests need a token, which is stored in `daemon.json` and readable only by you.
- SolGrid sign-in is handled by the solgrid CLI. The canvas never sees your key.

To report a security problem, see [SECURITY.md](../../SECURITY.md).

## Back up

- One click: **Backup export** on the canvas list saves all canvases to a ZIP.
- Or stop the canvas and copy `~/.solgrid-canvas`.

To restore, use **Import canvas**, or put the folder back.

Keep `~/.solgrid-canvas` out of folders that sync while the canvas is running. A half-synced database can be damaged.

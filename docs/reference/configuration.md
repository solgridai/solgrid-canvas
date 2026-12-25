# Configuration

Set these as environment variables before starting the canvas. All are optional. Preferences such as default models are in **Settings** in the canvas.

## General

| Variable | Default | |
|---|---|---|
| `CANVAS_HOME` | `~/.solgrid-canvas` | Data folder |
| `CANVAS_PORT` | `17371` | Port. The daemon always listens on `127.0.0.1`. |
| `CANVAS_LANG` | system language | Language of the command line, `en` or `zh` |
| `CANVAS_TOKEN` | generated | Fixed access token, for tests and temporary instances |
| `CANVAS_TRASH_DAYS` | `30` | Days to keep deleted canvases |
| `CANVAS_IMPORT_ROOTS` | none | More folders an agent may import from, separated by `;` or `,` |
| `HTTPS_PROXY`, `HTTP_PROXY`, `NO_PROXY` | none | Passed to the solgrid CLI |

## Programs

| Variable | Default | |
|---|---|---|
| `CANVAS_SOLGRID_BIN` | `solgrid` | Path to the solgrid CLI |
| `CANVAS_FFMPEG`, `CANVAS_FFPROBE` | `ffmpeg`, `ffprobe` | Paths to ffmpeg |
| `CANVAS_WEB_DIST` | `web/dist` | Folder with the built web app |

## Agent panel

| Variable | |
|---|---|
| `CANVAS_ACP_AGENT` | Choose an agent: `dsh`, `workbuddy`, `claude-code`, `codex`, `pi` or `opencode` |
| `CANVAS_ACP_COMMAND` | Command for any other ACP adapter. Skips detection. |
| `CANVAS_ACP_ARGS` | Its arguments, as a JSON array |
| `CANVAS_DSH_EXE` | Path to the DSH desktop app, if it is not found |

## MCP server

The MCP server also reads `CANVAS_HOME`, `CANVAS_PORT`, `CANVAS_TOKEN` and `CANVAS_IMPORT_ROOTS`. Set them in the agent's MCP configuration. `CANVAS_DAEMON_URL` points it at a specific daemon.

## Limits

Change these only if you know you need to. Times are in milliseconds.

| Variable | Default | |
|---|---|---|
| `CANVAS_RUN_IMAGE_TIMEOUT_MS` | `600000` | How long to wait for an image |
| `CANVAS_RUN_AUDIO_TIMEOUT_MS` | `600000` | How long to wait for audio |
| `CANVAS_RUN_VIDEO_TIMEOUT_MS` | `1800000` | How long to wait for a video |
| `CANVAS_ASSET_DOWNLOAD_TIMEOUT_MS` | `120000` | How long one result may take to download |
| `CANVAS_OUTPUT_MAX_ATTEMPTS` | `5` | Download attempts per result |

After a timeout the run becomes `uncertain`, not failed, because it may still finish and be charged.

## Development and tests

| Variable | |
|---|---|
| `CANVAS_DAEMON_URL`, `CANVAS_TOKEN` | Read from `web/.env.local` by the Vite dev server |
| `CANVAS_AUTO_APPROVE=1` | Approves every request. For tests with the fake CLI only: with the real CLI it spends money without asking. |
| `CANVAS_VIDEO_EDIT_FAKE=1` | Skips generation when testing video segments |
| `E2E_*` | See [Testing](../development/testing.md) |

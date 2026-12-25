# Command line

Run commands with `node bin/solgrid-canvas.mjs <command>` from the repository folder. Output follows your system language; set `CANVAS_LANG=en` or `CANVAS_LANG=zh` to choose.

| Command | What it does |
|---|---|
| `start` | Builds the web app if needed, starts the daemon and opens the canvas. Same as `npm start`. |
| `stop` | Stops the daemon, including one running in the background. Same as `npm run stop`. |
| `doctor` | Checks Node, the build, the solgrid CLI, sign-in, ffmpeg and local agents. |
| `install --agent claude\|codex\|dsh` | Registers the MCP server with an agent and installs the skill. |
| `mcp-config` | Prints the MCP configuration for any other client, as JSON. |
| `mcp` | Runs the MCP server on stdio. Your agent starts this. |
| `setup` | Installs dependencies and builds, without starting. |
| `daemon` | Starts the daemon without checking the build. |
| `sync-config` | DSH only. Copies the provider and default model from one profile to another. |
| `--version`, `--help` | |

## start

| Option | |
|---|---|
| `--open`, `--no-open` | Open the browser or not. By default it opens only from an interactive terminal. |
| `--detach` | Run in the background and return when the canvas is ready. |

If the canvas is already running, `start` prints its address and exits 0.

With npm, put options after `--`: `npm start -- --no-open --detach`.

## stop

Stops the daemon on `CANVAS_PORT`, however it was started. Exits 0 when it has stopped or was not running. Exits 1, and stops nothing, if the port belongs to another program or to a canvas with a different `CANVAS_HOME`.

## doctor

Exits 0 when everything required is in place, otherwise 1. `--json` prints:

```json
{
  "ok": false,
  "version": "0.6.2",
  "home": "/Users/you/.solgrid-canvas",
  "url": "http://127.0.0.1:17371",
  "checks": [
    { "id": "node", "ok": true, "required": true, "label": "…" },
    { "id": "solgrid_login", "ok": false, "required": true, "label": "…", "fix": "solgrid login" }
  ],
  "agents": []
}
```

Check ids: `node`, `web_build`, `solgrid_cli`, `solgrid_login`, `daemon`, `ffmpeg`. Rely on the ids, not on `label`, which is translated.

## install

Safe to run again; the old entry is replaced. If the agent's own command is not found, it prints the configuration to add by hand and exits 1.

| Option | |
|---|---|
| `--profile <name>` | DSH only. Which profile to install into. |

If `CANVAS_HOME` or `CANVAS_PORT` is set, the values are saved with the registration.

## setup

`--force` rebuilds even if the build is current.

# Troubleshooting

**English** | [简体中文](../zh-CN/troubleshooting.md) · [All docs](README.md)

Start with `npm run doctor`. It checks the common causes and prints the fix.

## Starting

**The page does not open, or the port is in use.** Another program, or an older copy of the canvas, may be using 17371. The original infinite-canvas uses the same port. If it is an older copy of this canvas, run `npm run stop` and start again. Otherwise start on another port: `CANVAS_PORT=17372 npm start`. In PowerShell: `$env:CANVAS_PORT=17372; npm start`.

**"The web app has not been built yet."** Run `npm start` instead of `npm run daemon`, or run `npm run build`.

**Everything returns 401.** Open http://127.0.0.1:17371/ itself first; that is where the page gets its access cookie. In development, check that `CANVAS_TOKEN` in `web/.env.local` matches `~/.solgrid-canvas/daemon.json`.

**The build fails on Windows with a permission error.** Point the temp folder into the repository: `$env:TMP="$PWD\.tmp-build"; $env:TEMP=$env:TMP; npm run build`.

## Generating

**"The solgrid CLI is not installed yet."** Run `npm i -g @solgridai/cli` and `solgrid login`, then press refresh. If it is installed but not found, restart the canvas from a terminal where `solgrid --version` works.

**No models, or a sign-in error.** Run `solgrid whoami`. If it reports an error, run `solgrid login`.

**No default model.** The catalog has no recommended model the canvas can use as is. Choose one in **Settings → Preferences**, or on the node.

**A run says "Unknown result".** The canvas lost track of it and you may have been charged. Look at your SolGrid account before running it again.

**A run has been queued for a long time.** Runs go one at a time, and a video can take several minutes. See **Run history**. If you are also using SolGrid elsewhere, that run takes the only slot.

**Behind a proxy.** Set `HTTPS_PROXY` before starting. It is passed to the solgrid CLI.

## Video

**"Regenerate segment" fails.** Check that `ffmpeg -version` and `ffprobe -version` work in the terminal you started from, or set `CANVAS_FFMPEG` and `CANVAS_FFPROBE` to full paths.

**The source model does not support it.** Regenerate the whole clip, or use a clip from a model that does.

## Agents

**The canvas tools do not appear.** Restart the agent after installing. For DSH, check that you installed into the profile you are using. Run `node bin/solgrid-canvas.mjs doctor` to see which agents were found.

**The Agent panel finds no agent.** Check that the agent's own command works and is signed in, then restart the canvas. Set `CANVAS_ACP_AGENT` to choose one.

**It chats but cannot see the canvas.** That adapter does not accept MCP servers. Register the canvas from the agent's side; see [Connect an agent](agents.md).

**"Not allowed" when importing a file.** Move the file to `~/.solgrid-canvas/inbox`, or add its folder to `CANVAS_IMPORT_ROOTS`.

## Still stuck

Open an [issue](https://github.com/solgridai/solgrid-canvas/issues) with the output of `npm run doctor`, your system and the steps. Remove tokens and private material first. See [SUPPORT.md](../../SUPPORT.md).

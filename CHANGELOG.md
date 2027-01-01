# Changelog

**English** | [简体中文](CHANGELOG.zh-CN.md)

Notable changes to SolGrid Canvas. The Chinese file has the full detail for 0.5.1 and earlier; this one is a summary. For history before the fork, see the [upstream changelog](docs/development/upstream-changelog.md).

## Unreleased

## 0.6.5 - 2027-01-01

+ [Added] An agent can create a canvas and give you the link, and can add content to an empty canvas. Before, you had to create one by hand first.

+ [Added] An empty canvas shows one sentence you can say to your agent. Setup also ends with a first sentence to paste after you restart the agent.

+ [Added] When you have not chosen a model, the canvas uses a recommended one, so you can generate as soon as you are signed in. New video nodes start at 480p and 5 seconds, which is quicker; change it any time.

+ [Changed] The model list shows names instead of API paths, with the ones that are ready to use first.

+ [Fixed] When an agent is connected from outside, the top bar says so, for example "Claude Code connected". It used to say disconnected.

+ [Fixed] What an agent adds to an empty canvas is moved into view. It could end up behind the top bar.

+ [Fixed] The default models you choose in **Preferences** are no longer lost when you refresh the page.

## 0.6.3 - 2026-12-30

+ [Changed] SolGrid Canvas has its own logo: the SolGrid star set into a sheet of canvas. It replaces the original project's triangle in the top bar, the browser tab and the README.
+ [Fixed] Generating without the solgrid CLI, or without signing in, now says which step is missing and opens the panel with the commands. It used to say only that there was no default model. When the default model is what is missing, it opens **Preferences**, where you can choose one, instead of pointing to **Providers**.

+ [Added] The home page and `npm start` remind you to install the solgrid CLI and sign in before generating.

+ [Docs] The setup guides now include the SolGrid skill, which an agent needs to search TikTok and YouTube.

+ [Docs] README and the setup guide now explain how to import the example project; the empty-canvas prompt is now **Open canvas**.

## 0.6.2 - 2026-12-25

+ [Fixed] Security: a web page on another port of your computer could start a paid generation, or approve one, while you were signed in to the canvas. The daemon now accepts changes only from the canvas's own address.

+ [Fixed] Ctrl+C now stops the canvas while its page is open. Before, the daemon kept waiting for the page to close.

+ [Fixed] On Windows, `npm run stop` could crash with a Node assertion after stopping the daemon. It now exits cleanly.

+ [Added] `npm run stop` stops the canvas, including one running in the background.

+ [Fixed] The canvas no longer shares browser storage with the original infinite-canvas. Opened at the same address, it could delete the original app's saved assets and model settings. Language, theme, canvas positions and media that earlier versions saved in the browser are still read.

+ [Fixed] The play button on video nodes is visible in the light theme.

## 0.6.1 - 2026-12-23

+ [Changed] Merged the Dependabot web dependency upgrades: React 19.3.1, i18next 27, react-i18next 18, three 0.187, ESLint 10 with a compatible react-hooks plugin, and a refreshed lockfile. `npm audit` reports 0 vulnerabilities; the existing react-hooks rule set is kept during this upgrade.

+ [Fixed] macOS CI teardown race: daemon shutdown now terminates in-flight gateway child processes, and smoke tests retry temporary-directory removal on ENOTEMPTY.

+ [Fixed] Cancelling the cost confirmation no longer leaves the new node stuck on “Generating”. This affected regenerating a node that already has content, local mask edits and multi-angle; the node now stays ready to generate, with its prompt and model kept.

+ [Docs] The release guide now installs the command from the release archive. The previous `npm install -g github:…` command produced an install that could not start.

## 0.6.0 - 2026-12-23

+ [Changed] Video nodes show their cover with a large play button instead of a player. Click it, or double-click the node, to play in the preview window. Moving around a canvas with many videos no longer reloads them.

+ [Fixed] Text, icons, borders and dividers in the toolbars above nodes are readable in the dark theme.

+ [Optimized] The approval list updates when something changes instead of checking constantly. If the connection drops, it checks every 5 to 30 seconds, and it pauses while the page is hidden.

+ [Fixed] After a restart, a run that is past its time limit is looked up on the platform once more before it is marked "Unknown result". Submitting a run again restarts its time limit.

+ [Fixed] If the asset library cannot be read, My Assets shows the error with a retry button, and nothing is written. Before, an empty list could replace your library. Assets that very early versions kept only in the browser are not carried over.

+ [Fixed] If the only result of a run fails to download, the download is retried. Before, the run failed at once.

+ [Fixed] When you and an agent edit the same canvas, changes you make while it is saving are kept, and so are canvas settings and connections to nodes that were just added.

+ [Fixed] Retrying an image collects its reference images again and asks you to confirm the cost. Local mask edits, multi-angle and retries from Run history now work the same way.

+ [Fixed] Results that the platform finishes late are still downloaded, and unexpected errors in the queue are handled.

+ [Fixed] `install --agent claude` and `install --agent codex` no longer crash, and are safe to run again. Claude Code now finds the skill.

+ [Added] `mcp-config` prints the MCP configuration for other clients, and `doctor --json` prints its results as JSON.

+ [Changed] `npm start` checks the build first and rebuilds it when it is out of date.

+ [Fixed] Importing through MCP works when an allowed folder is reached through a symbolic link, such as `/var` on macOS. Upload errors now say what went wrong.

+ [Changed] MCP tools have English descriptions and annotations.

+ [Fixed] When the solgrid CLI is missing, the Providers settings show the commands to install it and sign in.

+ [Changed] The 3D library is part of the app and is no longer loaded from a CDN.

+ [Added] An empty canvas list offers **Open the example**, a finished 30-second film.

+ [Changed] A canvas you have not opened before is fitted to the window, and the interface follows the browser language by default.

+ [Fixed] The summary in Run history follows the interface language.

+ [Docs] New README, AI setup guide, and user, reference and development docs. The README, AI setup guide, user docs and changelog are in English and Chinese.

+ [Changed] The packages are now named `@solgridai/canvas` and `solgrid-canvas-web`. They are not published to npm.

+ [Changed] Automated tests now also cover macOS, Windows and video editing, and each release comes with an archive.

## 0.5.1 - 2026-12-22

+ [Fixed] Asset requests accept suffix ranges (`bytes=-N`).

+ [Fixed] Width and height are read correctly for all WebP variants.

+ [Fixed] Applied operations are remembered across daemon restarts, so repeating an `idempotencyKey` never applies a change twice.

+ [Changed] The daemon, MCP and ACP all read their version from the `VERSION` file.

## 0.5.0 - 2026-12-22

+ [Fixed] Paid runs can only be approved from the canvas itself: the daemon checks an HttpOnly cookie and a same-origin request instead of a header anyone could send.

+ [Fixed] The daemon only answers requests addressed to this computer, which blocks DNS rebinding.

+ [Fixed] Markdown nodes are sanitised, and their libraries are bundled instead of loaded from a CDN.

+ [Fixed] On Windows, search terms can no longer inject commands into the solgrid CLI.

+ [Fixed] Assets are served with `nosniff`, and generated SVG files are rejected.

+ [Fixed] Generation queue: clear timeouts, serial recovery after a restart, cancelled runs stay cancelled, and partial results are retried in the background.

+ [Fixed] Editing at the same time as an Agent replays your unsaved changes onto the latest document instead of overwriting it.

+ [Fixed] Redoing a video segment uses the source node's own model and says so when that model cannot do it.

+ [Changed] Removed direct browser-to-model calls, stored API keys, the plugin system, WebDAV sync and the prompt library. Markdown, HTML, sticky notes and 3D panoramas are built-in nodes.

+ [Changed] My Assets is stored on disk by the daemon.

+ [Optimized] Faster dragging, selecting and zooming on large canvases. Video posters are extracted automatically.

## 0.4.1 - 2026-12-21

+ [Added] The Agent panel detects Claude Code, Codex, pi and OpenCode. Choose one with `CANVAS_ACP_AGENT`.

+ [Fixed] Redone video segments stay in sync with the original sound and keep the end of the film.

+ [Changed] Requires Node 22.19 or later and works with solgrid CLI 0.7.1.

## 0.4.0 - 2026-12-10

+ [Changed] The HTTP API moved to `/api/v1` with consistent success and error shapes. The old `/api/*` paths are gone.

+ [Added] Browser end-to-end tests (`npm run e2e`).

## 0.3.6 - 2026-12-10

+ [Fixed] Images no longer show a wrong size of 1024×1024. Existing projects are repaired when opened.

## 0.3.5 - 2026-12-09

+ [Fixed] Videos are generated with sound by default on Wan 3.0 and Seedance.

## 0.3.4 - 2026-12-09

+ [Added] Double-click a reference thumbnail in the prompt panel to jump to its node.

+ [Added] Video nodes show their real resolution on the canvas.

## 0.3.3 - 2026-12-08

+ [Fixed] Clearer hover state in the context menu and a tidier group toolbar.

## 0.3.2 - 2026-12-04

+ [Fixed] Collapsed groups keep their size and members when moved.

## 0.3.1 - 2026-12-03

+ [Added] Whiteboard nodes: draw on a blank board or annotate an image, then use the result as a reference.

+ [Changed] Group layout, colour, collapse and lock moved to the group's own toolbar.

## 0.3.0 - 2026-12-03

+ [Added] Version history, project trash, backup export and in-canvas search.

+ [Added] Group layouts, colours, collapse and lock. Alignment, distribution and snapping.

+ [Added] View-only mode, per-node lock, layout check, and highlights for changes made by an Agent.

+ [Added] `idempotencyKey` for `canvas_apply_ops`, and `canvas_set_viewport` for showing the user where to look.

+ [Fixed] New image results fit their real aspect ratio and inherit the correct reference images.

## 0.2.3 - 2026-11-27

+ [Added] `canvas_fit_group`, plus filtering and paging in `canvas_get_state`.

+ [Fixed] Chinese input no longer loses characters or moves the cursor in node editors.

+ [Fixed] Unknown fields in canvas operations are reported instead of ignored.

## 0.2.2 - 2026-11-26

+ [Fixed] Nodes created for multiple results use each result's real aspect ratio.

## 0.2.1 - 2026-11-26

+ [Fixed] Deleting a project closes its Agent sessions first, and an exited Agent process no longer blocks requests.

## 0.2.0 - 2026-11-26

+ [Added] Cost estimates with an optional `maxCostSpark` limit, and asynchronous batch approvals for Agents.

+ [Added] An opt-in setting that lets an Agent start generation without asking each time.

+ [Added] Clean-up of assets that no canvas uses.

+ [Fixed] Results that could not be written back to the canvas are retried, including after a restart.

## 0.1.4 - 2026-11-25

+ [Fixed] Audio results returned as nested objects are recognised.

## 0.1.3 - 2026-11-25

+ [Fixed] An open prompt panel picks up changes made by an Agent.

## 0.1.2 - 2026-11-25

+ [Fixed] The floating Agent panel can be moved, and its position is remembered.

## 0.1.1 - 2026-11-25

+ [Added] Wan 3.0 video, conversations per canvas, "Send to chat", sticky notes, Markdown and HTML nodes, WorkBuddy support.

+ [Added] Agents can write text nodes with `canvas_write_text`.

+ [Fixed] Exported canvases are self-contained when imported.

## 0.1.0 - 2026-11-20

+ [Added] First release: a local canvas with image, video and audio generation through SolGrid, cost estimates, image edits with a mask, video segment redo, and two-way Agent integration over MCP and ACP.

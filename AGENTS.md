# AGENTS.md

Instructions for coding agents and people working on this repository. To install and use the canvas, see [AI_SETUP.md](AI_SETUP.md). To control a running canvas, see [skills/solgrid-canvas/SKILL.md](skills/solgrid-canvas/SKILL.md).

SolGrid Canvas is a local app: a zero-dependency Node daemon plus a React web app. It is a fork of basketikun/infinite-canvas and does not track upstream.

## Commands

Node 22.19 or later. Web unit tests also need [Bun](https://bun.sh).

| Command | What it does |
|---|---|
| `npm --prefix web ci` | Install web dependencies. The root and `daemon/` have none. |
| `npm run daemon` and `npm run dev` | Development, in two terminals. Open http://localhost:3000. |
| `npm start` | Build if needed, then run the app on http://127.0.0.1:17371. |
| `npm run check` | Everything CI runs. Run it before you say you are done. |
| `npm run smoke:runs` | One daemon test file. Also `:store`, `:mcp`, `:gateway`, `:queue`, `:cli`. |
| `npm run smoke:video` | Video segment tests. Needs `ffmpeg`. |
| `npm run docs:mcp` | Regenerate the MCP reference after changing `daemon/mcp-tools.mjs`. |

Tests use temporary data folders and a fake `solgrid` CLI. They need no account and cost nothing. When you start the app by hand, set `CANVAS_HOME` and `CANVAS_PORT` so you do not touch the user's real canvases.

## Map

| Path | Contents |
|---|---|
| `daemon/server.mjs` | HTTP routes under `/api/v1`, auth, static files, SSE |
| `daemon/store.mjs`, `ops.mjs`, `assets.mjs` | Projects on disk, canvas edits, content-addressed assets |
| `daemon/runs.mjs`, `gateway.mjs`, `families.mjs` | Generation queue, the `solgrid` CLI, request bodies per model family |
| `daemon/approvals.mjs` | Approval before an Agent spends money |
| `daemon/mcp.mjs`, `mcp-tools.mjs` | MCP server (Agent → canvas) and its tool definitions |
| `daemon/acp.mjs` | ACP client (canvas → Agent) |
| `daemon/smoke*.mjs` | Daemon tests |
| `web/src/pages/canvas/project.tsx` | The canvas page |
| `web/src/components/canvas/`, `lib/canvas/`, `stores/canvas/` | Canvas UI, pure helpers, state |
| `web/src/i18n/locales/` | `zh-CN.ts` and `en-US.ts`, which must have the same keys |
| `bin/solgrid-canvas.mjs` | Command line |

More detail: [docs/development/architecture.md](docs/development/architecture.md).

## Rules that must hold

Breaking one of these is a bug, whatever the tests say.

1. **Money needs a yes.** An Agent's generation request waits for approval on the canvas, unless the user turned on auto-start in Settings. Only the canvas page can approve. Never add another way to start a paid run.
2. **Only the daemon spends.** The web app never calls a generation API and never holds a key.
3. **Generation goes through the `solgrid` CLI,** without `--wait`, with an idempotency key saved before submitting. A retry reuses the same key.
4. **`uncertain` is never retried automatically.** The platform may already have charged.
5. **One run at a time** by default. The platform allows one per account.
6. **The project folder is the source of truth.** `projects/<id>/canvas.json` and `assets/` are the product data.
7. **No binary data in documents.** Nodes store `asset:<projectId>/<sha256>.<ext>`. No data URLs, base64 or blobs in documents, stores or logs.
8. **No hard-coded model list.** A model is `{provider, endpoint, params}` from the live catalog.
9. **Never read other tools' credentials** (`~/.claude`, `~/.codex`, `~/.dsh`). The one exception is `sync-config`, which the user runs and which skips credentials.
10. **Local only.** Listen on `127.0.0.1`. Never log tokens, keys or data URLs.
11. **Existing projects must keep opening.** When the format in `canvas.json`, `project.json` or `canvas.db` changes, raise `schemaVersion` and migrate old data.

## Conventions

- Match the code around you. Keep changes small and on topic. The daemon stays free of dependencies.
- User-facing text goes in both locale files. No hard-coded strings or colours in components; use the theme tokens.
- Read and write business data through the daemon. `localforage` is only for interface preferences.
- Reuse the existing toolbar, panel and modal styles. Icons come from `lucide-react`.
- MCP tool descriptions and errors are in English and say what to do next.
- Existing code comments are in Chinese. New ones can be in Chinese or English.
- Ask before changing a timeout, retry count, size limit or concurrency limit.
- Some files use CRLF. Keep each file's line endings.

## Before you finish

1. Run `npm run check`. If you could not run something, say so.
2. If users will notice the change, add a line under `Unreleased` in both `CHANGELOG.md` and `CHANGELOG.zh-CN.md`, in the format `+ [Fixed] …` / `+ [修复] …`. The app parses it.
3. Update the matching page in `docs/en` and `docs/zh-CN`.
4. Do not commit `.env*`, `web/dist` or anything from `~/.solgrid-canvas`.

## What the platform does

Measured facts that explain some odd-looking code:

- Text-to-image is synchronous on the platform and takes 46–60 seconds, with occasional 504 or 520 errors.
- A failed submit does not mean no run was created. Look it up with the same idempotency key; only a 404 means it was not.
- Result URLs expire in about 24 hours and have no CORS headers, so the daemon downloads them.
- `422 daily_budget_exceeded` can be retried later. It is not a failure.
- There is no image inpainting endpoint. Mask edits send the whole image plus the mask as references.
- "Count N" means N queued runs, not N parallel requests.

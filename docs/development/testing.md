# Testing

No test needs a SolGrid account or spends money, except the end-to-end option marked below.

| Command | Covers | Needs |
|---|---|---|
| `npm run check` | Everything in this table except the last three | Bun |
| `npm run typecheck`, `npm run lint` | Web app | |
| `npm test` | Web unit tests in `web/tests` | [Bun](https://bun.sh) |
| `npm run smoke:store` | Projects, assets, auth, ops | |
| `npm run smoke:runs`, `smoke:queue` | Generation queue, recovery, cancelling, cost | |
| `npm run smoke:mcp` | MCP tools end to end | |
| `npm run smoke:gateway` | Calling the CLI, Windows quoting | |
| `npm run smoke:cli` | `doctor`, `install`, `mcp-config` | |
| `npm run docs:check` | Links, versions, generated MCP reference | |
| `npm run smoke:agent` | Agent panel | A local agent that is signed in |
| `npm run smoke:video` | Cutting and joining video | ffmpeg |
| `npm run e2e` | The app in a real browser | Chrome |

The smoke tests start a daemon on their own port with a temporary `CANVAS_HOME` and a fake CLI, `daemon/test/fake-solgrid.mjs`. They do not touch your canvases.

## End to end

`npm run e2e` starts its own daemon, dev server and Chrome. Set `CHROME_PATH` if Chrome is not found, and `E2E_VERBOSE=1` for logs.

> **This costs money:** `E2E_REAL_GENERATION=1 npm run e2e` generates one real image. Choose the model with `E2E_PROVIDER`, `E2E_ENDPOINT` and `E2E_PROMPT`.

## Adding a test

- Pure logic in the web app: a file in `web/tests`.
- A route, the queue or storage: a `check(...)` in the matching `daemon/smoke-*.mjs`.
- A bug fix: first add a check that fails without the fix.

`node scripts/perf-baseline.mjs` measures saving and loading a 500-node canvas. Run it before and after changing `store.mjs` or `ops.mjs`.

# Architecture

```mermaid
flowchart LR
    User((You)) --> Web[Web app<br/>React]
    Agent[Your agent] -- MCP, stdio --> MCP[mcp.mjs]
    Web <-- HTTP + SSE --> Daemon[Daemon<br/>127.0.0.1:17371]
    MCP -- HTTP --> Daemon
    Daemon -- ACP, stdio --> Agent
    Daemon --> Files[(~/.solgrid-canvas<br/>canvas.json · assets · canvas.db)]
    Daemon -- solgrid CLI --> SolGrid[(SolGrid<br/>models)]
```

The daemon owns the data and is the only part that spends money. The web app and the MCP server are both clients of it.

## Why it is built this way

**Local files, open format.** A project is a folder with JSON Canvas and ordinary media files. People can back it up and agents can read it without the app.

**No daemon dependencies.** It uses only Node built-ins, including `node:sqlite`. There is nothing to compile, and less to audit in the part that holds the token.

**The solgrid CLI instead of an HTTP client.** The CLI owns sign-in, keys and the gateway protocol. The canvas never holds a key.

**Agents in both directions.** MCP lets any agent work on the canvas. ACP lets the canvas start the agent the user already has, with its own model and skills.

## How a generation runs

1. The page confirms the cost with the user, or an agent creates an approval and the user accepts it on the page.
2. The daemon saves the run with a new idempotency key, then queues it. One worker takes runs in order.
3. `families.mjs` turns canvas parameters into the model's request body. Local references are uploaded with `solgrid files upload`.
4. `gateway.mjs` calls `solgrid run` without `--wait`, saves the platform's run id, and polls.
5. Results are downloaded into `assets/`, because their URLs expire. The node is updated through the same ops as any other edit, and the page is told over SSE.

After a restart, a run with a platform id is polled again. A run that has only an idempotency key is looked up first. If the outcome cannot be determined, it becomes `uncertain` and is never resubmitted automatically.

## How edits stay in step

The page and agents send ops with the `rev` they last saw. If someone else changed the canvas in between, the daemon answers 409. The page replays its own unsaved ops on the latest document and tries again, so neither side overwrites the other. Moving the view does not change `rev`.

## Who may do what

| | Page | Agent (token) |
|---|---|---|
| Read and edit canvases | yes | yes |
| Import files | what the user picks | allowed folders only |
| Start a paid run, approve one | yes | no |

The page is recognised by an HttpOnly cookie plus a same-origin request. Same origin includes the port: browsers send the cookie to every port on this computer, so a page on another local port must not count as the canvas. The daemon refuses writes with any other `Origin`, and any `Host` other than this computer. In development the Vite proxy replaces the `Origin` of its own page only. Approvals expire after 5 minutes.

An agent with a terminal can do anything the user can, including running the solgrid CLI directly. The approval protects against surprises in normal use. It is not a sandbox.

## Web app

`pages/canvas/project.tsx` is the canvas. State is in Zustand stores under `stores/canvas/`; pure helpers with tests are in `lib/canvas/`. Only visible nodes are rendered, and below 35% zoom they become plain blocks. Text comes from `i18n/locales/`, and a test checks that both languages have the same keys.

`"app": "infinite-canvas"` in export packages comes from upstream and is kept so that existing packages still load.

Browser storage is named `solgrid-canvas`. Up to 0.6.1 it was `infinite-canvas`, the same as upstream, whose default port is also 17371. That old storage is a read-only fallback: never write to it or delete from it, because the data may belong to the original app.

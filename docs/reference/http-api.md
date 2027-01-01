# HTTP API

The daemon serves the web app and MCP server from `http://127.0.0.1:17371/api/v1`. It is an internal API and can change between minor versions. For agents, prefer [MCP](mcp-tools.md).

## Requests

Send the token from `~/.solgrid-canvas/daemon.json` as `x-canvas-token`. The web app uses an HttpOnly cookie instead. Requests must be addressed to `127.0.0.1` or `localhost`.

```bash
TOKEN=$(node -p "JSON.parse(require('fs').readFileSync(require('os').homedir()+'/.solgrid-canvas/daemon.json')).token")
curl -H "x-canvas-token: $TOKEN" http://127.0.0.1:17371/api/v1/projects
```

Success is `{ "data": …, "meta": … }`. Failure is `{ "error": { "code": "not_found", "message": "…", "details": … } }`. Rely on `code`, not on `message`.

Common codes: `not_found`, `confirmation_required` (403), `rev_conflict` (409; `details.rev` has the current rev), `schema_too_new`, `invalid_raw_body`, `solgrid_cli_missing` and `solgrid_unavailable` (502).

`GET /health` needs no token and returns the version, data folder and uptime.

**Some requests need the canvas page.** Those marked "page only" return 403 `confirmation_required` with a token alone. This covers everything that starts or approves a paid run. To generate from a script, create an approval and let the user decide.

## Projects

| Method | Path | |
|---|---|---|
| GET | `/projects` | List. Add `?include=document` for full documents. |
| GET, PUT, DELETE | `/projects/:id` | Read, save `{project, expectRev}`, move to trash |
| POST | `/projects/:id/ops` | Edit: `{ops, expectRev?, idempotencyKey?}`. Ops are described under [`canvas_apply_ops`](mcp-tools.md#canvas_apply_ops). |
| GET | `/projects/:id/ops` | Log of edits |
| POST | `/projects/:id/assets?mime=…` | Upload a file as the request body |
| GET | `/projects/:id/assets/:file` | Read a file. Supports ranges. |
| POST | `/projects/:id/assets/gc` | Remove unused files older than 7 days |
| GET | `/projects/:id/diagnostics/assets`, `…/layout` | Missing files, layout problems |
| GET, POST | `/projects/:id/snapshots` | Version history |
| POST | `/projects/:id/snapshots/:snap/restore` | Go back to a version (page only) |
| DELETE | `/projects/:id/snapshots/:snap` | |
| GET | `/trash` | |
| POST, DELETE | `/trash/:id/restore`, `/trash/:id` | Restore, delete for good (page only) |

## Models and runs

| Method | Path | |
|---|---|---|
| GET | `/catalog` | Image, video and audio models. Cached for 24 hours; add `?refresh=1` to update. `ready` marks models the canvas has a form for; `starter` is the one to use when nothing is chosen. |
| GET | `/tools?q=…` | Search |
| GET | `/tools/inspect?provider=…&endpoint=…` | Schema, price and `skeleton` |
| GET, POST | `/runs` | List with `?projectId=`, or start one (page only) |
| GET, DELETE | `/runs/:id` | |
| POST | `/runs/:id/cancel` | |
| POST | `/runs/:id/retry` | Run again with the same parameters (page only) |
| POST | `/approvals` | `{projectId, items: [{nodeId, provider, endpoint, params}], maxCostSpark?}` |
| GET | `/approvals?projectId=…`, `/approvals/:id` | `pending`, `approved`, `denied` or `expired` |
| POST | `/approvals/:id/decision` | `{allow}` (page only) |
| POST | `/video-edits` | Redo part of a video (page only) |
| GET, POST | `/video-edits/:id`, `/video-edits/:id/cancel` | |

`params.rawBody` replaces the generated request body. It may be an object or a JSON string. `data:` URLs in it are saved as assets, and `asset:` references are uploaded, before the request is sent.

## Agent panel

| Method | Path | |
|---|---|---|
| GET | `/agent/status` | Which agent was found for the panel, and in `external`, the agents connected over MCP |
| POST | `/agent/presence` | Sent by the MCP server so the canvas can show who is connected: `{id, name, leaving?}`. Expires after 60 seconds. |
| GET, POST | `/projects/:id/agent/conversations` | |
| PATCH, DELETE | `/projects/:id/agent/conversations/:cid` | |
| GET | `…/:cid/transcript` | |
| POST | `…/:cid/messages`, `…/:cid/cancel`, `…/:cid/model` | |
| GET, POST | `/agent/permissions`, `/agent/permissions/:id` | Requests from the agent for permission. Answering is page only. |

## Other

| Method | Path | |
|---|---|---|
| GET | `/events?client=<id>` | Server-sent events: `project.updated`, `project.ops`, `project.deleted`, `agent.viewport`, `agent.presence` and run updates |
| GET, PUT | `/settings` | Preferences. Writing is page only. |
| GET, PUT | `/library` | My Assets. Writing is page only. |
| POST | `/common/assets` | Upload to My Assets |
| GET | `/meta` | Version and folders |

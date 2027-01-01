---
name: solgrid-canvas
description: >
  Work on the user's local SolGrid Canvas: read nodes and connections, edit the canvas, place local images,
  video, audio or text on it, start image, video or audio generation (the user approves the cost on the canvas),
  and wait for results. Use when the user mentions SolGrid Canvas, "the canvas", a storyboard or a shot list on it,
  or says "在画布上…", "读一下画布", "把这些图或文字放到画布上", "把这两个节点连起来", "生成/重新生成这个节点",
  "拉片/分镜的结果放到画布", "无限画布".
---

# SolGrid Canvas

The canvas runs on the user's computer. Everything below goes through the `solgrid-canvas` MCP server. Some hosts prefix tool names, for example `mcp__solgrid_canvas__canvas_get_state`; match on the `canvas_*` part.

If no `canvas_*` tool is available, the server is not registered. In the solgrid-canvas folder run `node bin/solgrid-canvas.mjs install --agent claude` (or `codex`, `dsh`), then ask the user to restart you.

## What this skill does not cover

Searching TikTok, YouTube or the web, downloading a reference video and looking up data are not canvas tools. Use the `solgrid` skill for them. If you do not have it, tell the user and offer to install it from https://solgrid.ai/SKILL.md. Do not say it cannot be done, and do not write a scraper instead. These calls can cost money: give the estimate and wait for a yes.

If a call fails with `solgrid_cli_missing`, the user needs `npm i -g @solgridai/cli` and then `solgrid login`. They sign in themselves.

## Choose a tool

| To do this | Use |
|---|---|
| Find the canvas | `canvas_list_projects` |
| Start a new one | `canvas_create_project`, then give the user its `url` |
| See what is on it | `canvas_get_state` (large canvas: `mode: "summary"` first), `canvas_get_node` |
| Add files or text | `canvas_place_artifacts` |
| Write into a text node | `canvas_write_text` |
| Move, connect, rename, delete, group | `canvas_apply_ops`, `canvas_fit_group` |
| Pick a model | `canvas_list_tools`, `canvas_inspect_tool` |
| Generate | `canvas_run_nodes` → `canvas_wait_approval` → `canvas_watch_run` |
| Show the user where to look | `canvas_set_viewport` |
| Check your work | `canvas_validate_layout` |

## Rules

1. Read before you write. Use real node ids and the current `rev`.
2. Do not work out coordinates. `canvas_place_artifacts` finds free space, with or without an anchor node. Use `canvas_apply_ops` for positions only when the user asks for a specific layout.
3. Change only what was asked. Do not tidy, rename or delete other nodes.
4. Generation costs money. `canvas_run_nodes` returns an `approvalId` at once and nothing runs until the user approves on the canvas. Tell the user what you are asking for. If they decline or the request expires, stop. Do not submit it again.
5. `uncertain` means the platform may already have charged. Report it. Never retry on your own. For `failed`, pass on the error.
6. References come from connections. Assets on upstream nodes are sent as reference images; do not put local paths in `params`.
7. Imports are limited to the project folder, `~/.solgrid-canvas/inbox` and folders in `CANVAS_IMPORT_ROOTS`. If a file is refused, ask the user to move it into the inbox. Do not look for a way around it.
8. Never ask for, read or pass on a SolGrid API key.

## Examples

**Start something new** (also when there is no canvas yet)

```
canvas_create_project { title: "Cat and bird" }       → projectId, url: give the user the url
canvas_place_artifacts { projectId, layout: "row",
                         items: [{ kind: "text", title: "Shot 1", text: "…" }, …] }
```

**Lay out a storyboard from a script**

```
canvas_list_projects                                  → projectId
canvas_get_state { projectId, mode: "summary" }       → the script node
canvas_place_artifacts { projectId, anchorNodeId: scriptNode, layout: "grid",
                         items: [{ kind: "text", title: "Shot 1", text: "…" }, …] }
canvas_validate_layout { projectId }
```

**Generate a frame**

```
canvas_run_nodes { projectId, nodeIds: ["f1"] }        → approvalId; uses the node's model, or a starter model
canvas_wait_approval { approvalId }                   → runs (call again while pending)
canvas_watch_run { runId }                            → outputs; the node is already updated
```

**Make a new video from one that is doing well**

1. Find candidates with the `solgrid` skill. Show the user a few with links and numbers, and let them pick one.
2. Study it: save key frames and a shot list to `~/.solgrid-canvas/inbox`, then place them on the canvas as reference.
3. Write a new script and new shots. Keep what makes it work, such as the hook, the pace and the order of shots. Do not copy its footage, words, people or brand.
4. Lay out the new shots, generate first frames, and generate video once the user likes them.

**Put local results on the canvas** (for example frames and notes from studying a video)

Save the files to `~/.solgrid-canvas/inbox`, then place them all in one `canvas_place_artifacts` call next to the video node.

**A model without a built-in form**

`canvas_inspect_tool` returns a `skeleton`. Fill it in and pass it as `params.rawBody`. It must be an object, not a string.

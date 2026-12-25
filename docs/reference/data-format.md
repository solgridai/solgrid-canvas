# Data format

A project is a folder: `~/.solgrid-canvas/projects/<id>/`.

```text
project.json     Title, dates, appearance, schemaVersion, rev
canvas.json      Nodes and edges, JSON Canvas 1.0
*.bak            The previous version of each of the two files above
assets/          <sha256>.<ext>, with a <sha256>.json next to it
agent/           Conversations with your agent
.snapshots/      Version history
```

## canvas.json

The file follows [JSON Canvas 1.0](https://jsoncanvas.org/spec/1.0/), so any JSON Canvas reader can show the layout, text and connections. Media nodes point to `asset:` references, which other tools do not resolve. Anything JSON Canvas does not define is under `x-solgrid`.

```json
{
  "x-solgrid": { "format": "solgrid-canvas/1", "chatSessions": [], "activeChatId": null },
  "nodes": [
    { "id": "script", "type": "text", "x": 0, "y": 0, "width": 480, "height": 320, "text": "# Script",
      "x-solgrid": { "nodeType": "text", "title": "Script", "metadata": { "status": "success" } } }
  ],
  "edges": [{ "id": "e1", "fromNode": "script", "toNode": "frame1" }]
}
```

- Text nodes use `text`. Images, video and audio are `file` nodes.
- `x-solgrid.nodeType` holds the real type: `text`, `image`, `video`, `audio`, `config`, `group`, `whiteboard` and the note types.
- An edge means the first node is a reference for the second.

While the canvas is running, edit through [MCP](mcp-tools.md) or the [HTTP API](http-api.md) rather than the file. Changes made directly to the file do not update an open page and can be overwritten.

## Assets

A file is stored once under the SHA-256 of its content and referenced as `asset:<projectId>/<sha256>.<ext>`. Data URLs and blob URLs are removed when a document is saved.

Files no node uses are not deleted right away. Clean-up keeps anything newer than 7 days.

## Versions

`rev` goes up when the content changes, not when someone only moves the view. Send it as `expectRev` to detect edits made in between.

`schemaVersion` is the format of the project. A project from a newer version is not opened, and the app asks you to update instead.

## canvas.db

A SQLite file with run history, settings, the model catalog cache and the log of edits. Losing it does not affect your canvases.

## Export package

**Export** and **Backup export** produce a ZIP:

```text
projects.json    { "app": "infinite-canvas", "version": 3, "exportedAt", "projects": [{ "project", "files": [{ "storageKey", "path", "mimeType", "bytes" }] }] }
<path>           The files listed above
```

`app` keeps its original value so that older packages still import. On import, a project gets a new id and its asset references are rewritten.

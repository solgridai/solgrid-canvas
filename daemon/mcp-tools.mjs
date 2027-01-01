// MCP tool definitions. Kept apart from mcp.mjs so docs/reference/mcp-tools.md can be generated from them.
// After changing anything here, run `npm run docs:mcp`.

export const INSTRUCTIONS = `SolGrid Canvas is an infinite canvas on the user's computer for making videos and animation. Scripts, reference images, shots, clips and audio are nodes; connections pass references downstream.

Usual order: canvas_list_projects, then canvas_get_state, then edit or generate. For new work, or when there is no canvas yet, call canvas_create_project and give the user its url to open.
- Read before you write, and use real node ids.
- To add files or text, use canvas_place_artifacts. It finds free space, so do not work out coordinates yourself.
- canvas_run_nodes costs money. It asks the user for approval on the canvas and returns at once. Call canvas_wait_approval, then canvas_watch_run. If the user declines or the request expires, stop and do not submit again.
- A run that ends as "uncertain" may already have been charged. Tell the user; never retry it on your own.
- Never ask for or handle a SolGrid API key.`;

const CANVAS_NODE_SCHEMA = {
    type: "object",
    required: ["id", "type"],
    properties: {
        id: { type: "string" },
        type: { type: "string" },
        title: { type: "string" },
        position: {
            type: "object",
            required: ["x", "y"],
            properties: { x: { type: "number" }, y: { type: "number" } },
        },
        x: { type: "number" },
        y: { type: "number" },
        width: { type: "number" },
        height: { type: "number" },
        metadata: { type: "object" },
    },
    additionalProperties: true,
};

const CANVAS_EDGE_SCHEMA = {
    type: "object",
    required: ["id", "fromNodeId", "toNodeId"],
    properties: {
        id: { type: "string" },
        fromNodeId: { type: "string" },
        toNodeId: { type: "string" },
    },
    additionalProperties: true,
};

const CANVAS_OPS_SCHEMA = {
    type: "array",
    maxItems: 500,
    items: {
        oneOf: [
            { type: "object", required: ["type", "node"], properties: { type: { const: "add_node" }, node: CANVAS_NODE_SCHEMA } },
            { type: "object", required: ["type", "id", "patch"], properties: { type: { const: "update_node" }, id: { type: "string" }, patch: { type: "object" } } },
            { type: "object", required: ["type", "ids"], properties: { type: { const: "remove_nodes" }, ids: { type: "array", items: { type: "string" } } } },
            { type: "object", required: ["type", "edge"], properties: { type: { const: "add_edge" }, edge: CANVAS_EDGE_SCHEMA } },
            { type: "object", required: ["type", "ids"], properties: { type: { const: "remove_edges" }, ids: { type: "array", items: { type: "string" } } } },
            { type: "object", required: ["type", "patch"], properties: { type: { const: "update_meta" }, patch: { type: "object" } } },
            { type: "object", required: ["type", "ids", "dx", "dy"], properties: { type: { const: "move_nodes" }, ids: { type: "array", items: { type: "string" } }, dx: { type: "number" }, dy: { type: "number" } } },
            {
                type: "object",
                required: ["type", "placements"],
                properties: {
                    type: { const: "place_nodes" },
                    placements: { type: "array", items: { type: "object", required: ["id", "x", "y"], properties: { id: { type: "string" }, x: { type: "number" }, y: { type: "number" } } } },
                },
            },
            { type: "object", required: ["type", "viewport"], properties: { type: { const: "set_viewport" }, viewport: { type: "object", required: ["x", "y", "k"], properties: { x: { type: "number" }, y: { type: "number" }, k: { type: "number" } } } } },
        ],
    },
};

const ARTIFACT_ITEMS_SCHEMA = {
    type: "array",
    items: {
        oneOf: [
            {
                type: "object",
                required: ["kind", "text"],
                properties: { kind: { const: "text" }, text: { type: "string" }, title: { type: "string" } },
                additionalProperties: true,
            },
            {
                type: "object",
                required: ["kind"],
                properties: {
                    kind: { enum: ["image", "video", "audio"] },
                    path: { type: "string" },
                    storageKey: { type: "string" },
                    title: { type: "string" },
                    width: { type: "number" },
                    height: { type: "number" },
                },
                additionalProperties: true,
            },
        ],
    },
};

const projectId = { type: "string", description: "From canvas_list_projects." };
const READ = { readOnlyHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

export const TOOLS = [
    {
        name: "canvas_list_projects",
        title: "List canvases",
        description: "List every canvas on this computer with its id, title and last update. Start here to get a projectId.",
        annotations: READ,
        inputSchema: { type: "object", properties: {} },
    },
    {
        name: "canvas_create_project",
        title: "Create a canvas",
        description: "Create an empty canvas and return its projectId and url. Use it when the user starts something new or has no canvas yet; to continue earlier work, use the canvas they already have. Give the user the url so they can watch. Then add content with canvas_place_artifacts.",
        annotations: WRITE,
        inputSchema: { type: "object", properties: { title: { type: "string", description: "A short name for the work, in the user's language." } }, required: ["title"] },
    },
    {
        name: "canvas_get_state",
        title: "Read a canvas",
        description: "Read a canvas: its rev, viewport, node summaries and connections. On a large canvas, start with mode=summary, then narrow down with types, bbox, limit and offset. Use canvas_get_node for the full detail of one node.",
        annotations: READ,
        inputSchema: {
            type: "object",
            properties: {
                projectId,
                nodeIds: { type: "array", items: { type: "string" }, description: "Return only these nodes." },
                includeConnections: { type: "boolean", default: true },
                mode: { type: "string", enum: ["full", "summary"], default: "full", description: "summary returns only id, type, title, position, size and status, without prompts or content." },
                types: { type: "array", items: { type: "string" }, description: 'Filter by node type, for example ["image","text"].' },
                bbox: { type: "object", description: "Return only nodes that overlap this area.", properties: { x: { type: "number" }, y: { type: "number" }, width: { type: "number" }, height: { type: "number" } } },
                limit: { type: "number", default: 200, description: "Maximum number of nodes to return. Compare with total to page through." },
                offset: { type: "number", default: 0 },
            },
            required: ["projectId"],
        },
    },
    {
        name: "canvas_get_node",
        title: "Read a node",
        description: "Read one node in full, with its upstream and downstream connections.",
        annotations: READ,
        inputSchema: { type: "object", properties: { projectId, nodeId: { type: "string" } }, required: ["projectId", "nodeId"] },
    },
    {
        name: "canvas_validate_layout",
        title: "Check the layout",
        description: "Find layout problems: positions that are not whole numbers, images or videos with the wrong aspect ratio, members outside their group, links to missing groups, and groups that overlap each other or other nodes.",
        annotations: READ,
        inputSchema: { type: "object", properties: { projectId }, required: ["projectId"] },
    },
    {
        name: "canvas_apply_ops",
        title: "Edit a canvas",
        description:
            "Apply a batch of edits. Either all of them take effect or none do. Each op has a type: add_node{node}, update_node{id,patch}, remove_nodes{ids}, add_edge{edge}, remove_edges{ids}, update_meta{patch}, move_nodes{ids,dx,dy}, place_nodes{placements:[{id,x,y}]}, set_viewport{viewport}. add_node.node needs id, type, position:{x,y}, width and height. add_edge.edge needs id, fromNodeId and toNodeId. Write a node's text to patch.metadata.content and its title to patch.title (not metadata.title). update_meta accepts title, backgroundMode, showImageInfo, showNodeLabels, viewport, activeChatId and chatSessions. Unknown fields are rejected. Changing the project viewport moves the view of whoever has the canvas open; to show the user something, use canvas_set_viewport instead. Returns the new rev; on failure, failedOpIndex says which op was wrong.",
        annotations: { ...WRITE, destructiveHint: true },
        inputSchema: {
            type: "object",
            properties: {
                projectId,
                ops: CANVAS_OPS_SCHEMA,
                expectRev: { type: "number", description: "Fail with rev_conflict if the canvas has changed since this rev." },
                idempotencyKey: { type: "string", description: "Sending the same key again does not apply the edits twice." },
                retryOnConflict: { type: "integer", minimum: 0, maximum: 10, description: "How many times to retry on the latest rev after a conflict. Only for edits that are safe to replay." },
            },
            required: ["projectId", "ops"],
        },
    },
    {
        name: "canvas_write_text",
        title: "Write a text node",
        description: "Put text into a text node and mark it as done. Prefer this to canvas_apply_ops for writing scripts, prompts and notes.",
        annotations: { ...WRITE, destructiveHint: true, idempotentHint: true },
        inputSchema: {
            type: "object",
            properties: { projectId, nodeId: { type: "string" }, text: { type: "string" }, title: { type: "string", description: "Also rename the node." } },
            required: ["projectId", "nodeId", "text"],
        },
    },
    {
        name: "canvas_place_artifacts",
        title: "Place files and text",
        description: "Put images, videos, audio or text on the canvas in free space. With anchorNodeId, they go next to that node and are connected to it. Without it, they go below what is already there, or at the start of an empty canvas. Each item is {kind, title?} plus text for text, or path or storageKey for media. Do not work out coordinates yourself.",
        annotations: WRITE,
        inputSchema: {
            type: "object",
            properties: {
                projectId,
                anchorNodeId: { type: "string", description: "Optional. Items are placed to the right of this node." },
                items: ARTIFACT_ITEMS_SCHEMA,
                connect: { type: "boolean", default: true, description: "Connect the anchor to every new node. No effect without an anchor." },
                groupTitle: { type: "string" },
                layout: { type: "string", enum: ["auto", "row", "column", "grid"], default: "auto" },
                gap: { type: "number", description: "Space between items in pixels. Default 48." },
            },
            required: ["projectId", "items"],
        },
    },
    {
        name: "canvas_import_local",
        title: "Import local files",
        description: "Copy local files into the project's assets and return their storageKeys, without creating nodes. Files must be in the project folder, the inbox folder (~/.solgrid-canvas/inbox) or a folder listed in CANVAS_IMPORT_ROOTS.",
        annotations: { ...WRITE, idempotentHint: true },
        inputSchema: { type: "object", properties: { projectId, paths: { type: "array", items: { type: "string" }, description: "Absolute paths." } }, required: ["projectId", "paths"] },
    },
    {
        name: "canvas_fit_group",
        title: "Fit a group to its members",
        description: "Recalculate a group's frame around its members. Members do not move. Pass groupId, or pass nodeIds to find the group they belong to.",
        annotations: { ...WRITE, idempotentHint: true },
        inputSchema: {
            type: "object",
            properties: {
                projectId,
                groupId: { type: "string", description: "Leave out to find the group from nodeIds." },
                nodeIds: { type: "array", items: { type: "string" }, description: "Count only these members. Leave out to use every member of the group." },
            },
            required: ["projectId"],
        },
    },
    {
        name: "canvas_set_viewport",
        title: "Show the user a place",
        description: "Move the view of the open canvas to a position, to show the user what you are working on. Nothing is saved.",
        annotations: { ...WRITE, idempotentHint: true },
        inputSchema: {
            type: "object",
            properties: { projectId, viewport: { type: "object", description: "x and y are the screen offset, k is the zoom.", properties: { x: { type: "number" }, y: { type: "number" }, k: { type: "number" } }, required: ["x", "y", "k"] } },
            required: ["projectId", "viewport"],
        },
    },
    {
        name: "canvas_list_tools",
        title: "Search models",
        description: "Search the models available on SolGrid. Returns provider, endpoint, description, price and whether the model can be used now (invocationEnabled, unavailableReason). Free.",
        annotations: { readOnlyHint: true, openWorldHint: true },
        inputSchema: { type: "object", properties: { query: { type: "string", description: 'For example "image to video".' } }, required: ["query"] },
    },
    {
        name: "canvas_inspect_tool",
        title: "Read a model's parameters",
        description: "Get a model's request schema, price and a request skeleton. For a model the canvas has no form for, fill in the skeleton and pass it to canvas_run_nodes as params.rawBody (an object, not a string). Free.",
        annotations: { readOnlyHint: true, openWorldHint: true },
        inputSchema: { type: "object", properties: { provider: { type: "string" }, endpoint: { type: "string" } }, required: ["provider", "endpoint"] },
    },
    {
        name: "canvas_run_nodes",
        title: "Generate (paid)",
        description:
            "Ask to generate images, video or audio for one or more nodes. This costs the user Spark. It shows an approval request on the canvas and returns an approvalId at once; nothing runs until the user approves. Then call canvas_wait_approval for the runIds. Leave out provider, endpoint or prompt to use what is set on each node; a node with no model uses the starter model for its type. Assets on upstream nodes are sent as references.",
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        inputSchema: {
            type: "object",
            properties: {
                projectId,
                nodeIds: { type: "array", items: { type: "string" }, description: "Every node to generate, up to 50 per approval." },
                nodeId: { type: "string", description: "A single node. Prefer nodeIds." },
                provider: { type: "string" },
                endpoint: { type: "string" },
                params: { type: "object", description: "Overrides such as prompt, size, count, seconds, resolution, videoMode and generateAudio. rawBody sends a request body as is; reference images in it must be public https URLs." },
                maxCostSpark: { type: "number", description: "Refuse to create the approval if the estimate is higher than this." },
            },
            required: ["projectId"],
        },
    },
    {
        name: "canvas_wait_approval",
        title: "Wait for approval",
        description: "Wait until the user approves or declines, up to timeoutSeconds. If it is still pending, call again. When approved, returns the runs. If denied or expired, stop.",
        annotations: READ,
        inputSchema: { type: "object", properties: { approvalId: { type: "string" }, timeoutSeconds: { type: "number", default: 30 } }, required: ["approvalId"] },
    },
    {
        name: "canvas_get_approval",
        title: "Check approval",
        description: "Get an approval's status without waiting: pending, approved, denied or expired. When approved, returns the runs.",
        annotations: READ,
        inputSchema: { type: "object", properties: { approvalId: { type: "string" } }, required: ["approvalId"] },
    },
    {
        name: "canvas_watch_run",
        title: "Wait for a result",
        description: "Wait for a run to finish and return its status, cost in Spark and outputs (storageKeys). The result is also written to its node. Video can take several minutes; if it is still running, call again. On failed or uncertain, tell the user the error and do not retry on your own.",
        annotations: READ,
        inputSchema: { type: "object", properties: { runId: { type: "string" }, timeoutSeconds: { type: "number", default: 300 } }, required: ["runId"] },
    },
    {
        name: "canvas_cancel_run",
        title: "Cancel a run",
        description: "Cancel a queued or running generation. Work the platform has already started may still be charged.",
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
        inputSchema: { type: "object", properties: { runId: { type: "string" } }, required: ["runId"] },
    },
];

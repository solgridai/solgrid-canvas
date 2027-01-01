// MCP server（stdio）：把画布暴露给本地 Agent。零依赖，手写 JSON-RPC。
// 所有实际操作转发给 daemon；MCP 自己不碰 solgrid、不碰文件写入。
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { layoutArtifacts, openSpaceAnchor, validateLayout } from "./layout.mjs";
import { INSTRUCTIONS, TOOLS } from "./mcp-tools.mjs";
import { VERSION } from "./version.mjs";

const DAEMON_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.CANVAS_HOME || path.join(os.homedir(), ".solgrid-canvas");
const PORT = Number(process.env.CANVAS_PORT || 17371);
const BASE = process.env.CANVAS_DAEMON_URL || `http://127.0.0.1:${PORT}`;

let token = "";

function readToken() {
    if (process.env.CANVAS_TOKEN) return process.env.CANVAS_TOKEN;
    try {
        return JSON.parse(fs.readFileSync(path.join(ROOT, "daemon.json"), "utf8")).token || "";
    } catch {
        return "";
    }
}

async function ping() {
    try {
        const response = await fetch(`${BASE}/health`);
        return response.ok;
    } catch {
        return false;
    }
}

// 画布没开时自动拉起 daemon（stdio 进程保持 MCP 生命周期，daemon 独立常驻）。
// 预热和第一次工具调用可能同时到，共用一次启动，否则会拉起两个 daemon 抢同一个数据库。
let starting = null;
function ensureDaemon() {
    starting ||= startDaemon().finally(() => {
        starting = null;
    });
    return starting;
}

async function startDaemon() {
    if (await ping()) return;
    const child = spawn(process.execPath, [path.join(DAEMON_DIR, "server.mjs")], {
        detached: true,
        stdio: "ignore",
        env: { ...process.env, CANVAS_HOME: ROOT, CANVAS_PORT: String(PORT) },
    });
    child.unref();
    for (let i = 0; i < 60; i++) {
        await new Promise((resolve) => setTimeout(resolve, 150));
        if (await ping()) return;
    }
    throw new Error(`The canvas daemon did not start at ${BASE}. Run \`npm start\` in the solgrid-canvas folder, or set CANVAS_PORT if the port is in use.`);
}

async function api(pathname, init) {
    const apiPath = pathname.startsWith("/api/") ? `/api/v1${pathname.slice(4)}` : pathname;
    const response = await fetch(`${BASE}${apiPath}`, {
        method: init?.method || "GET",
        body: init?.body,
        headers: {
            "content-type": "application/json",
            ...(token ? { "x-canvas-token": token } : {}),
        },
    });
    const text = await response.text();
    const data = text ? JSON.parse(text) : null;
    if (!response.ok) {
        const message = data?.error?.message || (typeof data?.error === "string" ? data.error : "") || `HTTP ${response.status}`;
        const error = new Error(message);
        error.status = response.status;
        error.data = data;
        throw error;
    }
    return data?.data ?? data;
}

const MIME_BY_EXT = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".m4a": "audio/mp4",
};

const PROJECTS_DIR = path.join(ROOT, "projects");
const INBOX_DIR = path.join(ROOT, "inbox");
const SENSITIVE_DIRS = [".ssh", ".aws", ".gnupg", ".config", ".dsh", ".codex", ".claude"];

function realOrSelf(dir) {
    try {
        return fs.realpathSync(dir);
    } catch {
        return dir;
    }
}

// Agent 只能导入：项目目录、inbox、显式配置的根；敏感目录一律拒绝
function resolveImportPath(projectId, filePath) {
    try {
        fs.mkdirSync(INBOX_DIR, { recursive: true });
    } catch {
        /* 目录创建失败时仍按原白名单逻辑报错 */
    }
    let real;
    try {
        real = fs.realpathSync(path.resolve(filePath));
    } catch {
        throw new Error(`File not found: ${filePath}`);
    }
    const home = os.homedir();
    const sensitive = SENSITIVE_DIRS.map((name) => path.join(home, name));
    if (sensitive.some((dir) => real === dir || real.startsWith(`${dir}${path.sep}`))) {
        throw new Error(`Refused: ${real} is in a folder that may hold credentials. Do not try another path to it.`);
    }
    const extraRoots = (process.env.CANVAS_IMPORT_ROOTS || "")
        .split(/[;,]/)
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => path.resolve(item));
    // 白名单目录本身也要解析符号链接，否则 macOS 的 /var → /private/var 会误拒
    const roots = [path.join(PROJECTS_DIR, projectId), INBOX_DIR, ...extraRoots].map(realOrSelf);
    if (!roots.some((root) => real === root || real.startsWith(`${root}${path.sep}`))) {
        throw new Error(`Not allowed: ${real}\nImports are limited to the project folder, ${[INBOX_DIR, ...extraRoots].join(", ")}. Ask the user to copy the file into ${INBOX_DIR}, or to add a folder with CANVAS_IMPORT_ROOTS.`);
    }
    if (!fs.statSync(real).isFile()) throw new Error(`Not a file: ${filePath}`);
    return real;
}

async function uploadFile(projectId, filePath) {
    const buffer = fs.readFileSync(filePath);
    const mime = MIME_BY_EXT[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    const response = await fetch(`${BASE}/api/v1/projects/${projectId}/assets?mime=${encodeURIComponent(mime)}`, {
        method: "POST",
        body: buffer,
        headers: { "content-type": mime, ...(token ? { "x-canvas-token": token } : {}) },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.error?.message || `Upload failed: HTTP ${response.status}`);
    const saved = data?.data ?? data;
    return { storageKey: `asset:${projectId}/${saved.file}`, url: `/api/v1/projects/${projectId}/assets/${saved.file}`, bytes: saved.bytes, mime };
}

function pickNodeSummary(node) {
    return {
        id: node.id,
        type: node.type,
        title: node.title,
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
        width: node.width,
        height: node.height,
        status: node.metadata?.status,
        prompt: node.metadata?.prompt,
        provider: node.metadata?.provider,
        endpoint: node.metadata?.endpoint,
        storageKey: node.metadata?.storageKey,
        content: typeof node.metadata?.content === "string" ? node.metadata.content.slice(0, 2000) : undefined,
        pluginColor: node.metadata?.pluginColor,
        locked: Boolean(node.metadata?.locked),
    };
}

function pickNodePositionSummary(node) {
    return {
        id: node.id,
        type: node.type,
        title: node.title,
        position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
        size: { width: node.width, height: node.height },
        status: node.metadata?.status,
    };
}

// ---- 在画布上显示「哪个 Agent 连着」----
// 定时报到，退出时告别；daemon 一段时间没收到就当作已离开。画布自己拉起的 Agent（ACP）另有状态，不重复报。
const PRESENCE_INTERVAL_MS = 20000;
const PRESENCE_ID = crypto.randomUUID();
const AGENT_NAMES = { "claude-code": "Claude Code", "claude-ai": "Claude", "codex-mcp-client": "Codex", opencode: "OpenCode" };
let agentName = "";

async function reportPresence(leaving = false) {
    if (!agentName || process.env.CANVAS_AGENT_INSIDE) return;
    token ||= readToken();
    await api("/api/agent/presence", { method: "POST", body: JSON.stringify({ id: PRESENCE_ID, name: agentName, leaving }) }).catch(() => undefined);
}

async function leave() {
    await Promise.race([reportPresence(true), new Promise((resolve) => setTimeout(resolve, 500))]);
    process.exit(0);
}

function nodeNotFound(id) {
    return `Node not found: ${id}. Call canvas_get_state to list the current nodes.`;
}

async function getProject(projectId) {
    return (await api(`/api/projects/${projectId}`)).project;
}

function collectParams(node, project) {
    const incoming = project.connections.filter((edge) => edge.toNodeId === node.id).map((edge) => project.nodes.find((item) => item.id === edge.fromNodeId)).filter(Boolean);
    const references = incoming.map((item) => item.metadata?.storageKey).filter((key) => typeof key === "string" && key.startsWith("asset:"));
    // 文档里 rawBody 是 JSON 文本，这里解析成对象再交给 daemon；解析失败直接报给 Agent
    let rawBody;
    const rawText = node.metadata?.rawBody;
    if (typeof rawText === "string" && rawText.trim()) {
        try {
            const parsed = JSON.parse(rawText);
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("it must be a JSON object");
            rawBody = parsed;
        } catch (error) {
            throw new Error(`The rawBody of node ${node.id} is not valid: ${error.message}`);
        }
    }
    return {
        ...(rawBody ? { rawBody } : {}),
        prompt: node.metadata?.prompt,
        references,
        size: node.metadata?.size,
        count: node.metadata?.count,
        seconds: node.metadata?.seconds,
        resolution: node.metadata?.vquality,
        generateAudio: node.metadata?.generateAudio,
        videoMode: node.metadata?.videoMode,
        audioVoice: node.metadata?.audioVoice,
        audioFormat: node.metadata?.audioFormat,
        audioSpeed: node.metadata?.audioSpeed,
    };
}

const HANDLERS = {
    async canvas_list_projects() {
        const projects = (await api("/api/projects")).projects;
        return projects.map((project) => ({ id: project.id, title: project.title, updatedAt: project.updatedAt }));
    },

    async canvas_create_project({ title }) {
        const now = new Date().toISOString();
        const id = crypto.randomUUID();
        const project = { id, title: String(title || "").trim() || "SolGrid Canvas", createdAt: now, updatedAt: now, nodes: [], connections: [], chatSessions: [], activeChatId: null, backgroundMode: "lines", showImageInfo: false, showNodeLabels: false, viewport: { x: 0, y: 0, k: 1 } };
        const saved = await api(`/api/projects/${id}`, { method: "PUT", body: JSON.stringify({ project }) });
        return { projectId: id, title: project.title, rev: saved.rev, url: `${BASE}/canvas/${id}` };
    },

    async canvas_get_state({ projectId, nodeIds, includeConnections = true, mode = "full", types, bbox, limit = 200, offset = 0 }) {
        const project = await getProject(projectId);
        let picked = nodeIds?.length ? project.nodes.filter((node) => nodeIds.includes(node.id)) : project.nodes;
        if (Array.isArray(types) && types.length) picked = picked.filter((node) => types.includes(node.type));
        if (bbox && Number.isFinite(Number(bbox.width))) {
            const area = { x: Number(bbox.x) || 0, y: Number(bbox.y) || 0, width: Number(bbox.width), height: Number(bbox.height) || 0 };
            picked = picked.filter((node) => node.position.x < area.x + area.width && node.position.x + node.width > area.x && node.position.y < area.y + area.height && node.position.y + node.height > area.y);
        }
        const total = picked.length;
        const start = Math.max(0, Math.floor(Number(offset) || 0));
        const size = Math.max(1, Math.floor(Number(limit) || 200));
        const page = picked.slice(start, start + size);
        const nodes = mode === "summary" ? page.map(pickNodePositionSummary) : page.map(pickNodeSummary);
        return {
            project: { id: project.id, title: project.title, rev: project.rev, viewport: project.viewport, backgroundMode: project.backgroundMode, showImageInfo: project.showImageInfo },
            nodes,
            total,
            offset: start,
            truncated: start + page.length < total,
            connections: includeConnections ? project.connections : undefined,
        };
    },

    async canvas_fit_group({ projectId, groupId, nodeIds }) {
        const project = await getProject(projectId);
        let target = groupId ? project.nodes.find((node) => node.id === groupId) : null;
        if (groupId && !target) throw new Error(`Group not found: ${groupId}`);
        if (target && target.type !== "group") throw new Error(`Node ${groupId} is not a group.`);
        const members = project.nodes.filter((node) => node.type !== "group" && (nodeIds?.length ? nodeIds.includes(node.id) : target ? node.metadata?.groupId === target.id : false));
        if (!members.length) throw new Error("The group has no members, so its frame cannot be calculated.");
        if (!target) {
            const guessed = [...new Set(members.map((node) => node.metadata?.groupId).filter((id) => typeof id === "string"))];
            if (guessed.length !== 1) throw new Error("The nodes belong to different groups or to none. Pass groupId.");
            target = project.nodes.find((node) => node.id === guessed[0]);
            if (!target) throw new Error(`Group not found: ${guessed[0]}`);
        }
        const left = Math.min(...members.map((node) => node.position.x));
        const top = Math.min(...members.map((node) => node.position.y));
        const right = Math.max(...members.map((node) => node.position.x + node.width));
        const bottom = Math.max(...members.map((node) => node.position.y + node.height));
        const rect = { x: Math.round(left - 24), y: Math.round(top - 52), width: Math.round(right - left + 48), height: Math.round(bottom - top + 76) };
        const result = await api(`/api/projects/${projectId}/ops`, {
            method: "POST",
            body: JSON.stringify({ ops: [{ type: "update_node", id: target.id, patch: { position: { x: rect.x, y: rect.y }, width: rect.width, height: rect.height } }], origin: "agent" }),
        });
        return { rev: result.rev, groupId: target.id, rect, members: members.length };
    },

    async canvas_get_node({ projectId, nodeId }) {
        const project = await getProject(projectId);
        const node = project.nodes.find((item) => item.id === nodeId);
        if (!node) throw new Error(nodeNotFound(nodeId));
        return {
            node,
            upstream: project.connections.filter((edge) => edge.toNodeId === nodeId),
            downstream: project.connections.filter((edge) => edge.fromNodeId === nodeId),
        };
    },

    async canvas_set_viewport({ projectId, viewport }) {
        return api(`/api/projects/${projectId}/agent/viewport`, { method: "POST", body: JSON.stringify({ viewport }) });
    },

    async canvas_validate_layout({ projectId }) {
        return validateLayout(await getProject(projectId));
    },

    async canvas_apply_ops({ projectId, ops, expectRev, idempotencyKey, retryOnConflict = 0 }) {
        let currentRev = expectRev;
        let retried = 0;
        while (true) {
            try {
                const result = await api(`/api/projects/${projectId}/ops`, { method: "POST", body: JSON.stringify({ ops, expectRev: currentRev, idempotencyKey, origin: "agent" }) });
                return { ...result, retried };
            } catch (error) {
                if (error.status !== 409 || error.data?.error?.code !== "rev_conflict" || retried >= Math.max(0, Number(retryOnConflict) || 0)) throw error;
                currentRev = error.data?.error?.details?.rev ?? error.data?.rev;
                if (currentRev == null) throw error;
                retried += 1;
            }
        }
    },

    async canvas_write_text({ projectId, nodeId, text, title }) {
        if (typeof text !== "string" || !text.trim()) throw new Error("text must not be empty.");
        const project = await getProject(projectId);
        const node = project.nodes.find((item) => item.id === nodeId);
        if (!node) throw new Error(nodeNotFound(nodeId));
        if (node.type !== "text") throw new Error(`Node ${nodeId} is a ${node.type} node, not a text node.`);
        const ops = [{ type: "update_node", id: nodeId, patch: { ...(title ? { title } : {}), metadata: { content: text, status: "success", errorDetails: undefined } } }];
        const result = await api(`/api/projects/${projectId}/ops`, { method: "POST", body: JSON.stringify({ ops, origin: "agent" }) });
        return { rev: result.rev, nodeId };
    },

    async canvas_import_local({ projectId, paths }) {
        const results = [];
        for (const filePath of paths) {
            const real = resolveImportPath(projectId, filePath);
            results.push({ path: real, ...(await uploadFile(projectId, real)) });
        }
        return results;
    },

    async canvas_place_artifacts({ projectId, anchorNodeId, items, connect = true, groupTitle, layout = "auto", gap = 48 }) {
        const project = await getProject(projectId);
        const anchorNode = anchorNodeId ? project.nodes.find((node) => node.id === anchorNodeId) : null;
        if (anchorNodeId && !anchorNode) throw new Error(nodeNotFound(anchorNodeId));
        const anchor = anchorNode || openSpaceAnchor(project.nodes);

        const prepared = [];
        for (const item of items) {
            const kind = item.kind;
            if (!["image", "video", "audio", "text"].includes(kind)) throw new Error(`Unsupported kind: ${kind}. Use image, video, audio or text.`);
            if (kind === "text") {
                if (!item.text) throw new Error("A text item needs a text field.");
                prepared.push({ kind, title: item.title || "Text", text: item.text });
                continue;
            }
            if (item.storageKey) {
                prepared.push({ kind, title: item.title || "Result", storageKey: item.storageKey, mime: item.mime });
                continue;
            }
            if (!item.path) throw new Error("Image, video and audio items need a path or a storageKey.");
            const real = resolveImportPath(projectId, item.path);
            const uploaded = await uploadFile(projectId, real);
            prepared.push({ kind, title: item.title || path.basename(real), ...uploaded });
        }

        const placements = layoutArtifacts({ anchor, items: prepared, nodes: project.nodes, layout, gap: Number(gap) || 48 });
        const stamp = Date.now().toString(36);
        const ops = [];
        const created = [];
        prepared.forEach((item, index) => {
            const slot = placements[index];
            const id = `artifact-${stamp}-${index}`;
            const metadata =
                item.kind === "text"
                    ? { content: item.text, status: "success" }
                    : { content: item.url, storageKey: item.storageKey, status: "success", mimeType: item.mime, ...(groupTitle ? { groupTitle } : {}) };
            ops.push({
                type: "add_node",
                node: { id, type: item.kind, title: item.title, position: { x: slot.x, y: slot.y }, width: slot.width, height: slot.height, metadata },
            });
            if (connect && anchorNode) ops.push({ type: "add_edge", edge: { id: `edge-${stamp}-${index}`, fromNodeId: anchorNodeId, toNodeId: id } });
            created.push({ id, kind: item.kind, title: item.title, x: slot.x, y: slot.y });
        });

        const result = await api(`/api/projects/${projectId}/ops`, { method: "POST", body: JSON.stringify({ ops, origin: "agent" }) });
        return { rev: result.rev, created };
    },

    async canvas_list_tools({ query }) {
        return (await api(`/api/tools?q=${encodeURIComponent(query)}&include_unavailable=1`)).results;
    },

    async canvas_inspect_tool({ provider, endpoint }) {
        return api(`/api/tools/inspect?provider=${encodeURIComponent(provider)}&endpoint=${encodeURIComponent(endpoint)}`);
    },

    async canvas_run_nodes({ projectId, nodeId, nodeIds, provider, endpoint, params, maxCostSpark }) {
        const project = await getProject(projectId);
        const targets = (Array.isArray(nodeIds) && nodeIds.length ? nodeIds : [nodeId || project.nodes.find((node) => node.type === "image" || node.type === "video" || node.type === "audio")?.id]).filter(Boolean);
        if (!targets.length) throw new Error("No node to generate. Pass nodeIds.");
        const nodes = targets.map((targetId) => {
            const node = project.nodes.find((item) => item.id === targetId);
            if (!node) throw new Error(nodeNotFound(targetId));
            return node;
        });
        // 节点没选模型时用新手默认模型；目录读不到就照旧提示去选
        const hasNoModel = (node) => !provider && !endpoint && !node.metadata?.provider && !node.metadata?.endpoint;
        const starter = nodes.some(hasNoModel) ? (await api("/api/catalog").catch(() => null))?.starter || {} : {};
        const items = nodes.map((node) => {
            const targetId = node.id;
            const fallback = hasNoModel(node) ? starter[node.type] : null;
            const resolvedProvider = provider || node.metadata?.provider || fallback?.provider;
            const resolvedEndpoint = endpoint || node.metadata?.endpoint || fallback?.endpoint;
            if (!resolvedProvider || !resolvedEndpoint) throw new Error(`Node ${targetId} has no model. Find one with canvas_list_tools and pass provider and endpoint, or ask the user to pick one on the canvas.`);
            const own = collectParams(node, project);
            // 什么都没选过的新手视频：规格也和画布上新建视频一致，先快速看到结果
            if (fallback && node.type === "video") {
                own.resolution ??= "480";
                own.seconds ??= "5";
            }
            return {
                nodeId: targetId,
                provider: resolvedProvider,
                endpoint: resolvedEndpoint,
                params: { ...own, ...(params || {}) },
            };
        });
        const approval = await api("/api/approvals", { method: "POST", body: JSON.stringify({ projectId, items, ...(maxCostSpark ? { maxCostSpark } : {}) }) });
        return {
            approvalId: approval.id,
            status: approval.status,
            nodeIds: items.map((item) => item.nodeId),
            count: items.length,
            runs: (approval.runs || []).map((run) => ({ runId: run.id, nodeId: run.nodeId, status: run.status })),
            runIds: (approval.runs || []).map((run) => run.id),
            message: "Waiting for the user to approve this on the canvas. Nothing is charged until they do. Call canvas_wait_approval to get the runIds, then canvas_watch_run.",
        };
    },

    async canvas_get_approval({ approvalId }) {
        return api(`/api/approvals/${encodeURIComponent(approvalId)}`);
    },

    async canvas_wait_approval({ approvalId, timeoutSeconds = 30 }) {
        const deadline = Date.now() + Math.max(5, timeoutSeconds) * 1000;
        while (Date.now() < deadline) {
            const state = await api(`/api/approvals/${encodeURIComponent(approvalId)}`);
            if (state.status && state.status !== "pending") return state;
            await new Promise((resolve) => setTimeout(resolve, 1000));
        }
        return api(`/api/approvals/${encodeURIComponent(approvalId)}`);
    },

    async canvas_watch_run({ runId, timeoutSeconds = 300 }) {
        const deadline = Date.now() + Math.max(10, timeoutSeconds) * 1000;
        let run = null;
        while (Date.now() < deadline) {
            run = (await api(`/api/runs/${runId}`)).run;
            if (["completed", "parked", "failed", "uncertain", "stopped"].includes(run.status)) break;
            await new Promise((resolve) => setTimeout(resolve, 2000));
        }
        if (!run) throw new Error(`Run not found: ${runId}`);
        return {
            id: run.id,
            status: run.status,
            error: run.error,
            costSpark: run.costSpark,
            pendingOutputs: (run.pendingOutputs || []).length,
            outputs: (run.outputs || []).map((item) => ({ storageKey: item.storageKey, mime: item.mime, bytes: item.bytes })),
        };
    },

    async canvas_cancel_run({ runId }) {
        return (await api(`/api/runs/${runId}/cancel`, { method: "POST" })).run;
    },
};

// ---- stdio JSON-RPC ----
let buffer = "";

function send(message) {
    process.stdout.write(`${JSON.stringify(message)}\n`);
}

function reply(id, result) {
    send({ jsonrpc: "2.0", id, result });
}

function replyError(id, message, code = -32000) {
    send({ jsonrpc: "2.0", id, error: { code, message } });
}

async function handle(message) {
    if (!message || message.jsonrpc !== "2.0") return;
    const { id, method, params } = message;

    if (method === "initialize") {
        const client = params?.clientInfo;
        agentName = String(client?.title || AGENT_NAMES[client?.name] || client?.name || "Agent");
        void ensureDaemon()
            .then(() => reportPresence())
            .catch(() => undefined);
        reply(id, {
            protocolVersion: params?.protocolVersion || "2024-11-05",
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: "solgrid-canvas", title: "SolGrid Canvas", version: VERSION },
            instructions: INSTRUCTIONS,
        });
        return;
    }
    if (method === "notifications/initialized") return;
    if (method === "ping") {
        reply(id, {});
        return;
    }
    if (method === "tools/list") {
        reply(id, { tools: TOOLS });
        return;
    }
    if (method === "tools/call") {
        const name = params?.name;
        const handler = HANDLERS[name];
        if (!handler) {
            replyError(id, `Unknown tool: ${name}`);
            return;
        }
        try {
            await ensureDaemon();
            token = readToken();
            const result = await handler(params?.arguments || {});
            reply(id, { content: [{ type: "text", text: JSON.stringify(result, null, 2) }], isError: false });
        } catch (error) {
            reply(id, { content: [{ type: "text", text: `${error.message}` }], isError: true });
        }
        return;
    }
    if (id !== undefined) replyError(id, `Method not found: ${method}`, -32601);
}

process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
    buffer += chunk;
    let index;
    while ((index = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        if (!line) continue;
        try {
            void handle(JSON.parse(line));
        } catch {
            // 单条消息解析失败不影响后续
        }
    }
});
process.stdin.on("end", () => void leave());
process.on("SIGTERM", () => void leave());
setInterval(() => void reportPresence(), PRESENCE_INTERVAL_MS).unref();

// 主动预热：client 还没调用工具时也把 daemon 拉起来
void ensureDaemon().catch(() => undefined);

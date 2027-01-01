import i18n from "@/i18n";
// 画布项目 ↔ daemon 的同步层：daemon 是事实源，store 只是内存镜像。
// 改动按增量 op 提交（节点增删改/连线/元信息），只有创建项目或 op 失败时才回退整份 PUT。
import { nanoid } from "nanoid";

import { daemonApi, openDaemonEvents, setDaemonClientId, type CanvasOp, type DaemonEvent } from "@/services/api/daemon";
import { useCanvasStore, type CanvasProject } from "@/stores/canvas/use-canvas-store";
import { useAgentStore } from "@/stores/use-agent-store";
import type { CanvasConnection, CanvasNodeData } from "@/types/canvas";

const DEBOUNCE_MS = 400;
const META_KEYS = ["title", "backgroundMode", "showImageInfo", "showNodeLabels", "activeChatId", "chatSessions"] as const;

const clientId = nanoid();
const synced = new Map<string, string>(); // id -> updatedAt
const snapshot = new Map<string, CanvasProject>(); // id -> 上次同步后的文档（用于 diff）
const revs = new Map<string, number>();
let applyingRemote = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let flushPromise: Promise<void> | null = null;
let followUpFlush = false;
let closeEvents: (() => void) | null = null;
let started = false;

function revOf(project: CanvasProject) {
    return Number((project as CanvasProject & { rev?: number }).rev) || 0;
}

function remember(projects: CanvasProject[]) {
    synced.clear();
    snapshot.clear();
    revs.clear();
    for (const project of projects) {
        synced.set(project.id, project.updatedAt);
        snapshot.set(project.id, project);
        revs.set(project.id, revOf(project));
    }
}

function applyProjects(projects: CanvasProject[]) {
    applyingRemote = true;
    useCanvasStore.getState().replaceProjects(projects);
    applyingRemote = false;
    remember(projects);
}

// 用对象引用比较：store 更新只替换改过的节点，未动节点保持同一引用
export function diffProject(previous: CanvasProject, next: CanvasProject): CanvasOp[] {
    const ops: CanvasOp[] = [];

    const previousNodes = new Map(previous.nodes.map((node) => [node.id, node]));
    const nextNodes = new Map(next.nodes.map((node) => [node.id, node]));
    const removedNodes = [...previousNodes.keys()].filter((id) => !nextNodes.has(id));
    if (removedNodes.length) ops.push({ type: "remove_nodes", ids: removedNodes });
    for (const [id, node] of nextNodes) {
        const before = previousNodes.get(id);
        if (!before) ops.push({ type: "add_node", node });
        else if (before !== (node as CanvasNodeData)) {
            const patch = changedNodePatch(before, node as CanvasNodeData);
            if (Object.keys(patch).length) ops.push({ type: "update_node", id, patch });
        }
    }

    const previousEdges = new Map(previous.connections.map((edge) => [edge.id, edge]));
    const nextEdges = new Map(next.connections.map((edge) => [edge.id, edge]));
    const removedEdges = [...previousEdges.keys()].filter((id) => !nextEdges.has(id));
    if (removedEdges.length) ops.push({ type: "remove_edges", ids: removedEdges });
    for (const [id, edge] of nextEdges) {
        if (!previousEdges.has(id)) ops.push({ type: "add_edge", edge: edge as CanvasConnection });
    }

    const metaPatch: Record<string, unknown> = {};
    for (const key of META_KEYS) {
        if (JSON.stringify(previous[key]) !== JSON.stringify(next[key])) metaPatch[key] = next[key];
    }
    if (Object.keys(metaPatch).length) ops.push({ type: "update_meta", patch: metaPatch });

    return ops;
}

// 把一组已过滤的本地 op 重放到远端最新文档上，保留远端新增内容而不让本地整份覆盖。
export function applyProjectOps(project: CanvasProject, ops: CanvasOp[]): CanvasProject {
    let nodes = project.nodes;
    let connections = project.connections;
    const meta: CanvasProject = { ...project };
    for (const op of ops) {
        switch (op.type) {
            case "add_node": {
                const node = op.node as CanvasNodeData;
                if (node?.id && !nodes.some((item) => item.id === node.id)) nodes = [...nodes, node];
                break;
            }
            case "update_node": {
                const patch = (op.patch || {}) as Partial<CanvasNodeData>;
                nodes = nodes.map((node) => {
                    if (node.id !== op.id) return node;
                    const metadata: Record<string, unknown> = { ...node.metadata, ...(patch.metadata || {}) };
                    for (const [key, value] of Object.entries(patch.metadata || {})) if (value === null) delete metadata[key];
                    return { ...node, ...patch, metadata };
                });
                break;
            }
            case "remove_nodes": {
                const ids = new Set(op.ids || []);
                nodes = nodes.filter((node) => !ids.has(node.id));
                connections = connections.filter((edge) => !ids.has(edge.fromNodeId) && !ids.has(edge.toNodeId));
                break;
            }
            case "add_edge": {
                const edge = op.edge as CanvasConnection;
                if (edge?.id && !connections.some((item) => item.id === edge.id) && nodes.some((node) => node.id === edge.fromNodeId) && nodes.some((node) => node.id === edge.toNodeId)) {
                    connections = [...connections, edge];
                }
                break;
            }
            case "remove_edges": {
                const ids = new Set(op.ids || []);
                connections = connections.filter((edge) => !ids.has(edge.id));
                break;
            }
            case "update_meta": {
                const patch = (op.patch || {}) as Partial<CanvasProject>;
                for (const key of META_KEYS) {
                    if (key in patch) (meta as Record<string, unknown>)[key] = patch[key];
                }
                break;
            }
            case "move_nodes": {
                const ids = new Set(op.ids || []);
                nodes = nodes.map((node) => (ids.has(node.id) ? { ...node, position: { x: node.position.x + op.dx, y: node.position.y + op.dy } } : node));
                break;
            }
            default:
                return assertNever(op);
        }
    }
    return { ...meta, nodes, connections };
}

function assertNever(value: never): never {
    throw new Error(`未处理的画布 op：${JSON.stringify(value)}`);
}

// 只挑出真正变了的字段，冲突重放时不会覆盖别人的改动
function changedNodePatch(before: CanvasNodeData, after: CanvasNodeData) {
    const patch: Record<string, unknown> = {};
    if (before.type !== after.type) patch.type = after.type;
    if (before.title !== after.title) patch.title = after.title;
    if (before.position.x !== after.position.x || before.position.y !== after.position.y) patch.position = after.position;
    if (before.width !== after.width) patch.width = after.width;
    if (before.height !== after.height) patch.height = after.height;
    const beforeMeta = (before.metadata || {}) as Record<string, unknown>;
    const afterMeta = (after.metadata || {}) as Record<string, unknown>;
    const meta: Record<string, unknown> = {};
    for (const key of new Set([...Object.keys(beforeMeta), ...Object.keys(afterMeta)])) {
        if (beforeMeta[key] !== afterMeta[key]) meta[key] = afterMeta[key] === undefined ? null : afterMeta[key];
    }
    if (Object.keys(meta).length) patch.metadata = meta;
    return patch;
}

// 把本地 op 重放到服务端最新文档上：已存在的不重复加、已删除的不再改
export function replayOps(ops: CanvasOp[], fresh: CanvasProject): CanvasOp[] {
    const nodeIds = new Set(fresh.nodes.map((node) => node.id));
    const edges = new Map(fresh.connections.map((edge) => [edge.id, edge]));
    const replayed: CanvasOp[] = [];
    for (const op of ops) {
        switch (op.type) {
            case "add_node": {
                const node = op.node as CanvasNodeData;
                if (node?.id && !nodeIds.has(node.id)) {
                    replayed.push(op);
                    nodeIds.add(node.id);
                }
                break;
            }
            case "update_node": {
                if (nodeIds.has(op.id)) replayed.push(op);
                break;
            }
            case "remove_nodes": {
                const ids = op.ids.filter((id) => nodeIds.has(id));
                if (!ids.length) break;
                replayed.push({ type: "remove_nodes", ids });
                for (const id of ids) nodeIds.delete(id);
                for (const [edgeId, edge] of edges) {
                    if (ids.includes(edge.fromNodeId) || ids.includes(edge.toNodeId)) edges.delete(edgeId);
                }
                break;
            }
            case "add_edge": {
                const edge = op.edge as { id?: string; fromNodeId?: string; toNodeId?: string };
                if (edge.id && !edges.has(edge.id) && edge.fromNodeId && edge.toNodeId && nodeIds.has(edge.fromNodeId) && nodeIds.has(edge.toNodeId)) {
                    replayed.push(op);
                    edges.set(edge.id, op.edge as CanvasConnection);
                }
                break;
            }
            case "remove_edges": {
                const ids = op.ids.filter((id) => edges.has(id));
                if (!ids.length) break;
                replayed.push({ type: "remove_edges", ids });
                for (const id of ids) edges.delete(id);
                break;
            }
            case "update_meta": {
                const patch: Record<string, unknown> = {};
                for (const key of META_KEYS) {
                    if (op.patch && key in op.patch) patch[key] = op.patch[key];
                }
                if (Object.keys(patch).length) replayed.push({ type: "update_meta", patch });
                break;
            }
            case "move_nodes": {
                const ids = op.ids.filter((id) => nodeIds.has(id));
                if (ids.length) replayed.push({ type: "move_nodes", ids, dx: op.dx, dy: op.dy });
                break;
            }
            default:
                return assertNever(op);
        }
    }
    return replayed;
}

// 冲突时统一用这个入口：以 base 为本地改动基线，重新取最新 local 的 delta，重放到 fresh 上。
// 返回 merged 给本地展示；ops 是仍可安全重放的本地改动，需要继续提交。
export function mergeRemoteProject(fresh: CanvasProject, base: CanvasProject, local: CanvasProject) {
    const pending = diffProject(base, local);
    return { merged: applyProjectOps(fresh, pending), ops: replayOps(pending, fresh) };
}

async function syncProject(project: CanvasProject): Promise<"done" | "more"> {
    const id = project.id;
    const previous = snapshot.get(id);
    const initialLocal = useCanvasStore.getState().projects.find((item) => item.id === id) ?? project;
    // 新项目（或没快照）：整份保存，顺便拿到 rev
    if (!previous) {
        // 视口是浏览器本地 UI 偏好，不写入项目文档。
        const { viewport: _viewport, ...projectPayload } = initialLocal;
        const result = await daemonApi.putProject(id, projectPayload as CanvasProject);
        revs.set(id, result.rev);
        snapshot.set(id, initialLocal);
        const latest = useCanvasStore.getState().projects.find((item) => item.id === id);
        if (latest && latest.updatedAt === initialLocal.updatedAt) {
            synced.set(id, initialLocal.updatedAt);
            return "done";
        }
        synced.delete(id);
        return "more";
    }

    let local = initialLocal;
    let ops = diffProject(previous, local);
    if (!ops.length) {
        synced.set(id, local.updatedAt);
        return "done";
    }

    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            const result = await daemonApi.postOps(id, ops, revs.get(id));
            revs.set(id, result.rev);
            snapshot.set(id, local);
            // 提交等待期间用户可能继续编辑；不能让旧 local 的 updatedAt 冒充最新状态。
            const latest = useCanvasStore.getState().projects.find((item) => item.id === id);
            if (latest && latest.updatedAt === local.updatedAt) {
                synced.set(id, local.updatedAt);
                return "done";
            }
            synced.delete(id);
            return "more";
        } catch (error) {
            const code = (error as { code?: string }).code;
            if (code !== "rev_conflict" && code !== "rev_required") {
                console.warn(i18n.t("cleanup.197"), id, error);
                throw error;
            }
            const fresh = await daemonApi.getProject(id);
            const state = useCanvasStore.getState();
            // await 期间的新编辑必须重新取本地最新文档参与合并，不能使用冲突前的旧 ops。
            const latestLocal = state.projects.find((item) => item.id === id) ?? local;
            const base = snapshot.get(id) ?? previous;
            const { merged, ops: nextOps } = mergeRemoteProject(fresh, base, latestLocal);
            applyingRemote = true;
            state.replaceProjects(state.projects.map((item) => (item.id === id ? merged : item)));
            applyingRemote = false;
            revs.set(id, revOf(fresh));
            snapshot.set(id, fresh);
            synced.delete(id);
            if (!nextOps.length) {
                synced.set(id, merged.updatedAt);
                return "done";
            }
            ops = nextOps;
            local = merged;
        }
    }

    // 多次冲突：按最新本地文档重新计算 pending op，重放到最新远端文档，等待下一次保存。
    console.warn(i18n.t("cleanup.198"), id);
    const fresh = await daemonApi.getProject(id);
    const state = useCanvasStore.getState();
    const latestLocal = state.projects.find((item) => item.id === id) ?? local;
    const base = snapshot.get(id) ?? previous;
    const { merged, ops: replayed } = mergeRemoteProject(fresh, base, latestLocal);
    applyingRemote = true;
    state.replaceProjects(state.projects.map((item) => (item.id === id ? merged : item)));
    applyingRemote = false;
    revs.set(id, revOf(fresh));
    snapshot.set(id, fresh);
    synced.delete(id);
    if (!replayed.length) {
        synced.set(id, merged.updatedAt);
        return "done";
    }
    setTimeout(() => void flush(), 0);
    return "done";
}

async function refreshProject(id: string) {
    // 远端刷新前先尝试提交本地修改，避免本地尚未落盘的编辑被整份覆盖。
    await flush().catch(() => undefined);
    const project = await daemonApi.getProject(id);
    const state = useCanvasStore.getState();
    const local = state.projects.find((item) => item.id === id);
    const base = snapshot.get(id);
    const pending = local && base && synced.get(id) !== local.updatedAt ? diffProject(base, local) : [];
    if (pending.length) {
        const merged = applyProjectOps(project, pending);
        applyingRemote = true;
        state.replaceProjects(state.projects.map((item) => (item.id === id ? merged : item)));
        applyingRemote = false;
        snapshot.set(id, project);
        revs.set(id, revOf(project));
        synced.delete(id);
        setTimeout(() => void flush(), 0);
        return;
    }
    const exists = state.projects.some((item) => item.id === id);
    const projects = exists ? state.projects.map((item) => (item.id === id ? project : item)) : [project, ...state.projects];
    applyingRemote = true;
    state.replaceProjects(projects);
    applyingRemote = false;
    synced.set(id, project.updatedAt);
    snapshot.set(id, project);
    revs.set(id, revOf(project));
}

function removeLocalProject(id: string) {
    const state = useCanvasStore.getState();
    applyingRemote = true;
    state.replaceProjects(state.projects.filter((item) => item.id !== id));
    applyingRemote = false;
    synced.delete(id);
    snapshot.delete(id);
    revs.delete(id);
}

const refreshTimers = new Map<string, ReturnType<typeof setTimeout>>();
function scheduleRefresh(id: string) {
    const existing = refreshTimers.get(id);
    if (existing) clearTimeout(existing);
    refreshTimers.set(
        id,
        setTimeout(() => {
            refreshTimers.delete(id);
            void refreshProject(id).catch(() => undefined);
        }, 300),
    );
}

function handleEvent(event: DaemonEvent) {
    if (event.clientId && event.clientId === clientId) return;
    if (event.type === "hello" || event.type === "agent.presence") useAgentStore.getState().setAgentState({ externalAgents: event.agents || [] });
    if (event.type === "agent.presence") return;
    if (event.type === "hello") {
        void alignWithDaemon();
        return;
    }
    // Agent 流式事件与审批请求走 window 事件，交给对应的面板组件消费
    if (event.type === "agent.event") {
        window.dispatchEvent(new CustomEvent("canvas:agent", { detail: event }));
        return;
    }
    if (event.type === "approval.requested" || event.type === "approval.decided") {
        window.dispatchEvent(new CustomEvent("canvas:approval", { detail: event }));
        return;
    }
    if ((event.type === "project.updated" || event.type === "project.ops") && event.id) scheduleRefresh(event.id);
    if (event.type === "agent.viewport" && event.id && event.viewport) {
        window.dispatchEvent(new CustomEvent("canvas:agent.viewport", { detail: { id: event.id, viewport: event.viewport } }));
    }
    if (event.type === "project.ops" && event.id) {
        window.dispatchEvent(new CustomEvent("canvas:remote.ops", { detail: { id: event.id, rev: event.rev, origin: event.origin || "user", nodeIds: event.nodeIds || [] } }));
    }
    if (event.type === "project.deleted" && event.id) removeLocalProject(event.id);
}

function scheduleFlush() {
    if (applyingRemote || !started) return;
    if (flushPromise) {
        followUpFlush = true;
        return;
    }
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void flush(), DEBOUNCE_MS);
}

async function flush() {
    if (flushPromise) return flushPromise;
    flushPromise = runFlush().finally(() => {
        flushPromise = null;
        if (followUpFlush) {
            followUpFlush = false;
            scheduleFlush();
        }
    });
    return flushPromise;
}

async function runFlush() {
    timer = null;
    const projects = useCanvasStore.getState().projects;
    const currentIds = new Set(projects.map((project) => project.id));

    for (const id of [...synced.keys()]) {
        if (currentIds.has(id)) continue;
        synced.delete(id);
        snapshot.delete(id);
        revs.delete(id);
        await daemonApi.deleteProject(id).catch((error) => console.error(i18n.t("cleanup.199"), id, error));
    }

    for (const project of projects) {
        if (synced.get(project.id) === project.updatedAt) continue;
        try {
            const result = await syncProject(project);
            if (result === "more") followUpFlush = true;
        } catch (error) {
            console.error(i18n.t("cleanup.200"), project.id, error);
            // 失败时清掉 updatedAt，让下一次改动重试
            synced.delete(project.id);
        }
    }
}

async function alignWithDaemon() {
    try {
        await flush();
        const projects = await daemonApi.listProjects();
        applyProjects(projects);
    } catch (error) {
        console.error(i18n.t("cleanup.201"), error);
    }
}

export function startProjectSync() {
    if (started) return;
    started = true;
    setDaemonClientId(clientId);

    void (async () => {
        try {
            const projects = await daemonApi.listProjects();
            applyProjects(projects);
        } catch (error) {
            console.error(i18n.t("cleanup.202"), error);
        } finally {
            useCanvasStore.setState({ hydrated: true });
            useCanvasStore.subscribe(scheduleFlush);
            closeEvents = openDaemonEvents(clientId, handleEvent);
            window.addEventListener("beforeunload", () => closeEvents?.());
        }
    })();
}

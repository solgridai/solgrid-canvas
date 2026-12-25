import { expect, test } from "bun:test";

import { mergeConnections, mergeDraggedNodes } from "../src/lib/canvas/canvas-state-merge";
import type { CanvasProject } from "../src/stores/canvas/use-canvas-store";
import type { CanvasNodeData } from "../src/types/canvas";

// project-sync imports the i18n/store stack, which reads browser storage at module initialization.
const storageValues = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
        getItem: (key: string) => storageValues.get(key) ?? null,
        setItem: (key: string, value: string) => storageValues.set(key, value),
        removeItem: (key: string) => storageValues.delete(key),
    },
});
const { applyProjectOps, diffProject, mergeRemoteProject, replayOps } = await import("../src/lib/canvas/project-sync");

function node(id: string, x: number, y = 0, metadata: Record<string, unknown> = {}): CanvasNodeData {
    return { id, type: "text", title: id, position: { x, y }, width: 100, height: 50, metadata };
}

function project(overrides: Partial<CanvasProject> = {}): CanvasProject {
    return {
        id: "project-1",
        title: "Project",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        nodes: [],
        connections: [],
        chatSessions: [],
        activeChatId: null,
        backgroundMode: "lines",
        showImageInfo: false,
        showNodeLabels: false,
        viewport: { x: 0, y: 0, k: 1 },
        ...overrides,
    };
}

test("F1 remote refresh replays local pending ops without dropping remote additions", () => {
    const base = project({ nodes: [node("a", 0), node("b", 200)] });
    const local = project({ nodes: [node("a", 80), node("b", 200), node("local-new", 400)], connections: [{ id: "local-edge", fromNodeId: "a", toNodeId: "local-new" }] });
    const remote = project({ nodes: [node("a", 0), node("remote-new", 600)] });

    const pending = diffProject(base, local);
    const merged = applyProjectOps(remote, pending);

    expect(merged.nodes.map((item) => item.id)).toEqual(["a", "remote-new", "local-new"]);
    expect(merged.nodes.find((item) => item.id === "a")?.position.x).toBe(80);
    expect(merged.connections.some((edge) => edge.id === "local-edge")).toBe(true);
});

test("F2 a drag preview keeps dragged position while taking Agent's new node", () => {
    const local = [node("a", 80), node("b", 200)];
    const remote = [node("a", 0), node("agent-new", 500), node("b", 200)];

    const merged = mergeDraggedNodes(remote, local, new Set(["a"]));

    expect(merged.map((item) => item.id)).toEqual(["a", "agent-new", "b"]);
    expect(merged.find((item) => item.id === "a")?.position.x).toBe(80);
    expect(merged.find((item) => item.id === "agent-new")?.position.x).toBe(500);
});

test("F2 remote connection merge keeps a local unsaved connection", () => {
    const previous = [
        { id: "local-edge", fromNodeId: "a", toNodeId: "b" },
        { id: "shared", fromNodeId: "a", toNodeId: "c" },
    ];
    const fresh = [
        { id: "shared", fromNodeId: "a", toNodeId: "c" },
        { id: "remote-edge", fromNodeId: "b", toNodeId: "d" },
    ];

    expect(mergeConnections(previous, fresh).map((edge) => edge.id)).toEqual(["shared", "remote-edge", "local-edge"]);
});

test("F5 viewport is not part of the synced project diff", () => {
    const base = project();
    const next = project({ viewport: { x: 999, y: 888, k: 2 }, title: "Changed" });

    const ops = diffProject(base, next);

    expect(ops.some((op) => op.type === "update_meta" && "viewport" in (op.patch || {}))).toBe(false);
    expect(ops.some((op) => op.type === "update_meta" && op.patch.title === "Changed")).toBe(true);
});

test("F6 replay does not update a node remote deleted or duplicate a remote node", () => {
    const fresh = project({ nodes: [node("remote-exists", 0)] });
    const ops = [
        { type: "update_node" as const, id: "gone", patch: { title: "should not resurrect" } },
        { type: "add_node" as const, node: node("remote-exists", 10) },
        { type: "add_node" as const, node: node("local-new", 20) },
        { type: "add_edge" as const, edge: { id: "bad-edge", fromNodeId: "gone", toNodeId: "local-new" } },
    ];

    const replayed = replayOps(ops, fresh);

    expect(replayed.map((op) => op.type)).toEqual(["add_node"]);
    expect(replayed[0]?.type === "add_node" && (replayed[0].node as CanvasNodeData).id).toBe("local-new");
});

test("F1 replay keeps update_meta so a rename survives a conflict", () => {
    const fresh = project({ title: "Remote title" });

    const replayed = replayOps([{ type: "update_meta", patch: { title: "Local title", showImageInfo: true, viewport: { x: 1, y: 2, k: 3 } } }], fresh);

    expect(replayed).toEqual([{ type: "update_meta", patch: { title: "Local title", showImageInfo: true } }]);
});

test("F6 replay keeps a local add_edge that references a node added in the same pending batch", () => {
    const fresh = project({ nodes: [node("a", 0)] });
    const ops = [
        { type: "add_node" as const, node: node("local-new", 400) },
        { type: "add_edge" as const, edge: { id: "local-edge", fromNodeId: "a", toNodeId: "local-new" } },
    ];

    const replayed = replayOps(ops, fresh);

    expect(replayed.map((op) => op.type)).toEqual(["add_node", "add_edge"]);
});

test("F1/F6 conflict merge uses the latest local edits and keeps remote additions", () => {
    const base = project({ title: "Base", nodes: [node("a", 0), node("b", 200)] });
    const localBeforeConflict = applyProjectOps(base, [{ type: "update_meta", patch: { title: "Local rename" } }]);
    const latestLocal = applyProjectOps(localBeforeConflict, [
        { type: "update_node", id: "a", patch: { position: { x: 90, y: 0 } } },
        { type: "add_node", node: node("local-new", 400) },
    ]);
    const fresh = project({ title: "Remote", nodes: [node("a", 0), node("remote-new", 600)], connections: [{ id: "remote-edge", fromNodeId: "a", toNodeId: "remote-new" }] });

    const { merged, ops } = mergeRemoteProject(fresh, base, latestLocal);

    expect(merged.title).toBe("Local rename");
    expect(merged.nodes.find((item) => item.id === "a")?.position.x).toBe(90);
    expect(merged.nodes.map((item) => item.id)).toEqual(["a", "remote-new", "local-new"]);
    expect(merged.connections.some((edge) => edge.id === "remote-edge")).toBe(true);
    expect(ops.map((op) => op.type)).toEqual(["update_node", "add_node", "update_meta"]);
});

test("F6 applyProjectOps removes metadata keys patched to null like the daemon does", () => {
    const base = project({ nodes: [node("a", 0, 0, { title: "old", prompt: "keep" })] });

    const merged = applyProjectOps(base, [{ type: "update_node", id: "a", patch: { metadata: { title: null } } }]);

    expect(merged.nodes[0]?.metadata).toEqual({ prompt: "keep" });
});

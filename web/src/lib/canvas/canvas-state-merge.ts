import type { CanvasConnection, CanvasNodeData } from "@/types/canvas";

export function mergeGeneratedNodes(previous: CanvasNodeData[], fresh: CanvasNodeData[]) {
    const previousById = new Map(previous.map((node) => [node.id, node]));
    const freshIds = new Set(fresh.map((node) => node.id));
    const merged = fresh.map((node) => {
        const local = previousById.get(node.id);
        if (!local) return node;
        return local.metadata?.status === "loading" ? node : local;
    });
    for (const node of previous) {
        if (!freshIds.has(node.id)) merged.push(node);
    }
    return merged;
}

export function mergeConnections(previous: CanvasConnection[], fresh: CanvasConnection[]) {
    const freshIds = new Set(fresh.map((edge) => edge.id));
    return [...fresh, ...previous.filter((edge) => !freshIds.has(edge.id))];
}

export function mergeDraggedNodes(fresh: CanvasNodeData[], local: CanvasNodeData[], draggedIds: Set<string>) {
    return fresh.map((node) => {
        const localNode = local.find((item) => item.id === node.id);
        return localNode && draggedIds.has(node.id) ? { ...node, position: localNode.position } : node;
    });
}

import { expect, test } from "bun:test";

const values = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
    },
});

const { registerBuiltinNodes } = await import("../src/components/canvas/nodes/builtin-nodes");
const { buildMentionReferencesByNodeId, buildNodeMentionReferences } = await import("../src/lib/canvas/canvas-resource-references");
registerBuiltinNodes();

const node = (id: string, type: any, metadata: any, extra: any = {}) => ({ id, type, title: id, position: { x: 0, y: 0 }, width: 100, height: 100, metadata, ...extra });

test("批量 @ 引用与逐节点构造成果一致（含分组和 Config 上游）", () => {
    const nodes = [
        node("img", "image", { content: "/img.png" }),
        node("text", "text", { content: "hello" }),
        node("group", "group", { groupColor: "#fff" }),
        node("member", "image", { content: "/member.png", groupId: "group" }),
        node("config", "config", {}),
        node("target", "text", { prompt: "target" }),
    ];
    const connections = [
        { id: "e1", fromNodeId: "img", toNodeId: "config" },
        { id: "e2", fromNodeId: "group", toNodeId: "target" },
        { id: "e3", fromNodeId: "target", toNodeId: "config" },
    ];
    const batch = buildMentionReferencesByNodeId(nodes as any, connections as any);
    for (const item of nodes) {
        expect(batch.get(item.id)).toEqual(buildNodeMentionReferences(item as any, nodes as any, connections as any));
    }
});

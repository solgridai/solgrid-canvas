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
const { getNodeDefinition, listNodeDefinitions } = await import("../src/lib/canvas/node-registry");

test("Markdown, HTML, Sticky Note and Panorama are native node definitions", () => {
    registerBuiltinNodes();
    const types = listNodeDefinitions().map((definition) => definition.type);
    expect(types).toContain("markdown:doc");
    expect(types).toContain("html:render");
    expect(types).toContain("sticky-note:note");
    expect(types).toContain("panorama:viewer");
    for (const type of ["markdown:doc", "html:render", "sticky-note:note", "panorama:viewer"]) {
        expect(getNodeDefinition(type)?.Content).toBeDefined();
    }
});

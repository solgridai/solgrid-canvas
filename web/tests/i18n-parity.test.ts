import { expect, test } from "bun:test";

import enUS from "../src/i18n/locales/en-US";
import zhCN from "../src/i18n/locales/zh-CN";

function keysOf(value: unknown, prefix = ""): string[] {
    if (!value || typeof value !== "object") return [prefix];
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) => keysOf(child, prefix ? `${prefix}.${key}` : key));
}

test("zh-CN and en-US expose the same translation keys", () => {
    const zh = keysOf(zhCN).sort();
    const en = keysOf(enUS).sort();
    expect(en.filter((key) => !zh.includes(key))).toEqual([]);
    expect(zh.filter((key) => !en.includes(key))).toEqual([]);
});

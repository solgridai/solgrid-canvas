import { expect, test } from "bun:test";

import { restoreConfig, type AiConfig } from "../src/stores/use-config-store";

test("the default models a person picked survive a reload", () => {
    const tool = { provider: "alibaba", endpoint: "/v1/video/wan3.0" };
    const saved = JSON.parse(JSON.stringify({ defaultVideoTool: tool, videoSeconds: "8", unknown: 1 })) as Partial<AiConfig>;
    const config = restoreConfig(saved);
    expect(config.defaultVideoTool).toEqual(tool);
    expect(config.defaultImageTool).toBeUndefined();
    expect(config.videoSeconds).toBe("8");
    expect("unknown" in config).toBe(false);
});

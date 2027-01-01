import { expect, test } from "bun:test";

import { describeModel } from "../src/lib/canvas/model-label";

test("interface codes become readable names", () => {
    expect(describeModel({ endpoint: "/v1/video/wan3.0", displayName: "wan3.0-video" })).toEqual({ name: "Wan 3.0", task: undefined });
    expect(describeModel({ endpoint: "/v1/video/seedance-2.0-mini", displayName: "seedance-2-0-mini" }).name).toBe("Seedance 2.0 Mini");
    expect(describeModel({ endpoint: "/v1/image/qwen-image-3.0-pro", displayName: "qwen-image-3.0-pro" }).name).toBe("Qwen Image 3.0 Pro");
});

test("models with the same name are told apart by what they do", () => {
    expect(describeModel({ endpoint: "/image-to-video/kling-3.0", displayName: "image-to-video-kling-3-0" })).toEqual({ name: "Kling 3.0", task: "imageToVideo" });
    expect(describeModel({ endpoint: "/text-to-video/kling-3.0", displayName: "text-to-video-kling-3-0" })).toEqual({ name: "Kling 3.0", task: "textToVideo" });
    expect(describeModel({ endpoint: "/v1/video/wan2.7-i2v", displayName: "wan2.7-i2v" })).toEqual({ name: "Wan 2.7", task: "imageToVideo" });
});

test("names written for people are kept", () => {
    expect(describeModel({ endpoint: "/v1/image/seedream-5.5", displayName: "Seedream 5.5" }).name).toBe("Seedream 5.5");
    expect(describeModel({ endpoint: "/v1/music", displayName: "ElevenLabs Music Generation" }).name).toBe("ElevenLabs Music Generation");
});

// 视频封面：用 ffmpeg 抽首帧，存成同项目 assets/ 下的内容寻址 JPEG。
// 抽取失败（没有 ffmpeg、损坏文件、超时）返回 null；前端在无 poster 时回退到视频首帧预览。
import fs from "node:fs";
import { spawn } from "node:child_process";

import { saveAssetFromBuffer } from "./assets.mjs";

const FFMPEG = process.env.CANVAS_FFMPEG || "ffmpeg";
const POSTER_TIMEOUT_MS = 20_000;

export function extractVideoPoster({ inputPath, rootDir, projectId, timeoutMs = POSTER_TIMEOUT_MS }) {
    if (!inputPath || !fs.existsSync(inputPath)) return Promise.resolve(null);
    return new Promise((resolve) => {
        let settled = false;
        let total = 0;
        const chunks = [];
        let stderr = "";
        const child = spawn(
            FFMPEG,
            ["-hide_banner", "-loglevel", "error", "-ss", "0", "-i", inputPath, "-frames:v", "1", "-vf", "scale=640:-2:force_original_aspect_ratio=decrease", "-q:v", "4", "-f", "image2pipe", "-vcodec", "mjpeg", "pipe:1"],
            { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
        );
        const finish = (value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(value);
        };
        const timer = setTimeout(() => {
            child.kill();
            finish(null);
        }, Math.max(1000, timeoutMs));
        timer.unref?.();
        child.stdout.on("data", (chunk) => {
            total += chunk.length;
            if (total > 8 * 1024 * 1024) {
                child.kill();
                finish(null);
                return;
            }
            chunks.push(chunk);
        });
        child.stderr.on("data", (chunk) => {
            stderr += chunk;
            if (stderr.length > 4000) stderr = stderr.slice(-4000);
        });
        child.on("error", () => finish(null));
        child.on("close", (code) => {
            if (code !== 0 || !chunks.length) return finish(null);
            try {
                const saved = saveAssetFromBuffer(Buffer.concat(chunks), rootDir, projectId, "image/jpeg");
                finish({
                    url: projectId === "common" ? `/api/v1/common/assets/${saved.file}` : `/api/v1/projects/${projectId}/assets/${saved.file}`,
                    storageKey: `asset:${projectId}/${saved.file}`,
                });
            } catch {
                finish(null);
            }
        });
    });
}

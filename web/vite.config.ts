import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

import { parseChangelog } from "./src/lib/release";

const webDir = dirname(fileURLToPath(import.meta.url));
const localVersion = readFileSync(resolve(webDir, "../VERSION"), "utf8").trim() || "dev";
const localChangelog = (file: string) => parseChangelog(readFileSync(resolve(webDir, "..", file), "utf8"));

// Records what the bundle was built from, so `solgrid-canvas start` can rebuild after an upgrade or a `git pull`.
// Keep in step with currentStamp() in bin/solgrid-canvas.mjs.
function currentStamp() {
    try {
        return `${localVersion}+${execFileSync("git", ["rev-parse", "HEAD"], { cwd: webDir, stdio: ["ignore", "pipe", "ignore"] }).toString().trim()}`;
    } catch {
        return localVersion;
    }
}

function buildStamp(): Plugin {
    return {
        name: "canvas-build-stamp",
        generateBundle() {
            this.emitFile({ type: "asset", fileName: ".canvas-version", source: currentStamp() });
        },
    };
}

// daemon 每次重启可能换 token（daemon.json 被删后重建）；dev 代理按请求现读，避免 .env.local 过期。
function readDaemonToken() {
    const root = process.env.CANVAS_HOME || join(homedir(), ".solgrid-canvas");
    try {
        return String(JSON.parse(readFileSync(join(root, "daemon.json"), "utf8")).token || "");
    } catch {
        return "";
    }
}

export default defineConfig(({ mode }) => {
    // .env.local 里的 CANVAS_TOKEN / CANVAS_DAEMON_URL 只在 dev server 侧使用，
    // 不注入浏览器 bundle：代理负责带上 x-canvas-token。
    const env = loadEnv(mode, webDir, "");
    const daemonTarget = process.env.CANVAS_DAEMON_URL || env.CANVAS_DAEMON_URL || "http://127.0.0.1:17371";
    const daemonOrigin = new URL(daemonTarget).origin;
    const envToken = process.env.CANVAS_TOKEN || env.CANVAS_TOKEN || "";

    return {
        base: process.env.VITE_BASE || "/",
        plugins: [react(), buildStamp()],
        resolve: {
            alias: {
                "@": resolve(webDir, "src"),
            },
        },
        define: {
            __APP_VERSION__: JSON.stringify(localVersion),
            __APP_RELEASES__: JSON.stringify({ "en-US": localChangelog("CHANGELOG.md"), "zh-CN": localChangelog("CHANGELOG.zh-CN.md") }),
        },
        server: {
            proxy: {
                "/api": {
                    target: daemonTarget,
                    // daemon 只接受本机 Host；代理必须把 Host 改写为 daemon 目标地址。
                    changeOrigin: true,
                    configure(proxy) {
                        proxy.on("proxyReq", (proxyReq, req) => {
                            const token = readDaemonToken() || envToken;
                            if (token) proxyReq.setHeader("x-canvas-token", token);
                            // daemon 只认自己的 Origin。只替换 dev 页面自己发出的请求，其他网页的 Origin 原样转发，由 daemon 拒绝。
                            if (req.headers.origin && req.headers.origin === `http://${req.headers.host}`) proxyReq.setHeader("origin", daemonOrigin);
                        });
                        // dev 模式没有 daemon 的静态入口，由代理下发同样的 HttpOnly 浏览器 cookie；
                        // 不能再注入 x-canvas-client 冒充浏览器。
                        proxy.on("proxyRes", (proxyRes) => {
                            const token = readDaemonToken() || envToken;
                            if (!token) return;
                            const existing = proxyRes.headers["set-cookie"];
                            const next = Array.isArray(existing) ? existing : existing ? [existing] : [];
                            proxyRes.headers["set-cookie"] = [...next, `canvas_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict`];
                        });
                    },
                },
            },
        },
    };
});

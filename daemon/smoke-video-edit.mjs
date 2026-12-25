// 视频片段重生成冒烟：真实 ffmpeg 裁剪/拼接，生成阶段用 fake 模式，不花钱。
import { spawn } from "node:child_process";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const FFMPEG = process.env.CANVAS_FFMPEG || "ffmpeg";
const FFPROBE = process.env.CANVAS_FFPROBE || "ffprobe";

if (spawnSync(FFMPEG, ["-version"]).status !== 0) {
    console.log("skip: 未安装 ffmpeg");
    process.exit(0);
}

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const PORT = 17395;
const TOKEN = "smoke-video-edit";
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "solgrid-canvas-video-"));
const BASE = `http://127.0.0.1:${PORT}`;
import { installV1FetchShim } from "./test/v1-fetch-shim.mjs";
installV1FetchShim(BASE);
const headers = { "content-type": "application/json", "x-canvas-token": TOKEN, cookie: `canvas_token=${TOKEN}`, origin: BASE };
const PROJECT = "videoproj";

function startDaemon() {
    return spawn(process.execPath, [path.join(here, "server.mjs")], {
        cwd: here,
        env: { ...process.env, CANVAS_HOME: HOME, CANVAS_PORT: String(PORT), CANVAS_TOKEN: TOKEN, CANVAS_VIDEO_EDIT_FAKE: "1" },
        stdio: ["ignore", "pipe", "pipe"],
    });
}

const daemon = startDaemon();
daemon.stdout.on("data", (chunk) => process.stdout.write(`[daemon] ${chunk}`));
daemon.stderr.on("data", (chunk) => {
    if (!/ExperimentalWarning/.test(String(chunk))) process.stderr.write(`[daemon:err] ${chunk}`);
});

let failed = 0;
const check = (name, ok, detail) => {
    console.log(`${ok ? "✓" : "✗"} ${name}${ok || !detail ? "" : ` — ${detail}`}`);
    if (!ok) failed++;
};

const exec = (bin, args) =>
    new Promise((resolve, reject) => {
        const child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
        let stderr = "";
        child.stderr.on("data", (chunk) => (stderr += chunk));
        child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${bin} ${code}: ${stderr.slice(-400)}`))));
    });

const execBuffer = (bin, args) =>
    new Promise((resolve, reject) => {
        const child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
        const chunks = [];
        let stderr = "";
        child.stdout.on("data", (chunk) => chunks.push(chunk));
        child.stderr.on("data", (chunk) => (stderr += chunk));
        child.on("exit", (code) => (code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error(`${bin} ${code}: ${stderr.slice(-400)}`))));
        child.on("error", reject);
    });

const grayFrame = (file, time) =>
    execBuffer(FFMPEG, ["-v", "error", "-ss", String(time), "-i", file, "-frames:v", "1", "-vf", "scale=64:48,format=gray", "-f", "rawvideo", "-"]);

const frameDiff = (a, b) => {
    if (!a?.length || a.length !== b?.length) return 255;
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
    return sum / a.length;
};

const probeVideo = (file) =>
    execBuffer(FFPROBE, ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", file]).then((buf) => JSON.parse(buf.toString("utf8")));

async function waitJob(created) {
    let job = created.job;
    for (let i = 0; i < 120; i++) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        job = await fetch(`${BASE}/api/video-edits/${created.job.id}`, { headers }).then((r) => r.json()).then((data) => data.job);
        if (["completed", "failed", "cancelled"].includes(job?.status)) return job;
    }
    return job;
}

try {
    for (let i = 0; i < 80; i++) {
        try {
            if ((await fetch(`${BASE}/health`)).ok) break;
        } catch {
            /* 等启动 */
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }

    const assetsDir = path.join(HOME, "projects", PROJECT, "assets");
    fs.mkdirSync(assetsDir, { recursive: true });
    const sourceFile = path.join(assetsDir, "source.mp4");
    const sourceNoAudioFile = path.join(assetsDir, "source-noaudio.mp4");
    await exec(FFMPEG, ["-y", "-f", "lavfi", "-i", "testsrc2=size=320x240:rate=25:duration=6", "-f", "lavfi", "-i", "sine=frequency=440:duration=6", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", sourceFile]);
    await exec(FFMPEG, ["-y", "-f", "lavfi", "-i", "testsrc2=size=320x240:rate=25:duration=6", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-an", sourceNoAudioFile]);

    await fetch(`${BASE}/api/projects/${PROJECT}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
            project: {
                id: PROJECT,
                title: "视频编辑冒烟",
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                backgroundMode: "lines",
                showImageInfo: false,
                viewport: { x: 0, y: 0, k: 1 },
                chatSessions: [],
                activeChatId: null,
                connections: [],
                nodes: [
                    { id: "video1", type: "video", title: "源视频", position: { x: 0, y: 0 }, width: 320, height: 240, metadata: { storageKey: `asset:${PROJECT}/source.mp4`, content: `/api/projects/${PROJECT}/assets/source.mp4`, status: "success", mimeType: "video/mp4", provider: "alibaba", endpoint: "/v1/video/wan2.7-i2v" } },
                    { id: "video2", type: "video", title: "源视频无音轨", position: { x: 0, y: 300 }, width: 320, height: 240, metadata: { storageKey: `asset:${PROJECT}/source-noaudio.mp4`, content: `/api/projects/${PROJECT}/assets/source-noaudio.mp4`, status: "success", mimeType: "video/mp4", provider: "alibaba", endpoint: "/v1/video/wan2.7-i2v" } },
                ],
            },
        }),
    });

    const denied = await fetch(`${BASE}/api/video-edits`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-canvas-token": TOKEN },
        body: JSON.stringify({ projectId: PROJECT, sourceNodeId: "video1", start: 1, end: 4, prompt: "不应直接入队", mode: "flf", resolution: "720P" }),
    });
    check("视频片段接口拒绝无浏览器 cookie 的请求", denied.status === 403, String(denied.status));
    const unsupported = await fetch(`${BASE}/api/video-edits`, {
        method: "POST",
        headers,
        body: JSON.stringify({ projectId: PROJECT, sourceNodeId: "video1", start: 1, end: 4, prompt: "整段重编辑", mode: "videoedit", resolution: "720P" }),
    });
    const unsupportedBody = await unsupported.json();
    check("源模型不支持视频重编辑时直接提示", unsupported.status === 400 && unsupportedBody?.error?.code === "video_edit_unsupported", JSON.stringify(unsupportedBody));

    const created = await fetch(`${BASE}/api/video-edits`, {
        method: "POST",
        headers,
        body: JSON.stringify({ projectId: PROJECT, sourceNodeId: "video1", start: 1, end: 4, prompt: "把这一段变成蓝色", mode: "flf", resolution: "720P" }),
    }).then((r) => r.json());
    check("创建片段任务", Boolean(created.job?.id), JSON.stringify(created).slice(0, 200));

    let job = created.job;
    const stages = new Set();
    for (let i = 0; i < 120; i++) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        job = await fetch(`${BASE}/api/video-edits/${created.job.id}`, { headers }).then((r) => r.json()).then((data) => data.job);
        stages.add(job?.stage);
        if (["completed", "failed", "cancelled"].includes(job?.status)) break;
    }
    check("任务完成", job?.status === "completed", `${job?.status} ${job?.error || ""} stages=${[...stages].join(",")}`);
    check("经过裁剪/生成/拼接阶段", ["extracting", "generating", "assembling"].every((name) => (job?.history || []).includes(name)), (job?.history || []).join(","));

    const project = await fetch(`${BASE}/api/projects/${PROJECT}`, { headers }).then((r) => r.json()).then((data) => data.project);
    const resultNode = project?.nodes?.find((node) => node.id === job.resultNodeId);
    check("结果节点已写入", Boolean(resultNode?.metadata?.segmentEdit), JSON.stringify(resultNode?.metadata).slice(0, 200));
    const posterFile = path.join(assetsDir, String(resultNode?.metadata?.posterStorageKey || "").split("/").pop());
    check("成片自动抽取首帧封面", Boolean(resultNode?.metadata?.poster) && fs.existsSync(posterFile), JSON.stringify({ poster: resultNode?.metadata?.poster, posterFile }));

    const resultFile = path.join(assetsDir, String(resultNode?.metadata?.storageKey || "").split("/").pop());
    check("成片文件存在", fs.existsSync(resultFile), resultFile);

    const verifyOutput = async (label, sourcePath, file, start, end, expectAudio) => {
        const sourceProbe = await probeVideo(sourcePath);
        const outputProbe = await probeVideo(file);
        const sourceDuration = Number(sourceProbe.format?.duration || 0);
        const outputDuration = Number(outputProbe.format?.duration || 0);
        const outputVideoDuration = Number((outputProbe.streams || []).find((stream) => stream.codec_type === "video")?.duration || 0);
        check(`${label}：视频流时长等于原片`, Math.abs(outputVideoDuration - sourceDuration) < 0.15, `源 ${sourceDuration}s，成片视频 ${outputVideoDuration}s / 容器 ${outputDuration}s`);
        check(`${label}：成片时长接近原片`, Math.abs(outputDuration - sourceDuration) < 0.15, `源 ${sourceDuration}s，成片 ${outputDuration}s`);
        const audio = (outputProbe.streams || []).some((stream) => stream.codec_type === "audio");
        check(`${label}：音轨符合预期`, audio === expectAudio, `expect=${expectAudio} actual=${audio}`);
        const outsideTimes = [];
        if (start > 0.05) outsideTimes.push(Math.max(0, start - 0.4));
        if (end < sourceDuration - 0.05) outsideTimes.push(Math.min(sourceDuration - 0.2, end + 0.4));
        let outsideOk = true;
        for (const time of outsideTimes) {
            const diff = frameDiff(await grayFrame(file, time), await grayFrame(sourcePath, time));
            if (diff > 8) outsideOk = false;
        }
        check(`${label}：片段之外的帧与原片同一时间点一致`, outsideOk, outsideTimes.map((time) => `${time}s`).join(","));
        const mid = (start + end) / 2;
        const insideDiff = frameDiff(await grayFrame(file, mid), await grayFrame(sourcePath, mid));
        check(`${label}：片段之内已换成新画面`, insideDiff > 20, `mid=${mid}s diff=${insideDiff.toFixed(1)}`);
    };

    await verifyOutput("中段 1–4s", sourceFile, resultFile, 1, 4, true);

    const runCase = async (label, nodeId, start, end, sourcePath, expectAudio) => {
        const response = await fetch(`${BASE}/api/video-edits`, {
            method: "POST",
            headers,
            body: JSON.stringify({ projectId: PROJECT, sourceNodeId: nodeId, start, end, prompt: "把这一段变成蓝色", mode: "flf", resolution: "720P" }),
        });
        const createdCase = await response.json();
        check(`${label}：创建任务`, Boolean(createdCase.job?.id), JSON.stringify(createdCase).slice(0, 200));
        const completed = await waitJob(createdCase);
        check(`${label}：任务完成`, completed?.status === "completed", `${completed?.status} ${completed?.error || ""}`);
        const currentProject = await fetch(`${BASE}/api/projects/${PROJECT}`, { headers }).then((r) => r.json()).then((data) => data.project);
        const node = currentProject?.nodes?.find((item) => item.id === completed?.resultNodeId);
        const file = path.join(assetsDir, String(node?.metadata?.storageKey || "").split("/").pop());
        check(`${label}：成片文件存在`, fs.existsSync(file), file);
        if (fs.existsSync(file)) await verifyOutput(label, sourcePath, file, start, end, expectAudio);
    };

    await runCase("开头 0–2.4s", "video1", 0, 2.4, sourceFile, true);
    await runCase("到片尾 3.4–6s", "video1", 3.4, 6, sourceFile, true);
    await runCase("无音轨 1–4s", "video2", 1, 4, sourceNoAudioFile, false);
} catch (error) {
    console.error("冒烟测试异常:", error);
    failed++;
} finally {
    daemon.kill();
    await new Promise((resolve) => setTimeout(resolve, 400));
    fs.rmSync(HOME, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    console.log(failed === 0 ? "\n全部通过" : `\n${failed} 项失败`);
    process.exitCode = failed === 0 ? 0 : 1;
}

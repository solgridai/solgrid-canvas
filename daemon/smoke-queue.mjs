// Q1-Q5 队列回归：总超时、取消竞态、重启恢复串行、提交超时幂等找回、部分产物。
// 只使用 fake-solgrid，不联网、不扣费。默认由 npm run smoke:queue 执行。
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const PORT = 17393;
const TOKEN = "smoke-queue-token";
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), "solgrid-canvas-queue-"));
const STATE = path.join(HOME, "fake-state");
const BASE = `http://127.0.0.1:${PORT}`;
const headers = { "content-type": "application/json", "x-canvas-token": TOKEN, cookie: `canvas_token=${TOKEN}`, origin: BASE };
const COMMON = {
    ...process.env,
    CANVAS_HOME: HOME,
    CANVAS_PORT: String(PORT),
    CANVAS_TOKEN: TOKEN,
    CANVAS_SOLGRID_BIN: path.join(here, "test", "fake-solgrid.mjs"),
    FAKE_STATE: STATE,
    FAKE_POLLS: "1",
    FAKE_POLL_DELAY_MS: "200",
    FAKE_TRACE: "1",
    FAKE_HANG_PROMPT: "hang",
    FAKE_PARTIAL_PROMPT: "partial",
    FAKE_SINGLE_FAIL_PROMPT: "single-fail",
    FAKE_SUBMIT_TIMEOUT_PROMPT: "submit-timeout",
    CANVAS_RUN_IMAGE_TIMEOUT_MS: "2500",
    CANVAS_RUN_VIDEO_TIMEOUT_MS: "3000",
    CANVAS_RUN_AUDIO_TIMEOUT_MS: "2500",
    CANVAS_POLL_START_MS: "20",
    CANVAS_POLL_MAX_MS: "20",
    CANVAS_ASSET_DOWNLOAD_TIMEOUT_MS: "300",
    CANVAS_OUTPUT_MAX_ATTEMPTS: "1",
    CANVAS_PARTIAL_RETRY_MS: "80",
};

let daemon = null;
let failed = 0;
const check = (name, ok, detail = "") => {
    if (ok) console.log(`✓ ${name}`);
    else {
        console.error(`✗ ${name}${detail ? ` — ${detail}` : ""}`);
        failed++;
    }
};

async function api(method, url, body) {
    const response = await fetch(`${BASE}/api/v1${url}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    const payload = await response.json().catch(() => null);
    return { status: response.status, json: payload?.data ?? payload };
}

async function waitHealth() {
    for (let i = 0; i < 100; i++) {
        try {
            const response = await fetch(`${BASE}/health`);
            if (response.ok) return;
        } catch {
            /* daemon 还没起来 */
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error("daemon 未启动");
}

async function startDaemon(extra = {}) {
    daemon = spawn(process.execPath, [path.join(here, "server.mjs")], {
        cwd: here,
        env: { ...COMMON, ...extra },
        stdio: ["ignore", "pipe", "pipe"],
    });
    daemon.stdout.on("data", (chunk) => process.stdout.write(`[daemon] ${chunk}`));
    daemon.stderr.on("data", (chunk) => process.stderr.write(`[daemon:err] ${chunk}`));
    await waitHealth();
}

async function stopDaemon() {
    if (!daemon) return;
    const child = daemon;
    daemon = null;
    child.stdout.destroy();
    child.stderr.destroy();
    child.kill();
    await new Promise((resolve) => (child.exitCode !== null ? resolve() : child.once("exit", resolve)));
    await new Promise((resolve) => setTimeout(resolve, 400));
}

async function createRun(prompt) {
    const { status, json } = await api("POST", "/runs", {
        projectId: "queueproj",
        nodeId: "queue-node",
        provider: "alibaba",
        endpoint: "/v1/image/qwen-image-3.0",
        params: { prompt },
    });
    if (status !== 200 || !json?.run?.id) throw new Error(`创建 run 失败：${status} ${JSON.stringify(json)}`);
    return json.run;
}

async function getRun(id) {
    const { json } = await api("GET", `/runs/${id}`);
    return json?.run;
}

async function waitFor(id, predicate, timeoutMs = 8000) {
    const deadline = Date.now() + timeoutMs;
    let run = null;
    while (Date.now() < deadline) {
        run = await getRun(id);
        if (run && predicate(run)) return run;
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return run;
}

const finished = (run) => ["completed", "parked", "failed", "uncertain", "stopped"].includes(run?.status);

try {
    await startDaemon();
    await api("PUT", "/projects/queueproj", {
        project: {
            id: "queueproj",
            title: "队列回归",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            backgroundMode: "lines",
            showImageInfo: false,
            viewport: { x: 0, y: 0, k: 1 },
            chatSessions: [],
            activeChatId: null,
            connections: [],
            nodes: [{ id: "queue-node", type: "image", title: "队列节点", position: { x: 0, y: 0 }, width: 320, height: 320, metadata: { status: "idle" } }],
        },
    });

    // Q1：一个 hang 任务不能永久占住队列；应超时 uncertain，后面的任务继续跑完。
    const hang = await createRun("hang");
    const afterHang = await createRun("after-hang");
    const hung = await waitFor(hang.id, finished);
    check("Q1 轮询总超时标记 uncertain", hung?.status === "uncertain" && /超时/.test(hung?.error || ""), JSON.stringify(hung));
    const after = await waitFor(afterHang.id, finished);
    check("Q1 超时后队列继续处理下一个任务", after?.status === "completed", JSON.stringify(after));

    // Q2：取消发生在轮询请求已经在途时；远端随后返回 COMPLETED 也不能覆盖 stopped。
    const cancelRun = await createRun("cancel-race");
    await waitFor(cancelRun.id, (run) => run.status === "running");
    await new Promise((resolve) => setTimeout(resolve, 100));
    const cancelled = await api("POST", `/runs/${cancelRun.id}/cancel`);
    check("Q2 取消请求立即返回 stopped", cancelled.json?.run?.status === "stopped", JSON.stringify(cancelled.json));
    await new Promise((resolve) => setTimeout(resolve, 900));
    const afterCancel = await getRun(cancelRun.id);
    check("Q2 取消后不被远端 COMPLETED 覆盖", afterCancel?.status === "stopped", JSON.stringify(afterCancel));

    // Q4：提交超时且错误对象没有 idempotencyKey，也必须用 run 自己保存的 key 找回。
    const submitTimeout = await createRun("submit-timeout");
    const recovered = await waitFor(submitTimeout.id, finished);
    check("Q4 提交超时后按持久化幂等键找回", recovered?.status === "completed", JSON.stringify(recovered));

    // Q5：一个产物下载失败时，成功产物仍保留，状态为 partial。
    const partial = await createRun("partial");
    const partialRun = await waitFor(partial.id, finished);
    check("Q5 部分产物下载失败不把整单判失败", partialRun?.status === "parked" && Array.isArray(partialRun?.outputs) && partialRun.outputs.length === 1 && partialRun?.pendingOutputs?.length === 1, JSON.stringify(partialRun));
    check("Q5 成功产物已落地", String(partialRun?.outputs?.[0]?.storageKey || "").startsWith("asset:queueproj/"));

    // Q5b：只有一个产物且下载失败时，也必须 parked 并保留原始 URL，不能直接 failed。
    const singleFail = await createRun("single-fail");
    const singleFailRun = await waitFor(singleFail.id, finished);
    check("Q5 单产物下载失败也进入 parked 并保留原始下载地址", singleFailRun?.status === "parked" && singleFailRun?.outputs?.length === 0 && singleFailRun?.pendingOutputs?.length === 1 && singleFailRun?.pendingOutputs?.[0]?.url === "http://127.0.0.1:1/solgrid-single-missing.png" && singleFailRun?.pendingOutputs?.[0]?.attempts === 1, JSON.stringify(singleFailRun));

    // Q6a：任务开始后超过总超时，daemon 才重启；恢复时不能直接本地判 uncertain，至少要查一次平台。
    const timedOutBeforeRestart = await createRun("q6-recover-completed");
    const runningBeforeRestart = await waitFor(timedOutBeforeRestart.id, (run) => run.status === "running");
    await stopDaemon();
    await new Promise((resolve) => setTimeout(resolve, 3000));
    const fakeRunFile = path.join(STATE, "runs", `${runningBeforeRestart?.remoteRunId}.json`);
    if (fs.existsSync(fakeRunFile)) {
        const fakeRun = JSON.parse(fs.readFileSync(fakeRunFile, "utf8"));
        fakeRun.polls = 999;
        fs.writeFileSync(fakeRunFile, JSON.stringify(fakeRun));
    }
    fs.rmSync(path.join(STATE, "trace.log"), { force: true });
    await startDaemon({ FAKE_HANG_PROMPT: "", FAKE_POLL_DELAY_MS: "0" });
    const recoveredAfterTimeout = await waitFor(timedOutBeforeRestart.id, finished, 10000);
    check("Q6 超时后重启仍先查询平台并找回已完成结果", recoveredAfterTimeout?.status === "completed", JSON.stringify(recoveredAfterTimeout));
    const q6Trace = fs.existsSync(path.join(STATE, "trace.log")) ? fs.readFileSync(path.join(STATE, "trace.log"), "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
    check("Q6 超时重启恢复确实查询了平台", q6Trace.some((item) => item.event === "get" && item.id === recoveredAfterTimeout?.remoteRunId), JSON.stringify(q6Trace.slice(0, 5)));

    // Q6b：提交途中崩溃留下 submitting + 旧 startedAt；重启重新提交时重置开始时间。
    await stopDaemon();
    const q6Db = new DatabaseSync(path.join(HOME, "canvas.db"));
    const oldStartedAt = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const q6ResubmitId = "00000000-0000-4000-8000-000000000006";
    q6Db.prepare(
        "INSERT INTO runs (id, project_id, node_id, provider, endpoint, body_json, idempotency_key, status, created_at, started_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'submitting', ?, ?)",
    ).run(q6ResubmitId, "queueproj", "queue-node", "alibaba", "/v1/image/qwen-image-3.0", JSON.stringify({ prompt: "q6-resubmit" }), "q6-resubmit-key", oldStartedAt, oldStartedAt);
    q6Db.close();
    await startDaemon({ FAKE_HANG_PROMPT: "", FAKE_POLL_DELAY_MS: "0" });
    const resubmitted = await waitFor(q6ResubmitId, finished, 10000);
    check("Q6 提交途中崩溃重启后重置 startedAt 并完成", resubmitted?.status === "completed" && new Date(resubmitted.startedAt).getTime() > Date.now() - 5 * 60 * 1000, JSON.stringify(resubmitted));

    // Q3：制造一个 running 的远端任务 + 一个 queued 任务，重启后只能由同一个 worker 串行恢复。
    await stopDaemon();
    fs.rmSync(path.join(STATE, "trace.log"), { force: true });
    await startDaemon({ FAKE_HANG_PROMPT: "recover-a" });
    const recoverA = await createRun("recover-a");
    await waitFor(recoverA.id, (run) => run.status === "running");
    const recoverB = await createRun("recover-b");
    await stopDaemon();
    await new Promise((resolve) => setTimeout(resolve, 300));
    fs.rmSync(path.join(STATE, "trace.log"), { force: true });
    await startDaemon({ FAKE_HANG_PROMPT: "", FAKE_POLL_DELAY_MS: "150" });
    const recoveredA = await waitFor(recoverA.id, finished, 10000);
    const recoveredB = await waitFor(recoverB.id, finished, 10000);
    check("Q3 重启后恢复的远端任务完成", recoveredA?.status === "completed", JSON.stringify(recoveredA));
    check("Q3 重启后 queued 任务最终完成", recoveredB?.status === "completed", JSON.stringify(recoveredB));
    const trace = fs.readFileSync(path.join(STATE, "trace.log"), "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
    const lastGetA = trace.map((item, index) => ({ item, index })).filter(({ item }) => item.event === "get" && item.id === recoveredA?.remoteRunId).map(({ index }) => index).pop() ?? -1;
    const runB = trace.findIndex((item) => item.event === "run" && item.id === recoveredB?.remoteRunId);
    check("Q3 恢复轮询期间不会同时提交 queued 任务", runB > lastGetA, `lastGetA=${lastGetA} runB=${runB}`);
} catch (error) {
    console.error("队列冒烟异常:", error);
    failed++;
} finally {
    await stopDaemon();
    fs.rmSync(HOME, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    console.log(failed === 0 ? "\n全部通过" : `\n${failed} 项失败`);
    process.exitCode = failed === 0 ? 0 : 1;
}

#!/usr/bin/env node
// solgrid-canvas CLI. Zero dependencies: it must run before `npm install`.
// Commands print English by default and Chinese when the system locale is Chinese (override with CANVAS_LANG=en|zh).
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOME = process.env.CANVAS_HOME || path.join(os.homedir(), ".solgrid-canvas");
const PORT = Number(process.env.CANVAS_PORT || 17371);
const DAEMON = path.join(ROOT, "daemon", "server.mjs");
const MCP = path.join(ROOT, "daemon", "mcp.mjs");
const SKILL_SRC = path.join(ROOT, "skills", "solgrid-canvas", "SKILL.md");
const IS_WIN = process.platform === "win32";
const WEB_DIR = path.join(ROOT, "web");
const WEB_DIST = path.join(WEB_DIR, "dist");
const BUILD_STAMP = path.join(WEB_DIST, ".canvas-version");
const VERSION = fs.readFileSync(path.join(ROOT, "VERSION"), "utf8").trim();
const BASE_URL = `http://127.0.0.1:${PORT}`;
const MIN_NODE = [22, 19];

const [command, ...rest] = process.argv.slice(2);

const LANG = process.env.CANVAS_LANG || process.env.LC_ALL || process.env.LC_MESSAGES || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale || "";
const ZH = /^zh/i.test(LANG);
const L = (en, zh) => (ZH ? zh : en);

function log(...args) {
    console.log(...args);
}

function hasFlag(name) {
    return rest.includes(name);
}

function readFlag(name, fallback = "") {
    const index = rest.indexOf(name);
    return index >= 0 && rest[index + 1] && !rest[index + 1].startsWith("--") ? rest[index + 1] : fallback;
}

function nodeOk() {
    const [major, minor] = process.versions.node.split(".").map(Number);
    return major > MIN_NODE[0] || (major === MIN_NODE[0] && minor >= MIN_NODE[1]);
}

async function daemonHealth() {
    try {
        const response = await fetch(`${BASE_URL}/health`);
        return response.ok ? await response.json() : null;
    } catch {
        return null;
    }
}

function run(bin, args) {
    return spawnSync(IS_WIN ? `${bin} ${args.map((item) => (/[\s"]/.test(item) ? `"${item}"` : item)).join(" ")}` : bin, IS_WIN ? [] : args, {
        shell: IS_WIN,
        stdio: "inherit",
    });
}

function forward(bin, args) {
    const child = spawn(bin, args, { stdio: "inherit" });
    child.on("exit", (code) => process.exit(code ?? 0));
    for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
}

function probe(bin, args, timeout = 15_000) {
    const result = spawnSync(IS_WIN ? `${bin} ${args.join(" ")}` : bin, IS_WIN ? [] : args, { shell: IS_WIN, encoding: "utf8", timeout, windowsHide: true });
    return { ok: result.status === 0, output: String(result.stdout || "").trim(), timedOut: result.error?.code === "ETIMEDOUT" };
}

// 每项检查都带 id / 是否必需 / 修复命令，供人看也供 Agent 用（--json）
async function collectChecks() {
    const checks = [];
    const add = (id, ok, required, label, fix = "") => checks.push({ id, ok, required, label, ...(ok || !fix ? {} : { fix }) });

    add("node", nodeOk(), true, `Node ${process.versions.node} (>= ${MIN_NODE.join(".")})`, "https://nodejs.org");
    add("web_build", buildIsCurrent(), true, L("web app built", "前端已构建"), "npm start");

    const cli = probe("solgrid", ["--version"]);
    add("solgrid_cli", cli.ok, true, cli.ok ? `solgrid CLI ${cli.output}` : L("solgrid CLI (needed to generate)", "solgrid CLI（生成需要）"), "npm i -g @solgridai/cli");
    add("solgrid_login", cli.ok && probe("solgrid", ["whoami", "-j"]).ok, true, L("signed in to SolGrid", "已登录 SolGrid"), "solgrid login");

    add("daemon", Boolean(await daemonHealth()), false, L(`daemon at ${BASE_URL}`, `daemon：${BASE_URL}`), "npm start");
    const ffmpeg = probe("ffmpeg", ["-version"]).ok && probe("ffprobe", ["-version"]).ok;
    add("ffmpeg", ffmpeg, false, L("ffmpeg and ffprobe (video posters, segment regeneration)", "ffmpeg 和 ffprobe（视频封面、片段重生成）"), IS_WIN ? "winget install Gyan.FFmpeg" : process.platform === "darwin" ? "brew install ffmpeg" : "sudo apt install ffmpeg");

    const agents = [
        ["claude", "Claude Code"],
        ["codex", "Codex"],
        ["codebuddy", "WorkBuddy / CodeBuddy"],
        ["pi", "pi"],
        ["opencode", "OpenCode"],
        ["dsh", "DSH"],
    ].filter(([bin]) => probe(bin, ["--version"], 8000).ok);
    return { checks, agents: agents.map(([id, name]) => ({ id, name })) };
}

async function doctor() {
    const { checks, agents } = await collectChecks();
    const ok = checks.every((item) => item.ok || !item.required);
    if (hasFlag("--json")) {
        log(JSON.stringify({ ok, version: VERSION, home: HOME, url: BASE_URL, checks, agents }, null, 2));
        return ok ? 0 : 1;
    }
    for (const item of checks) {
        const note = item.ok ? "" : ` — ${item.required ? L("required", "必需") : L("optional", "可选")}${item.fix ? `: ${item.fix}` : ""}`;
        log(`${item.ok ? "✓" : item.required ? "✗" : "○"} ${item.label}${note}`);
    }
    log(`  ${L("local agents", "本机 Agent")}: ${agents.map((item) => item.name).join(", ") || L("none found", "没有找到")}`);
    log(ok ? L("\nReady.", "\n可以使用。") : L("\nFix the items marked ✗, then run this again.", "\n处理标 ✗ 的项目后再运行一次。"));
    return ok ? 0 : 1;
}

// 技能包放进 Agent 会读的目录：~/.agents/skills 是通用位置，Claude Code 只读自己的 ~/.claude/skills
function installSkill(agent) {
    if (!fs.existsSync(SKILL_SRC)) return [];
    const roots = [path.join(os.homedir(), ".agents", "skills")];
    if (agent === "claude") roots.push(path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude"), "skills"));
    return roots.map((root) => {
        const target = path.join(root, "solgrid-canvas", "SKILL.md");
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.copyFileSync(SKILL_SRC, target);
        return target;
    });
}

// 任何 MCP 客户端都能用的 stdio 配置；路径取绝对路径，避免 Agent 进程的 PATH 不完整
function mcpServerConfig() {
    return { command: process.execPath, args: [MCP], ...(process.env.CANVAS_HOME || process.env.CANVAS_PORT ? { env: { CANVAS_HOME: HOME, CANVAS_PORT: String(PORT) } } : {}) };
}

function printMcpConfig() {
    log(JSON.stringify({ mcpServers: { "solgrid-canvas": mcpServerConfig() } }, null, 2));
    return 0;
}

const DSH_HOME = process.env.DSH_HOME || path.join(os.homedir(), ".dsh");

function listDshProfiles() {
    const dir = path.join(DSH_HOME, "profiles");
    try {
        return fs
            .readdirSync(dir, { withFileTypes: true })
            .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(dir, entry.name, "package.json")))
            .map((entry) => entry.name);
    } catch {
        return [];
    }
}

// 判断当前跑安装的是哪个 DSH profile：显式参数 > 环境变量 > 只有一个 profile 时自动选
function detectDshProfile(explicit) {
    const profiles = listDshProfiles();
    const candidate = explicit || process.env.DSH_PROFILE || "";
    if (candidate) {
        const patchFile = path.join(DSH_HOME, "profiles", candidate, "cordis.patch.yml");
        if (fs.existsSync(patchFile)) return { name: candidate, profiles };
        return { error: L(`DSH profile "${candidate}" not found: ${patchFile}\nAvailable: ${profiles.join(", ") || "none"}`, `profile「${candidate}」不存在：${patchFile}\n可用：${profiles.join(", ") || "（无）"}`), profiles };
    }
    if (profiles.length === 1) return { name: profiles[0], profiles };
    if (!profiles.length) return { error: L(`No DSH profile found in ${path.join(DSH_HOME, "profiles")}`, `没有找到 DSH profile：${path.join(DSH_HOME, "profiles")}`), profiles };
    return { error: L(`Several DSH profiles found (${profiles.join(", ")}). Pass --profile <name> for the one you use.`, `检测到多个 DSH profile（${profiles.join(", ")}），请用 --profile 指定当前 Agent 使用的那个`), profiles };
}

// DSH 的 MCP 由内置 mcp-manager 管理：写 profile 的 cordis.patch.yml 才会生效
function installDsh(explicitProfile) {
    const detected = detectDshProfile(explicitProfile);
    if (detected.error) return { ok: false, message: detected.error };
    const profileDir = path.join(DSH_HOME, "profiles", detected.name);
    const patchFile = path.join(profileDir, "cordis.patch.yml");
    if (!fs.existsSync(patchFile)) return { ok: false, message: L(`DSH config not found: ${patchFile} (install DSH and start it once first)`, `找不到 DSH 配置：${patchFile}（确认 DSH 已安装/启动过）`) };

    const current = fs.readFileSync(patchFile, "utf8");
    if (current.includes("solgrid_canvas")) return { ok: true, message: L(`solgrid_canvas is already registered in ${patchFile}`, `DSH 配置里已经有 solgrid_canvas：${patchFile}`), changed: false };

    const block = `
# solgrid-canvas MCP (added by solgrid-canvas install)
- id: mcp-manager
  name: "@deepseek-ai/dsh-mcp-manager"
  config:
    servers:
      solgrid_canvas:
        transport: stdio
        command: '${process.execPath}'
        args: ['${MCP}']
        enabled: true
`;
    const backup = `${patchFile}.bak-${Date.now()}`;
    fs.copyFileSync(patchFile, backup);
    const next = `${current.trimEnd()}\n${block}`;
    fs.writeFileSync(patchFile, next);
    return { ok: true, message: L(`Registered in ${patchFile} (profile ${detected.name}, backup ${path.basename(backup)}). Restart DSH to apply.`, `已写入 DSH 配置：${patchFile}（profile=${detected.name}，备份：${path.basename(backup)}），重启 DSH 后生效`), changed: true, profile: detected.name };
}

const INSTALLABLE = { claude: "Claude Code", codex: "Codex", dsh: "DSH" };

function installAgent(agent, options = {}) {
    if (!INSTALLABLE[agent]) {
        log(L(`Usage: solgrid-canvas install --agent ${Object.keys(INSTALLABLE).join("|")}\nFor any other MCP client, add the output of \`solgrid-canvas mcp-config\` to its settings.`, `用法：solgrid-canvas install --agent ${Object.keys(INSTALLABLE).join("|")}\n其他 MCP 客户端：把 \`solgrid-canvas mcp-config\` 的输出加进它的设置。`));
        return 1;
    }
    if (agent === "dsh") {
        const result = installDsh(options.profile);
        log(`${result.ok ? "✓" : "✗"} ${result.message}`);
        if (!result.ok) return 1;
    } else {
        const { command, args, env } = mcpServerConfig();
        const envFlag = agent === "claude" ? "-e" : "--env";
        const envArgs = Object.entries(env || {}).flatMap(([key, value]) => [envFlag, `${key}=${value}`]);
        const scope = agent === "claude" ? ["--scope", "user"] : [];
        // 重复安装要幂等：先移除同名配置（不存在时忽略），再写入
        spawnSync(IS_WIN ? `${agent} mcp remove ${scope.join(" ")} solgrid-canvas` : agent, IS_WIN ? [] : ["mcp", "remove", ...scope, "solgrid-canvas"], { shell: IS_WIN, stdio: "ignore" });
        const result = run(agent, ["mcp", "add", ...scope, "solgrid-canvas", ...envArgs, "--", command, ...args]);
        if (result.error || result.status !== 0) {
            log(L(`✗ Could not register with ${INSTALLABLE[agent]}. Is \`${agent}\` installed and on PATH? You can also add this config by hand:`, `✗ 没能注册到 ${INSTALLABLE[agent]}。确认 \`${agent}\` 已安装并在 PATH 里；也可以手动添加下面的配置：`));
            printMcpConfig();
            return 1;
        }
        log(L(`✓ Registered the MCP server with ${INSTALLABLE[agent]}`, `✓ 已注册到 ${INSTALLABLE[agent]}`));
    }
    const envPath = ensureDevEnv();
    if (envPath) log(L(`✓ Dev server settings: ${envPath}`, `✓ 开发环境变量：${envPath}`));
    for (const target of installSkill(agent)) log(L(`✓ Skill installed: ${target}`, `✓ 技能包已安装：${target}`));
    log(L("\nRestart the agent, then send it this to begin:\n  Create a canvas and lay out 3 shots: at dawn, a cat on the windowsill spots a small bird.", "\n重启 Agent，然后把这句话发给它，就能开始：\n  新建一块画布，帮我排 3 个镜头：一只猫清晨在窗台上发现一只小鸟。"));
    return 0;
}


// ---- profile 配置同步（A 方案）：desktop 的 provider/默认模型 → ACP profile ----

function patchFile(profile) {
    return path.join(DSH_HOME, "profiles", profile, "cordis.patch.yml");
}

// 顶层 patch 条目按 "- id:" 切块；只处理顶格列表项，缩进行归入当前块
function splitPatch(text) {
    const lines = text.split(/\r?\n/);
    const header = [];
    const blocks = [];
    let current = null;
    for (const line of lines) {
        if (/^- /.test(line)) {
            current = [line];
            blocks.push(current);
            continue;
        }
        if (current) current.push(line);
        else header.push(line);
    }
    return { header, blocks };
}

function blockId(block) {
    const match = block[0].match(/^-\s+id:\s*["']?([A-Za-z0-9_-]+)["']?\s*$/);
    return match ? match[1] : null;
}

function stripTrailingBlank(block) {
    const copy = [...block];
    while (copy.length > 1 && copy[copy.length - 1].trim() === "") copy.pop();
    return copy;
}

const SYNC_IDS = ["agent-default-model", "llm-pi-ai"];

function collectSyncBlocks(sourceText, log) {
    const { blocks } = splitPatch(sourceText);
    const picked = [];
    for (const block of blocks) {
        const id = blockId(block);
        if (!id || !SYNC_IDS.includes(id)) continue;
        if (id === "llm-pi-ai") {
            const body = block.join("\n");
            const providers = body.match(/providers:\s*\{([^}]*)\}/);
            if (providers && providers[1].trim() === "") {
                log(L(`· ${id}: no custom provider, skipped`, `· ${id}：暂无自定义 provider，跳过`));
                continue;
            }
        }
        picked.push(stripTrailingBlank(block));
    }
    return picked;
}

function syncConfig({ from = "desktop", target = "acp", dryRun = false } = {}) {
    const sourcePath = patchFile(from);
    const targetPath = patchFile(target);
    if (!fs.existsSync(sourcePath)) return { ok: false, message: L(`Source profile not found: ${sourcePath}`, `找不到源 profile：${sourcePath}`) };
    if (!fs.existsSync(targetPath)) return { ok: false, message: L(`Target profile not found: ${targetPath}. Run \`dsh --profile ${target}\` once first.`, `找不到目标 profile：${targetPath}，先启动一次 \`dsh --profile ${target}\``) };

    const sourceText = fs.readFileSync(sourcePath, "utf8");
    const picked = collectSyncBlocks(sourceText, log);
    if (!picked.length) return { ok: true, message: L("Nothing to sync", "没有需要同步的配置（provider 为空且无默认模型差异）"), changed: false };

    // 目标是 ACP profile 时，把桌面默认模型同时映射成 ACP 服务的默认（acp 行）
    const targetPackage = path.join(DSH_HOME, "profiles", target, "package.json");
    const isAcpProfile = fs.existsSync(targetPackage) && fs.readFileSync(targetPackage, "utf8").includes("dsh-acp-app");
    if (isAcpProfile) {
        const defaultBlock = picked.find((block) => blockId(block) === "agent-default-model");
        if (defaultBlock) {
            const text = defaultBlock.join("\n");
            const provider = text.match(/^\s+provider:\s*["']?([A-Za-z0-9_-]+)/m)?.[1];
            const model = text.match(/^\s+model:\s*["']?([A-Za-z0-9_.-]+)/m)?.[1];
            if (provider && model) {
                picked.push(["- id: acp", '  name: "@deepseek-ai/dsh-acp"', "  config:", `    provider: ${provider}`, `    model: ${model}`]);
            }
        }
    }

    const targetText = fs.readFileSync(targetPath, "utf8");
    const parsed = splitPatch(targetText);
    const existingById = new Map();
    for (const block of parsed.blocks) {
        const id = blockId(block);
        if (id) existingById.set(id, block);
    }

    const report = [];
    const replacements = new Map();
    const hasChanges = picked.some((block) => !existingById.has(blockId(block)) || existingById.get(blockId(block)).join("\n").trim() !== block.join("\n").trim());
    for (const block of picked) {
        const id = blockId(block);
        if (existingById.has(id)) {
            const same = existingById.get(id).join("\n").trim() === block.join("\n").trim();
            if (same) {
                report.push(L(`= ${id} (same)`, `= ${id}（已一致）`));
                continue;
            }
            replacements.set(id, block);
            report.push(L(`~ ${id} (replaced)`, `~ ${id}（覆盖）`));
        } else {
            report.push(L(`+ ${id} (added)`, `+ ${id}（新增）`));
        }
    }

    const mergedBlocks = parsed.blocks.map((block) => {
        const id = blockId(block);
        return id && replacements.has(id) ? replacements.get(id) : block;
    });
    for (const block of picked) {
        const id = blockId(block);
        if (id && !existingById.has(id)) mergedBlocks.push(block);
    }

    const isEmptyRoot = parsed.blocks.length === 0 && parsed.header.join("\n").replace(/#[^\n]*/g, "").trim() === "[]";
    const nextText = isEmptyRoot
        ? `${parsed.header.filter((line) => !/^\s*\[\]\s*$/.test(line)).join("\n").trimEnd()}\n${mergedBlocks.map((block) => block.join("\n")).join("\n")}\n`
        : `${parsed.header.join("\n").trimEnd()}\n${mergedBlocks.map((block) => block.join("\n")).join("\n")}\n`;

    if (!hasChanges) {
        log([L(`Target: ${targetPath}`, `目标：${targetPath}`), ...report, L("No changes", "没有变化")].join("\n"));
        return { ok: true, changed: false, message: report.join(", ") };
    }

    if (dryRun) {
        log([L(`Target: ${targetPath}`, `目标：${targetPath}`), ...report, L("(--dry-run, nothing written)", "（--dry-run，未写入）")].join("\n"));
        return { ok: true, changed: true, message: report.join(", ") };
    }

    const backup = `${targetPath}.bak-${Date.now()}`;
    fs.copyFileSync(targetPath, backup);
    fs.writeFileSync(targetPath, nextText);
    log([L(`Synced to ${targetPath}`, `已同步到 ${targetPath}`), ...report, L(`Backup: ${path.basename(backup)}`, `备份：${path.basename(backup)}`), L("Restart the daemon (or end the current ACP session) to apply.", "重启 daemon（或结束当前 ACP 会话）后生效")].join("\n"));
    return { ok: true, changed: true, message: report.join(", ") };
}


// 开发模式需要的 Vite 代理 token（生产模式由 daemon 下发 HttpOnly cookie，不需要）
function ensureDevEnv() {
    const daemonFile = path.join(HOME, "daemon.json");
    if (!fs.existsSync(daemonFile)) return null;
    let token = "";
    try {
        token = JSON.parse(fs.readFileSync(daemonFile, "utf8")).token || "";
    } catch {
        return null;
    }
    if (!token) return null;
    const envPath = path.join(ROOT, "web", ".env.local");
    const content = `# Written by the solgrid-canvas CLI. Read by the Vite dev server only.\nCANVAS_DAEMON_URL=http://127.0.0.1:${PORT}\nCANVAS_TOKEN=${token}\n`;
    fs.writeFileSync(envPath, content);
    return envPath;
}

async function waitHealth(ms = 6000) {
    const deadline = Date.now() + ms;
    while (Date.now() < deadline) {
        try {
            if ((await fetch(`http://127.0.0.1:${PORT}/health`)).ok) return true;
        } catch {
            /* 等启动 */
        }
        await new Promise((resolve) => setTimeout(resolve, 200));
    }
    return false;
}

// Matches the stamp written by web/vite.config.ts. Outside a git checkout only the version counts.
function buildIsCurrent() {
    let built = "";
    try {
        built = fs.readFileSync(BUILD_STAMP, "utf8").trim();
    } catch {
        return false;
    }
    const commit = fs.existsSync(path.join(ROOT, ".git")) ? spawnSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).stdout?.trim() : "";
    return commit ? built === `${VERSION}+${commit}` : built.split("+")[0] === VERSION;
}

function npm(args) {
    return new Promise((resolve) => {
        const child = spawn(IS_WIN ? "npm.cmd" : "npm", args, { cwd: ROOT, stdio: "inherit", shell: IS_WIN });
        child.on("error", () => resolve(1));
        child.on("exit", (code) => resolve(code ?? 1));
    });
}

// 前端产物缺失或版本落后（例如 git pull 之后）时重建；发布包自带 dist，不会走到这里
async function ensureBuild({ force = false } = {}) {
    if (!force && buildIsCurrent()) return true;
    log(L("Installing web dependencies…", "安装前端依赖…"));
    if ((await npm(["--prefix", "web", "ci", "--no-fund", "--no-audit"])) !== 0) return false;
    log(L("Building the web app…", "构建前端…"));
    return (await npm(["run", "build"])) === 0;
}

function openBrowser(url) {
    const [bin, args] = process.platform === "darwin" ? ["open", [url]] : IS_WIN ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
    const child = spawn(bin, args, { stdio: "ignore", detached: true });
    child.on("error", () => {});
    child.unref();
}

function requireNode() {
    if (nodeOk()) return true;
    log(L(`✗ Node ${process.versions.node} is too old. SolGrid Canvas needs Node ${MIN_NODE.join(".")} or newer: https://nodejs.org`, `✗ Node ${process.versions.node} 版本太旧，需要 ${MIN_NODE.join(".")} 或更新：https://nodejs.org`));
    return false;
}

// 画布打得开不等于能生成。启动后说清还差哪一步；whoami 要联网，超时不当成没登录
function setupHint() {
    if (!probe("solgrid", ["--version"], 5000).ok) {
        log(L("To generate images, video and audio, also run:", "要生成图片、视频和音频，还要运行："));
        log("  npm i -g @solgridai/cli\n  solgrid login");
        return;
    }
    const login = probe("solgrid", ["whoami", "-j"], 8000);
    if (!login.ok && !login.timedOut) log(L("To generate images, video and audio, sign in first: solgrid login", "要生成图片、视频和音频，先登录：solgrid login"));
}

// 一条命令打开画布：缺构建就先构建，已在运行就直接打开。
// 只有交互式终端才自动开浏览器；Agent 和脚本里用 --open / --no-open 控制。
async function start() {
    if (!requireNode()) return 1;
    if (!(await ensureBuild())) {
        log(L("✗ Build failed. See the output above.", "✗ 构建失败，原因见上面的输出。"));
        return 1;
    }
    const open = hasFlag("--open") || (process.stdout.isTTY && !hasFlag("--no-open"));
    const running = await daemonHealth();
    if (running) {
        log(L(`SolGrid Canvas ${running.version} is already running: ${BASE_URL}`, `SolGrid Canvas ${running.version} 已在运行：${BASE_URL}`));
        if (running.version !== VERSION) log(L(`This copy is ${VERSION}. To use it, run \`npm run stop\` and start again.`, `当前代码是 ${VERSION}；要使用它，先运行 \`npm run stop\`，再重新启动。`));
        if (open) openBrowser(BASE_URL);
        setupHint();
        return 0;
    }
    if (hasFlag("--detach")) {
        const child = spawn(process.execPath, [DAEMON], { cwd: ROOT, detached: true, stdio: "ignore", env: { ...process.env, CANVAS_HOME: HOME, CANVAS_PORT: String(PORT) } });
        child.unref();
        if (!(await waitHealth())) {
            log(L(`✗ The daemon did not start. Port ${PORT} may be in use; try CANVAS_PORT=17372.`, `✗ daemon 没有启动，端口 ${PORT} 可能被占用；可以试 CANVAS_PORT=17372。`));
            return 1;
        }
        log(L(`SolGrid Canvas ${VERSION} is running: ${BASE_URL}`, `SolGrid Canvas ${VERSION} 已启动：${BASE_URL}`));
        if (open) openBrowser(BASE_URL);
        setupHint();
        return 0;
    }
    forward(process.execPath, [DAEMON]);
    if (await waitHealth()) {
        log(L(`\nSolGrid Canvas ${VERSION} is running: ${BASE_URL}\nPress Ctrl+C to stop.`, `\nSolGrid Canvas ${VERSION} 已启动：${BASE_URL}\n按 Ctrl+C 停止。`));
        if (open) openBrowser(BASE_URL);
        setupHint();
    }
    return null;
}

function readToken() {
    if (process.env.CANVAS_TOKEN) return process.env.CANVAS_TOKEN;
    try {
        return JSON.parse(fs.readFileSync(path.join(HOME, "daemon.json"), "utf8")).token || "";
    } catch {
        return "";
    }
}

// Stops the daemon on this port, however it was started: --detach, another terminal, or an agent's MCP server.
// The pid comes from an unauthenticated endpoint, so first check with the token that this is our daemon.
async function stop() {
    const running = await daemonHealth();
    if (!running) {
        log(L(`SolGrid Canvas is not running at ${BASE_URL}.`, `SolGrid Canvas 没有在运行：${BASE_URL}`));
        return 0;
    }
    const meta = await fetch(`${BASE_URL}/api/v1/meta`, { headers: { "x-canvas-token": readToken() } }).catch(() => null);
    if (!meta?.ok || !Number.isInteger(running.pid)) {
        log(L(`✗ Port ${PORT} is used by another program, or by a canvas with a different CANVAS_HOME. Nothing was stopped.`, `✗ 端口 ${PORT} 上是其他程序，或是另一个 CANVAS_HOME 的画布，没有停止任何东西。`));
        return 1;
    }
    try {
        process.kill(running.pid, "SIGTERM");
    } catch (error) {
        if (error.code !== "ESRCH") {
            log(L(`✗ Could not stop process ${running.pid}: ${error.message}`, `✗ 无法停止进程 ${running.pid}：${error.message}`));
            return 1;
        }
    }
    for (let i = 0; i < 50; i++) {
        if (!(await daemonHealth())) {
            log(L("SolGrid Canvas has stopped.", "SolGrid Canvas 已停止。"));
            return 0;
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    log(L(`✗ Process ${running.pid} is still running. Close the canvas page and try again, or end the process yourself.`, `✗ 进程 ${running.pid} 还在运行。关掉画布页面再试一次，或者手动结束这个进程。`));
    return 1;
}

async function setup() {
    if (!requireNode()) return 1;
    if (!(await ensureBuild({ force: hasFlag("--force") }))) {
        log(L("✗ Build failed. See the output above.", "✗ 构建失败，原因见上面的输出。"));
        return 1;
    }
    const envPath = ensureDevEnv();
    if (envPath) log(L(`✓ Dev server settings: ${envPath}`, `✓ 开发环境变量：${envPath}`));
    log(L("✓ Built. Run `npm start` to open the canvas.", "✓ 已构建。运行 `npm start` 打开画布。"));
    return 0;
}

const HELP = {
    en: `SolGrid Canvas ${VERSION}

Usage: solgrid-canvas <command>

  start [--open|--no-open] [--detach]
                         Build if needed, start the daemon and open the canvas
  stop                   Stop the daemon, including one running in the background
  doctor [--json]        Check Node, the solgrid CLI, sign-in, ffmpeg and local agents
  install --agent claude|codex|dsh [--profile <name>]
                         Register the MCP server and install the skill
  mcp-config             Print the MCP config for any other client
  mcp                    Run the MCP server on stdio (started by your agent)
  setup [--force]        Install dependencies and build, without starting
  daemon                 Start the daemon only
  sync-config [--from <profile>] [--profile acp] [--dry-run]
                         DSH only: copy provider and default model to the ACP profile
  --version, --help

Environment: CANVAS_HOME, CANVAS_PORT, CANVAS_LANG. See AI_SETUP.md and README.md.`,
    zh: `SolGrid Canvas ${VERSION}

用法：solgrid-canvas <命令>

  start [--open|--no-open] [--detach]
                         需要时先构建，然后启动 daemon 并打开画布
  stop                   停止 daemon，包括在后台运行的
  doctor [--json]        检查 Node、solgrid CLI、登录、ffmpeg 和本机 Agent
  install --agent claude|codex|dsh [--profile <name>]
                         注册 MCP 并安装技能包
  mcp-config             打印通用 MCP 配置，给其他客户端用
  mcp                    以 stdio 运行 MCP server（由 Agent 启动）
  setup [--force]        只安装依赖并构建，不启动
  daemon                 只启动 daemon
  sync-config [--from <profile>] [--profile acp] [--dry-run]
                         仅 DSH：把 provider 和默认模型同步到 ACP profile
  --version, --help

环境变量：CANVAS_HOME、CANVAS_PORT、CANVAS_LANG，详见 AI_SETUP.md 和 README.md。`,
};

async function main() {
    if (command === "start") {
        const code = await start();
        if (code !== null) process.exit(code);
        return;
    }
    if (command === "stop") {
        process.exitCode = await stop();
        return;
    }
    if (command === "daemon") return forward(process.execPath, [DAEMON]);
    if (command === "mcp") return forward(process.execPath, [MCP]);
    if (command === "mcp-config") return process.exit(printMcpConfig());
    if (command === "setup") return process.exit(await setup());
    if (command === "doctor") return process.exit(await doctor());
    if (command === "sync-config") {
        const detected = detectDshProfile(readFlag("--from"));
        if (detected.error) {
            log(`✗ ${detected.error}`);
            return process.exit(1);
        }
        const targetProfile = readFlag("--profile", "acp");
        if (detected.name === targetProfile) {
            log(L(`✗ Source and target profile are both ${targetProfile}. Pass --from <profile>.`, `✗ 源 profile 和目标 profile 相同（${targetProfile}），请用 --from 指定要复制配置的 profile`));
            return process.exit(1);
        }
        const result = syncConfig({ from: detected.name, target: targetProfile, dryRun: hasFlag("--dry-run") });
        if (!result.ok) log(`✗ ${result.message}`);
        return process.exit(result.ok ? 0 : 1);
    }
    if (command === "install") return process.exit(installAgent(readFlag("--agent"), { profile: readFlag("--profile") }));
    if (command === "--version" || command === "-v" || command === "version") return log(VERSION);
    log(HELP[ZH ? "zh" : "en"]);
    if (command && !["--help", "-h", "help"].includes(command)) process.exit(1);
}

void main();

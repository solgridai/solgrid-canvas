// CLI smoke test: version, help, mcp-config, doctor and install, in a temporary home with fake agents.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "bin", "solgrid-canvas.mjs");
const VERSION = fs.readFileSync(path.join(ROOT, "VERSION"), "utf8").trim();
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "solgrid-canvas-cli-"));
const HOME = path.join(TMP, "home");
const BIN = path.join(TMP, "bin");
const CALLS = path.join(TMP, "calls.log");
fs.mkdirSync(HOME, { recursive: true });
fs.mkdirSync(BIN, { recursive: true });

const env = (extra = {}) => {
    const base = { ...process.env, HOME, USERPROFILE: HOME, PATH: BIN, CANVAS_LANG: "en", CANVAS_HOME: path.join(HOME, ".solgrid-canvas"), CANVAS_PORT: "17394", ...extra };
    delete base.CLAUDE_CONFIG_DIR;
    return base;
};
const run = (args, extra) => spawnSync(process.execPath, [CLI, ...args], { env: env(extra), encoding: "utf8", timeout: 30_000 });

let failed = 0;
function check(label, ok, detail = "") {
    console.log(`${ok ? "✓" : "✗"} ${label}${ok || !detail ? "" : `\n   ${detail}`}`);
    if (!ok) failed += 1;
}
const parse = (text) => {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
};

try {
    const version = run(["--version"]);
    check("--version prints VERSION", version.status === 0 && version.stdout.trim() === VERSION, version.stdout + version.stderr);

    const help = run(["--help"]);
    check("--help lists the commands", help.status === 0 && ["start", "stop", "doctor", "install", "mcp-config"].every((name) => help.stdout.includes(name)), help.stderr);
    const chinese = run(["--help"], { CANVAS_LANG: "zh" });
    check("CANVAS_LANG switches the language", /[\u4e00-\u9fff]/.test(chinese.stdout) && !/[\u4e00-\u9fff]/.test(help.stdout));

    const unknown = run(["nope"]);
    check("an unknown command exits 1", unknown.status === 1, String(unknown.status));

    const config = parse(run(["mcp-config"]).stdout);
    const server = config?.mcpServers?.["solgrid-canvas"];
    check("mcp-config is JSON with existing paths", Boolean(server) && fs.existsSync(server.command) && server.args.every((item) => fs.existsSync(item)), JSON.stringify(config));

    const doctor = run(["doctor", "--json"]);
    const report = parse(doctor.stdout);
    const ids = report?.checks?.map((item) => item.id) || [];
    check("doctor --json has every check id", ["node", "web_build", "solgrid_cli", "solgrid_login", "daemon", "ffmpeg"].every((id) => ids.includes(id)), doctor.stdout.slice(0, 300) + doctor.stderr.slice(0, 300));
    const missing = report?.checks?.find((item) => item.id === "solgrid_cli");
    check("doctor reports a missing CLI, with a fix, and exits 1", doctor.status === 1 && missing?.ok === false && missing.fix.includes("@solgridai/cli"), JSON.stringify(missing));

    const idle = run(["stop"]);
    check("stop exits 0 when nothing is running", idle.status === 0 && /not running/.test(idle.stdout), idle.stdout + idle.stderr);
    const daemon = spawn(process.execPath, [path.join(ROOT, "daemon", "server.mjs")], { env: env(), stdio: "ignore" });
    const exited = new Promise((resolve) => daemon.once("exit", () => resolve(true)));
    const health = () => fetch("http://127.0.0.1:17394/health").then((response) => response.ok, () => false);
    for (let i = 0; i < 100 && !(await health()); i++) await new Promise((resolve) => setTimeout(resolve, 100));
    try {
        const other = run(["stop"], { CANVAS_HOME: path.join(TMP, "other-home") });
        check("stop leaves a daemon with another data folder alone", other.status === 1 && (await health()), other.stdout + other.stderr);
        const stopped = run(["stop"]);
        check("stop ends a running daemon", stopped.status === 0 && !(await health()), stopped.stdout + stopped.stderr);
    } finally {
        daemon.kill();
        await exited;
    }

    const absent = run(["install", "--agent", "claude"]);
    check("install without the agent prints the config and exits 1", absent.status === 1 && (absent.stdout + absent.stderr).includes("mcp.mjs"), absent.stdout + absent.stderr);

    if (process.platform !== "win32") {
        for (const name of ["claude", "codex"]) fs.writeFileSync(path.join(BIN, name), `#!/bin/sh\necho "${name} $*" >> "${CALLS}"\n`, { mode: 0o755 });
        const first = run(["install", "--agent", "claude"]);
        const second = run(["install", "--agent", "claude"]);
        const calls = fs.readFileSync(CALLS, "utf8");
        check("install --agent claude works, twice", first.status === 0 && second.status === 0, first.stdout + first.stderr + second.stderr);
        check("it registers the MCP server", /claude mcp add .*solgrid-canvas .*mcp\.mjs/.test(calls), calls);
        check("Claude Code can find the skill", fs.existsSync(path.join(HOME, ".claude", "skills", "solgrid-canvas", "SKILL.md")));
        const codex = run(["install", "--agent", "codex"]);
        check("install --agent codex works", codex.status === 0 && /codex mcp add solgrid-canvas .*mcp\.mjs/.test(fs.readFileSync(CALLS, "utf8")), codex.stdout + codex.stderr);
    }
} finally {
    fs.rmSync(TMP, { recursive: true, force: true });
}

console.log(failed ? `\n${failed} failed` : "\nAll passed");
process.exit(failed ? 1 : 0);

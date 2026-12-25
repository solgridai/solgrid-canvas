// Windows: 验证 solgrid CLI 的搜索词不会被 cmd.exe 当成命令分隔符。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { createGateway } from "./gateway.mjs";

if (process.platform !== "win32") {
    console.log("skip: 仅在 Windows 上验证 cmd.exe 参数转义");
    process.exit(0);
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "solgrid-gateway-"));
const argsFile = path.join(dir, "args.txt");
const marker = path.join(dir, "injected.txt");
const cmd = path.join(dir, "fake-solgrid.cmd");
let failed = 0;
const check = (name, ok, detail = "") => {
    if (ok) console.log(`✓ ${name}`);
    else {
        console.error(`✗ ${name}${detail ? ` — ${detail}` : ""}`);
        failed++;
    }
};

try {
    fs.writeFileSync(cmd, `@echo off\r\necho %* > "${argsFile}"\r\nif exist "${marker}" exit /b 9\r\necho {"success":true,"data":{"items":[]}}\r\n`);
    process.env.CANVAS_SOLGRID_BIN = cmd;
    const gateway = createGateway();
    const query = `foo" & echo PWNED > "${marker}" & "`;
    const result = await gateway.listTools({ query, limit: 20 });
    const args = fs.readFileSync(argsFile, "utf8");
    check("搜索词保留为单个 CLI 参数", args.includes("-q") && args.includes("foo & echo PWNED") && args.includes("&"), args.trim());
    check("搜索词不能执行附加命令", !fs.existsSync(marker), "出现了注入标记文件");
    check("CLI JSON 输出仍可解析", Array.isArray(result.items));
} catch (error) {
    console.error("冒烟测试异常:", error);
    failed++;
} finally {
    delete process.env.CANVAS_SOLGRID_BIN;
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(failed === 0 ? "\n全部通过" : `\n${failed} 项失败`);
    process.exitCode = failed === 0 ? 0 : 1;
}

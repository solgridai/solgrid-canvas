// Prints the changelog section for the current version, in English and Chinese, for the GitHub Release.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n/g, "\n");
const version = read("VERSION").trim();

function section(file) {
    const block = read(file)
        .split(/^## /m)
        .find((item) => item.startsWith(`${version} `) || item.startsWith(`${version}\n`));
    if (!block) {
        console.error(`${file} has no section for ${version}.`);
        process.exit(1);
    }
    return block.slice(block.indexOf("\n") + 1).trim().replace(/^\+ /gm, "- ").replace(/\n\n- /g, "\n- ");
}

console.log(`${section("CHANGELOG.md")}

## 中文

${section("CHANGELOG.zh-CN.md")}

## Run it

\`\`\`bash
git clone --branch v${version} https://github.com/solgridai/solgrid-canvas.git
cd solgrid-canvas
npm start
\`\`\``);

// Checks the documentation: relative links and anchors, matching English/Chinese pages, version numbers, npm scripts.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const json = (file) => JSON.parse(read(file));
const problems = [];

const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "*.md", "llms.txt"], { cwd: ROOT, encoding: "utf8" })
    .split("\n")
    .filter((file) => file && !file.startsWith("notes/") && !file.endsWith("upstream-changelog.md") && fs.existsSync(path.join(ROOT, file)));

// GitHub's heading → anchor rule, close enough for the headings used here
const slug = (heading) =>
    heading
        .replace(/`|\*\*/g, "")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}_\- ]/gu, "")
        .replace(/ /g, "-");
const withoutCode = (text) => text.replace(/```[\s\S]*?```/g, "");
const anchors = (file) => new Set([...withoutCode(read(file)).matchAll(/^#{1,6} (.+)$/gm)].map((match) => slug(match[1])));

const REPO = /^https:\/\/github\.com\/solgridai\/solgrid-canvas\/blob\/main\//;
for (const file of files) {
    for (const [, raw] of withoutCode(read(file)).matchAll(/\]\(([^)\s]+)\)|(?:src|srcset|href)="([^"]+)"/g).map((match) => [0, match[1] || match[2]])) {
        const own = REPO.test(raw);
        if (!own && /^(https?:|mailto:)/.test(raw)) continue;
        const [target, anchor] = raw.replace(REPO, "").split("#");
        const resolved = target ? path.normalize(own ? target : path.join(path.dirname(file), target)) : file;
        if (!fs.existsSync(path.join(ROOT, resolved))) problems.push(`${file}: broken link ${raw}`);
        else if (anchor && resolved.endsWith(".md") && !anchors(resolved).has(decodeURIComponent(anchor))) problems.push(`${file}: no heading for ${raw}`);
    }
    for (const [, script] of read(file).matchAll(/npm run ([a-z][a-z:0-9-]*)/g)) {
        if (!json("package.json").scripts[script]) problems.push(`${file}: no npm script named ${script}`);
    }
}

const pages = (lang) => fs.readdirSync(path.join(ROOT, "docs", lang)).sort().join(" ");
if (pages("en") !== pages("zh-CN")) problems.push(`docs/en and docs/zh-CN have different pages: ${pages("en")} | ${pages("zh-CN")}`);

const version = read("VERSION").trim();
for (const [file, value] of [
    ["package.json", json("package.json").version],
    ["daemon/package.json", json("daemon/package.json").version],
    ["web/package.json", json("web/package.json").version],
    ["web/package-lock.json", json("web/package-lock.json").version],
]) {
    if (value !== version) problems.push(`${file} is ${value}, but VERSION is ${version}`);
}
const releases = (file) => [...read(file).matchAll(/^## (\d\S*)/gm)].map((match) => match[1]);
if (releases("CHANGELOG.md").join() !== releases("CHANGELOG.zh-CN.md").join()) problems.push("CHANGELOG.md and CHANGELOG.zh-CN.md list different versions");
if (!releases("CHANGELOG.md").includes(version)) problems.push(`CHANGELOG.md has no section for ${version}`);

if (problems.length) {
    console.error(problems.map((item) => `✗ ${item}`).join("\n"));
    process.exit(1);
}
console.log(`Docs are fine (${files.length} files).`);

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAEMON_DIR = path.dirname(fileURLToPath(import.meta.url));

// 单一版本来源：仓库根目录 VERSION；package.json 只保留发布元数据。
export const VERSION = fs.readFileSync(path.join(DAEMON_DIR, "..", "VERSION"), "utf8").trim();

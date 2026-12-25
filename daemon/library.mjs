// "我的资产" 素材库：只保存记录（文本内容 / 资产 URL / 元数据），文件统一存 common/assets。
import fs from "node:fs";
import path from "node:path";

export function createLibraryStore(root) {
    const dir = path.join(root, "common");
    const file = path.join(dir, "library.json");

    function list() {
        try {
            const data = JSON.parse(fs.readFileSync(file, "utf8"));
            return Array.isArray(data.assets) ? data.assets : [];
        } catch {
            return [];
        }
    }

    function save(assets) {
        if (!Array.isArray(assets)) throw new Error("assets 必须是数组");
        fs.mkdirSync(dir, { recursive: true });
        const tmp = `${file}.${process.pid}.tmp`;
        fs.writeFileSync(tmp, `${JSON.stringify({ assets }, null, 2)}\n`);
        fs.renameSync(tmp, file);
        return assets;
    }

    return { dir, file, list, save };
}

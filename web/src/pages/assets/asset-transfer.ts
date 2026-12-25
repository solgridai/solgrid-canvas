import { saveAs } from "file-saver";

import { createZip, readZip } from "@/lib/zip";
import { uploadCommonAsset } from "@/services/api/common-assets";
import type { Asset } from "@/stores/use-asset-store";

type AssetExportFile = {
    app: "infinite-canvas";
    version: 1;
    exportedAt: string;
    assets: Asset[];
    files: AssetExportItem[];
};

type AssetExportItem = {
    assetId: string;
    path: string;
    mimeType: string;
    bytes: number;
};

export async function exportAssets(assets: Asset[], filename: string) {
    const files: AssetExportItem[] = [];
    const zipFiles: { name: string; data: BlobPart }[] = [];

    await Promise.all(
        assets.map(async (asset) => {
            if (asset.kind !== "image" && asset.kind !== "video") return;
            const blob = await fetch(asset.data.url).then((response) => (response.ok ? response.blob() : null)).catch(() => null);
            if (!blob) return;
            const path = `files/${safeFileName(asset.id)}.${fileExtension(blob.type, asset.kind)}`;
            files.push({ assetId: asset.id, path, mimeType: blob.type || asset.data.mimeType, bytes: blob.size });
            zipFiles.push({ name: path, data: blob });
        }),
    );

    const data: AssetExportFile = { app: "infinite-canvas", version: 1, exportedAt: new Date().toISOString(), assets, files };
    const zip = await createZip([{ name: "assets.json", data: JSON.stringify(data, null, 2) }, ...zipFiles]);
    saveAs(zip, filename);
}

export async function readAssetPackage(file: File) {
    const zip = await readZip(file);
    const assetFile = zip.get("assets.json");
    if (!assetFile) throw new Error("missing assets.json");
    const data = JSON.parse(await assetFile.text()) as AssetExportFile;
    const urls = new Map<string, string>();
    await Promise.all(
        data.files.map(async (item) => {
            const blob = zip.get(item.path);
            if (!blob) return;
            const typedBlob = blob.type ? blob : blob.slice(0, blob.size, item.mimeType);
            const uploaded = await uploadCommonAsset(typedBlob, item.mimeType);
            urls.set(item.assetId, uploaded.url);
        }),
    );
    return data.assets.map((asset) => {
        if (asset.kind === "text") return asset;
        const url = urls.get(asset.id);
        return url ? ({ ...asset, coverUrl: asset.coverUrl === asset.data.url ? url : asset.coverUrl, data: { ...asset.data, url, storageKey: undefined } } as Asset) : asset;
    });
}

function safeFileName(value: string) {
    return value.replace(/[\\/:*?"<>|]/g, "_");
}

function fileExtension(mimeType: string, kind: Asset["kind"]) {
    if (mimeType.includes("png")) return "png";
    if (mimeType.includes("jpeg")) return "jpg";
    if (mimeType.includes("webp")) return "webp";
    if (mimeType.includes("gif")) return "gif";
    if (mimeType.includes("mp4")) return "mp4";
    if (mimeType.includes("webm")) return "webm";
    return kind === "image" ? "png" : "bin";
}

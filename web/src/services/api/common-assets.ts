import i18n from "@/i18n";

export type UploadedCommonAsset = {
    url: string;
    file: string;
    bytes: number;
    mime: string;
    poster?: string;
    posterStorageKey?: string;
};

// 收藏库的直接上传资产落到 ~/.solgrid-canvas/common/assets，不占用项目资产目录。
export async function uploadCommonAsset(blob: Blob, mimeType?: string): Promise<UploadedCommonAsset> {
    const mime = mimeType || blob.type || "application/octet-stream";
    const response = await fetch(`/api/v1/common/assets?mime=${encodeURIComponent(mime)}`, {
        method: "POST",
        body: blob,
        headers: { "content-type": mime },
    });
    const payload = (await response.json().catch(() => null)) as { data?: UploadedCommonAsset; error?: { message?: string } } | null;
    if (!response.ok || !payload?.data) throw new Error(payload?.error?.message || i18n.t("cleanup.210", { status: response.status }));
    return payload.data;
}

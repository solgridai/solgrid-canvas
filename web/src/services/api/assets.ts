// 资产 = 项目目录里的文件：projects/<projectId>/assets/<sha256>.<ext>
// 节点的 storageKey 形如 "asset:<projectId>/<sha256>.<ext>"，页面里用它拼出 daemon 地址。
import { getActiveProjectId } from "@/lib/canvas/active-project";
import i18n from "@/i18n";

export const ASSET_PREFIX = "asset:";

export type UploadedAsset = { storageKey: string; url: string; bytes: number; mime: string; poster?: string; posterStorageKey?: string };

const PROJECT_ID = /^[A-Za-z0-9_-]{1,64}$/;
const ASSET_FILE = /^[a-f0-9]{64}\.[a-z0-9]{2,5}$/;

export function isAssetKey(key?: string) {
    return typeof key === "string" && key.startsWith(ASSET_PREFIX);
}

export function assetKeyToUrl(storageKey: string) {
    const rest = storageKey.slice(ASSET_PREFIX.length);
    const slash = rest.indexOf("/");
    if (slash <= 0) return "";
    const projectId = rest.slice(0, slash);
    const file = rest.slice(slash + 1);
    if (!PROJECT_ID.test(projectId) || !ASSET_FILE.test(file)) return "";
    return `/api/v1/projects/${projectId}/assets/${file}`;
}

export async function uploadAsset(blob: Blob, mimeType?: string, projectId = getActiveProjectId()): Promise<UploadedAsset> {
    const mime = mimeType || blob.type || "application/octet-stream";
    const response = await fetch(`/api/v1/projects/${projectId}/assets?mime=${encodeURIComponent(mime)}`, {
        method: "POST",
        body: blob,
        headers: { "content-type": mime },
    });
    if (!response.ok) throw new Error(i18n.t("cleanup.210", { status: response.status }));
    const payload = (await response.json()) as { data?: { file: string; bytes: number; mime: string; poster?: string; posterStorageKey?: string }; error?: { message?: string } };
    if (!payload.data) throw new Error(payload.error?.message || i18n.t("cleanup.210", { status: response.status }));
    const saved = payload.data;
    return {
        storageKey: `${ASSET_PREFIX}${projectId}/${saved.file}`,
        url: `/api/v1/projects/${projectId}/assets/${saved.file}`,
        bytes: saved.bytes,
        mime: saved.mime,
        ...(saved.poster ? { poster: saved.poster, posterStorageKey: saved.posterStorageKey } : {}),
    };
}

export async function fetchAssetBlob(storageKey: string): Promise<Blob | null> {
    const url = assetKeyToUrl(storageKey);
    if (!url) return null;
    const response = await fetch(url);
    return response.ok ? response.blob() : null;
}

const posterRequests = new Map<string, Promise<{ poster: string; posterStorageKey?: string } | null>>();
const unavailablePosters = new Set<string>();
let activePosterRequests = 0;
const posterWaiters: Array<() => void> = [];

// 旧视频同屏时限制按需抽帧请求的并发，避免占满浏览器对 localhost 的连接。
function schedulePosterRequest<T>(task: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        const start = () => {
            activePosterRequests += 1;
            void task()
                .then(resolve, reject)
                .finally(() => {
                    activePosterRequests -= 1;
                    posterWaiters.shift()?.();
                });
        };
        if (activePosterRequests < 2) start();
        else posterWaiters.push(start);
    });
}

// 旧视频没有 poster 时懒生成首帧；结果由 VideoNodeContent 写回节点 metadata，后续加载走 preload=none。
export function ensureVideoPoster(storageKey: string): Promise<{ poster: string; posterStorageKey?: string } | null> {
    if (!isAssetKey(storageKey) || unavailablePosters.has(storageKey)) return Promise.resolve(null);
    const rest = storageKey.slice(ASSET_PREFIX.length);
    const slash = rest.indexOf("/");
    if (slash <= 0) return Promise.resolve(null);
    const projectId = rest.slice(0, slash);
    const file = rest.slice(slash + 1);
    if (!PROJECT_ID.test(projectId) || !ASSET_FILE.test(file)) return Promise.resolve(null);
    const existing = posterRequests.get(storageKey);
    if (existing) return existing;
    const requestPromise = schedulePosterRequest(() => fetch(`/api/v1/projects/${projectId}/assets/${file}/poster`, { method: "POST" }))
        .then(async (response) => {
            const payload = (await response.json().catch(() => null)) as { data?: { poster?: string | null; posterStorageKey?: string | null } } | null;
            const poster = payload?.data?.poster;
            if (!response.ok || !poster) {
                unavailablePosters.add(storageKey);
                return null;
            }
            return { poster, posterStorageKey: payload?.data?.posterStorageKey || undefined };
        })
        .catch(() => {
            unavailablePosters.add(storageKey);
            return null;
        })
        .finally(() => posterRequests.delete(storageKey));
    posterRequests.set(storageKey, requestPromise);
    return requestPromise;
}

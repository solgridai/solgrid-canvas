import localforage from "localforage";

import { LEGACY_STORAGE_NAME, STORAGE_NAME } from "@/constant/storage";
import { readLegacyItem } from "@/lib/legacy-storage";
import type { ViewportTransform } from "@/types/canvas";

const STORE = "app_state";

localforage.config({
    name: STORAGE_NAME,
    storeName: STORE,
});

const PREFIX = `${STORAGE_NAME}:viewport:`;
const LEGACY_PREFIX = `${LEGACY_STORAGE_NAME}:viewport:`;

function normalizeViewport(value: unknown): ViewportTransform | null {
    if (!value || typeof value !== "object") return null;
    const viewport = value as Partial<ViewportTransform>;
    const x = Number(viewport.x);
    const y = Number(viewport.y);
    const k = Number(viewport.k);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(k) || k <= 0) return null;
    return { x, y, k: Math.min(5, Math.max(0.05, k)) };
}

export async function loadProjectViewport(projectId: string): Promise<ViewportTransform | null> {
    try {
        return normalizeViewport((await localforage.getItem(`${PREFIX}${projectId}`)) ?? (await readLegacyItem(STORE, `${LEGACY_PREFIX}${projectId}`)));
    } catch {
        return null;
    }
}

export async function saveProjectViewport(projectId: string, viewport: ViewportTransform): Promise<void> {
    const normalized = normalizeViewport(viewport);
    if (!normalized) return;
    try {
        await localforage.setItem(`${PREFIX}${projectId}`, normalized);
    } catch {
        // 视口只是本地 UI 偏好，存储失败不影响画布编辑。
    }
}

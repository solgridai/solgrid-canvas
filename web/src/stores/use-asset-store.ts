import i18n from "@/i18n";
import { create } from "zustand";
import { nanoid } from "nanoid";

import { request } from "@/services/api/http";

export type AssetKind = "text" | "image" | "video";
export type TextAsset = AssetBase<"text"> & { data: { content: string } };
export type ImageAsset = AssetBase<"image"> & { data: { url: string; storageKey?: string; width: number; height: number; bytes: number; mimeType: string } };
export type VideoAsset = AssetBase<"video"> & { data: { url: string; storageKey?: string; width: number; height: number; bytes: number; mimeType: string } };
export type Asset = TextAsset | ImageAsset | VideoAsset;

type AssetBase<T extends AssetKind> = {
    id: string;
    kind: T;
    title: string;
    coverUrl: string;
    tags: string[];
    source?: string;
    note?: string;
    createdAt: string;
    updatedAt: string;
    metadata?: Record<string, unknown>;
};

type AssetStore = {
    hydrated: boolean;
    loadError: string | null;
    assets: Asset[];
    addAsset: (asset: Omit<Asset, "id" | "createdAt" | "updatedAt">) => string;
    updateAsset: (id: string, patch: Partial<Omit<Asset, "id" | "createdAt">>) => void;
    removeAsset: (id: string) => void;
    replaceAssets: (assets: Asset[]) => void;
    cleanupImages: (extra?: unknown) => void;
};

let hydratedPromise: Promise<void> | null = null;
let syncQueue = Promise.resolve();

export function assetCoverUrl(asset: Asset) {
    return asset.coverUrl || (asset.kind === "image" ? asset.data.url : "");
}

function persistLibrary(assets: Asset[]) {
    syncQueue = syncQueue
        .catch(() => undefined)
        .then(() => request("/library", { method: "PUT", body: JSON.stringify({ assets }) }))
        .then(() => undefined)
        .catch((error) => {
            console.warn(i18n.t("cleanup.211"), error);
        });
    return syncQueue;
}

export async function hydrateAssetLibrary(force = false) {
    if (hydratedPromise && !force) return hydratedPromise;
    if (force) hydratedPromise = null;
    useAssetStore.setState({ loadError: null });
    hydratedPromise = (async () => {
        try {
            const data = await request<{ assets: Asset[] }>("/library");
            useAssetStore.setState({ assets: Array.isArray(data.assets) ? data.assets : [], hydrated: true, loadError: null });
        } catch (error) {
            // 读取失败不能当成空库：保持未 hydrated，禁止后续写回覆盖 daemon 素材库。
            const message = error instanceof Error ? error.message : String(error);
            useAssetStore.setState({ hydrated: false, loadError: message });
            hydratedPromise = null;
        }
    })();
    return hydratedPromise;
}

export const useAssetStore = create<AssetStore>((set, get) => ({
    hydrated: false,
    loadError: null,
    assets: [],
    addAsset: (asset) => {
        if (!get().hydrated) return "";
        const now = new Date().toISOString();
        const id = nanoid();
        const assets = [{ ...asset, id, createdAt: now, updatedAt: now } as Asset, ...get().assets];
        set({ assets });
        void persistLibrary(assets);
        return id;
    },
    updateAsset: (id, patch) => {
        if (!get().hydrated) return;
        const assets = get().assets.map((asset) => (asset.id === id ? ({ ...asset, ...patch, updatedAt: new Date().toISOString() } as Asset) : asset));
        set({ assets });
        void persistLibrary(assets);
    },
    removeAsset: (id) => {
        if (!get().hydrated) return;
        const assets = get().assets.filter((asset) => asset.id !== id);
        set({ assets });
        void persistLibrary(assets);
    },
    replaceAssets: (assets) => {
        if (!get().hydrated) return;
        set({ assets });
        void persistLibrary(assets);
    },
    cleanupImages: () => undefined,
}));

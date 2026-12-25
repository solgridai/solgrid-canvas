import { useEffect, useState } from "react";

type VideoSize = { width: number; height: number };

// 同一个视频的尺寸只读一次：视口裁剪会反复挂载节点，不能让 metadata 请求跟着重复。
const videoSizeCache = new Map<string, VideoSize>();

// 读取视频素材的真实分辨率；只加载 metadata，不触发完整播放。
export function useVideoNaturalSize(src: string | undefined, enabled = true) {
    const [size, setSize] = useState<VideoSize | null>(() => (enabled && src ? videoSizeCache.get(src) ?? null : null));

    useEffect(() => {
        if (!enabled || !src) {
            setSize(null);
            return;
        }
        const cached = videoSizeCache.get(src);
        if (cached) {
            setSize(cached);
            return;
        }
        let cancelled = false;
        setSize(null);
        const video = document.createElement("video");
        video.preload = "metadata";
        video.onloadedmetadata = () => {
            if (cancelled || !video.videoWidth || !video.videoHeight) return;
            const next = { width: video.videoWidth, height: video.videoHeight };
            videoSizeCache.set(src, next);
            setSize(next);
        };
        video.onerror = () => {
            if (!cancelled) setSize(null);
        };
        video.src = src;
        return () => {
            cancelled = true;
            video.removeAttribute("src");
            video.load();
        };
    }, [enabled, src]);

    return size;
}

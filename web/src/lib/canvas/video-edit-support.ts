// 与 daemon/video-edit.mjs 保持一致：片段重生成沿用源视频的 provider/endpoint。
export function supportsVideoEditFlf(provider?: string, endpoint?: string) {
    const p = String(provider || "").trim();
    const e = String(endpoint || "").trim();
    if (p === "alibaba") return /^\/v1\/video\/wan2\.7-i2v$/.test(e) || /^\/v1\/video\/wan3(\.\d+)?(-prime)?$/.test(e);
    if (p === "bytedance") return /^\/v1\/video\/seedance/.test(e);
    return false;
}

export function supportsVideoEditReplace(provider?: string, endpoint?: string) {
    return String(provider || "").trim() === "alibaba" && String(endpoint || "").trim() === "/v1/video/wan2.7-videoedit";
}

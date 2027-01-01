// solgrid 平台调用：全部经本机 daemon（浏览器不持有 key、不直连平台）
export type SolgridTool = {
    provider: string;
    endpoint: string;
    providerName?: string;
    displayName?: string;
    description?: string;
    price?: unknown;
    tags?: string[];
    /** 画布有现成表单，选了就能用；false 表示要自己填请求 JSON */
    ready?: boolean;
};

export type GenerationKind = "image" | "video" | "audio";

export type SolgridOutput = { url: string; storageKey: string; file: string; mime: string; bytes: number; poster?: string; posterStorageKey?: string };

export type SolgridRun = {
    id: string;
    provider?: string;
    endpoint?: string;
    nodeId?: string | null;
    createdAt?: string;
    startedAt?: string | null;
    finishedAt?: string | null;
    status: "queued" | "submitting" | "running" | "completed" | "parked" | "failed" | "uncertain" | "stopped";
    error?: string | null;
    costSpark?: number | null;
    billingStatus?: string | null;
    queuePosition?: number;
    outputs?: SolgridOutput[] | null;
};

import { request, type DaemonApiError } from "@/services/api/http";

export type SolgridSchema = { type?: string; properties?: Record<string, SolgridSchema>; required?: string[]; enum?: unknown[]; items?: SolgridSchema };

export type SolgridToolDetail = {
    provider?: string;
    endpoint?: string;
    input?: { body?: SolgridSchema; queryParams?: SolgridSchema; pathParams?: SolgridSchema };
    price?: unknown;
    notes?: string;
    /** 由 daemon 按 schema 生成的请求体骨架 */
    skeleton?: unknown;
};

export type SolgridCatalog = { image: SolgridTool[]; video: SolgridTool[]; audio: SolgridTool[] };

type ToolCoordinate = { provider: string; endpoint: string };

/** 模型目录，外加每类的新手默认模型（用户还没选过时先用它） */
export async function getCatalog(refresh = false): Promise<{ catalog: SolgridCatalog; starter: Partial<Record<GenerationKind, ToolCoordinate | null>> }> {
    const data = await request<{ catalog?: SolgridCatalog; starter?: Partial<Record<GenerationKind, ToolCoordinate | null>> }>(`/catalog${refresh ? "?refresh=1" : ""}`);
    return { catalog: data.catalog || { image: [], video: [], audio: [] }, starter: data.starter || {} };
}

export async function listCatalog(refresh = false): Promise<SolgridCatalog> {
    return (await getCatalog(refresh)).catalog;
}

export async function getStarterTool(kind: GenerationKind): Promise<ToolCoordinate | null> {
    try {
        return (await getCatalog()).starter[kind] ?? null;
    } catch {
        return null;
    }
}

/** 生成还差哪一步：没装 CLI，或读不到模型（多半没登录）。能用就返回 null */
export type SetupProblem = "cliMissing" | "unavailable";

export async function findSetupProblem(): Promise<SetupProblem | null> {
    try {
        await listCatalog();
        return null;
    } catch (error) {
        return (error as DaemonApiError)?.code === "solgrid_cli_missing" ? "cliMissing" : "unavailable";
    }
}

export async function inspectTool(provider: string, endpoint: string): Promise<SolgridToolDetail> {
    const data = await request<{ detail: SolgridToolDetail; skeleton?: unknown }>(`/tools/inspect?provider=${encodeURIComponent(provider)}&endpoint=${encodeURIComponent(endpoint)}`);
    return { ...(data.detail || {}), skeleton: data.skeleton };
}

export async function listTools(query: string): Promise<SolgridTool[]> {
    const data = await request<{ results: SolgridTool[] }>(`/tools?q=${encodeURIComponent(query)}`);
    return data.results || [];
}

export function createRun(input: { projectId: string; nodeId?: string; provider: string; endpoint: string; params: Record<string, unknown> }) {
    return request<{ run: SolgridRun }>("/runs", { method: "POST", body: JSON.stringify(input) });
}

export function getRun(id: string) {
    return request<{ run: SolgridRun & { builtBody?: unknown; body?: unknown; idempotencyKey?: string; remoteRunId?: string | null } }>(`/runs/${id}`);
}

export type SolgridRunSummary = Omit<SolgridRun, "outputs"> & {
    outputs?: SolgridOutput[] | null;
    createdAt: string;
    hasBuiltBody?: boolean;
};

export async function listRuns(projectId: string, limit = 100): Promise<SolgridRunSummary[]> {
    const data = await request<{ runs: SolgridRunSummary[] }>(`/runs?projectId=${encodeURIComponent(projectId)}&limit=${limit}`);
    return data.runs || [];
}

export function cancelRun(id: string) {
    return request<{ run: SolgridRun }>(`/runs/${id}/cancel`, { method: "POST" });
}

export function deleteRun(id: string) {
    return request<{ ok: boolean }>(`/runs/${id}`, { method: "DELETE" });
}

const TERMINAL = new Set(["completed", "parked", "failed", "uncertain", "stopped"]);

// 轮询到终态；不做自动重提（结果未知时由用户决定）
export async function waitRun(id: string, signal?: AbortSignal, intervalMs = 2000): Promise<SolgridRun> {
    for (;;) {
        if (signal?.aborted) throw new DOMException("canceled", "AbortError");
        const { run } = await getRun(id);
        if (TERMINAL.has(run.status)) return run;
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
}

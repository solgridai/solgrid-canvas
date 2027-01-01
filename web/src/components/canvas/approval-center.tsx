import i18n from "@/i18n";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button, Modal, Tag } from "antd";

import { decideApproval, listPendingApprovals, type CanvasApproval } from "@/services/api/approvals";
import { getDaemonConnectionState, subscribeDaemonConnection } from "@/services/api/daemon";
import { listCatalog, type SolgridCatalog } from "@/services/api/solgrid";
import { findModel, modelText } from "@/lib/canvas/model-text";
import { estimateSpark, findToolPrice } from "@/lib/canvas/solgrid-cost";

const APPROVAL_POLL_INTERVAL_MS = 5000;
const APPROVAL_POLL_MAX_MS = 30000;

const MODE_LABEL: Record<string, string> = { image: i18n.t("cleanup.44"), video: i18n.t("cleanup.45"), audio: i18n.t("cleanup.46"), text: i18n.t("cleanup.47") };

function summarize(approval: CanvasApproval) {
    const params = approval.params || {};
    const prompt = typeof params.prompt === "string" ? params.prompt : "";
    const count = Number(params.count) || 1;
    const nodes = Array.isArray(approval.items) && approval.items.length ? approval.items.length : 1;
    const seconds = params.seconds ? `${params.seconds}s` : "";
    const resolution = typeof params.resolution === "string" ? params.resolution : "";
    return { prompt, count, seconds, resolution, nodes };
}

// Agent 通过 MCP 请求生成时，在这里等用户确认；不点就不花钱
export function ApprovalCenter({ projectId }: { projectId: string }) {
    const [approvals, setApprovals] = useState<CanvasApproval[]>([]);
    const [deciding, setDeciding] = useState<string | null>(null);
    const [catalog, setCatalog] = useState<SolgridCatalog | null>(null);
    const connection = useSyncExternalStore(subscribeDaemonConnection, getDaemonConnectionState, () => "closed" as const);

    useEffect(() => {
        listCatalog().then(setCatalog).catch(() => undefined);
    }, []);

    useEffect(() => {
        let alive = true;
        let timer: number | null = null;
        let delay = APPROVAL_POLL_INTERVAL_MS;
        const clearTimer = () => {
            if (timer === null) return;
            window.clearTimeout(timer);
            timer = null;
        };
        const load = async () => {
            try {
                const items = await listPendingApprovals(projectId);
                if (alive) setApprovals(items);
                return true;
            } catch {
                return false;
            }
        };
        const schedule = () => {
            // SSE 正常时完全依赖事件；只有断线/未知时才用低频轮询兜底，页面隐藏时暂停。
            if (!alive || connection === "open" || document.hidden) return;
            clearTimer();
            timer = window.setTimeout(async () => {
                timer = null;
                const ok = await load();
                if (!alive) return;
                delay = ok ? APPROVAL_POLL_INTERVAL_MS : Math.min(delay * 2, APPROVAL_POLL_MAX_MS);
                schedule();
            }, delay);
        };
        const onApproval = (event: Event) => {
            const detail = (event as CustomEvent<{ type: string; approval?: CanvasApproval; id?: string }>).detail;
            if (!detail) return;
            if (detail.type === "approval.requested" && detail.approval && detail.approval.projectId === projectId) {
                setApprovals((prev) => (prev.some((item) => item.id === detail.approval!.id) ? prev : [...prev, detail.approval!]));
            }
            if (detail.type === "approval.decided" && detail.id) {
                setApprovals((prev) => prev.filter((item) => item.id !== detail.id));
            }
        };
        const onVisibilityChange = () => {
            if (document.hidden) {
                clearTimer();
                return;
            }
            delay = APPROVAL_POLL_INTERVAL_MS;
            void load().then((ok) => {
                if (!alive || document.hidden) return;
                if (!ok) delay = Math.min(delay * 2, APPROVAL_POLL_MAX_MS);
                schedule();
            });
        };
        window.addEventListener("canvas:approval", onApproval);
        document.addEventListener("visibilitychange", onVisibilityChange);
        // 初次挂载 / projectId 变化 / SSE 重连后补查一次，覆盖连接建立前发生或丢失的审批事件。
        void load().then((ok) => {
            if (!alive) return;
            if (!ok) delay = Math.min(delay * 2, APPROVAL_POLL_MAX_MS);
            schedule();
        });
        return () => {
            alive = false;
            clearTimer();
            window.removeEventListener("canvas:approval", onApproval);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [connection, projectId]);

    const decide = async (approval: CanvasApproval, allow: boolean) => {
        setDeciding(approval.id);
        try {
            await decideApproval(approval.id, allow);
            setApprovals((prev) => prev.filter((item) => item.id !== approval.id));
        } finally {
            setDeciding(null);
        }
    };

    const current = approvals[0];
    if (!current) return null;
    const { prompt, count, seconds, resolution, nodes } = summarize(current);
    const kind = current.endpoint.includes("/video/") ? "video" : current.endpoint.includes("/audio/") || current.endpoint.includes("t2a") ? "audio" : "image";
    const billingItems = Array.isArray(current.items) && current.items.length ? current.items : [{ provider: current.provider, endpoint: current.endpoint, params: current.params }];
    const estimates = billingItems.map((item) => {
        const price = findToolPrice(catalog, item.provider, item.endpoint);
        const params = item.params || {};
        return estimateSpark(price, {
            outputs: Number(params.count) || 1,
            seconds: Number(params.seconds) || 0,
            resolution: typeof params.resolution === "string" ? params.resolution : "",
            references: Array.isArray(params.references) ? params.references.length : 0,
        });
    });
    const estimatedTotal = estimates.every((value) => typeof value === "number") ? estimates.reduce((sum, value) => sum + value, 0) : null;

    return (
                        <Modal open title={i18n.t("cleanup.48", { count: approvals.length })} onCancel={() => void decide(current, false)} footer={null} width={520} maskClosable={false}>
            <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                    <Tag color="blue">{i18n.t("cleanup.49")}</Tag>
                    <span className="text-xs font-medium" title={`${current.provider} · ${current.endpoint}`}>
                        {modelText(findModel(catalog, current))}
                    </span>
                </div>
                <div className="rounded-lg bg-surface-muted px-3 py-2 text-xs dark:bg-stone-900">
                    <div>
                        {i18n.t("cleanup.50")}{MODE_LABEL[kind] || kind}
                                    {kind === "image" ? i18n.t("cleanup.51", { count }) : ""}
                                    {nodes > 1 ? i18n.t("cleanup.52", { nodes }) : ""}
                        {seconds ? ` · ${seconds}` : ""}
                        {resolution ? ` · ${resolution}` : ""}
                    </div>
                    {prompt ? <div className="mt-1 line-clamp-3 opacity-80">{prompt}</div> : null}
                    {estimatedTotal !== null ? <div className="mt-1 font-medium text-success dark:text-success">{i18n.t("cleanup.53")} {estimatedTotal} {i18n.t("cleanup.54")}</div> : null}
                </div>
                <div className="text-xs text-fg-muted">{i18n.t("cleanup.55")}</div>
                <div className="flex justify-end gap-2">
                    <Button onClick={() => void decide(current, false)} loading={deciding === current.id}>
                        {i18n.t("cleanup.29")}
                    </Button>
                    <Button type="primary" onClick={() => void decide(current, true)} loading={deciding === current.id}>
                        {i18n.t("cleanup.56")}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}

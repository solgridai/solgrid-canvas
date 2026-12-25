import i18n from "@/i18n";
import { useEffect, useMemo, useState } from "react";
import { Button, Drawer, Popconfirm, Tag, Tooltip } from "antd";
import { History, RefreshCw, RotateCcw, Trash2, X } from "lucide-react";

import { cancelRun, deleteRun, getRun, listRuns, type SolgridRunSummary } from "@/services/api/solgrid";
import { runErrorHint } from "@/lib/canvas/run-error-hint";

const STATUS_LABEL: Record<string, { text: string; color: string }> = {
    queued: { text: i18n.t("cleanup.66"), color: "default" },
    submitting: { text: i18n.t("cleanup.133"), color: "processing" },
    running: { text: i18n.t("cleanup.134"), color: "processing" },
    completed: { text: i18n.t("cleanup.72"), color: "success" },
    parked: { text: i18n.t("cleanup.135"), color: "warning" },
    failed: { text: i18n.t("cleanup.73"), color: "error" },
    uncertain: { text: i18n.t("cleanup.136"), color: "warning" },
    stopped: { text: i18n.t("cleanup.74"), color: "default" },
};

const ACTIVE = new Set(["queued", "submitting", "running"]);

function formatTime(value?: string | null) {
    if (!value) return "";
    const date = new Date(value);
    return `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatDuration(run: SolgridRunSummary) {
    if (!run.startedAt || !run.finishedAt) return "";
    const ms = new Date(run.finishedAt).getTime() - new Date(run.startedAt).getTime();
    if (!Number.isFinite(ms) || ms <= 0) return "";
    return ms > 60000 ? i18n.t("cleanup.137", { count: Math.round(ms / 60000) }) : i18n.t("cleanup.138", { count: Math.round(ms / 1000) });
}

function formatCost(value?: number | null) {
    return typeof value === "number" ? `${value} Spark` : "";
}

// 运行历史：项目内所有生成任务的账本视图
export function RunHistoryLauncher({ projectId, onRetryRun }: { projectId: string; onRetryRun?: (run: SolgridRunSummary) => void | Promise<void> }) {
    const [open, setOpen] = useState(false);
    const [runs, setRuns] = useState<SolgridRunSummary[]>([]);
    const [loading, setLoading] = useState(false);
    const [detailId, setDetailId] = useState<string | null>(null);
    const [detail, setDetail] = useState<Awaited<ReturnType<typeof getRun>>["run"] | null>(null);

    const load = () => {
        setLoading(true);
        listRuns(projectId, 200)
            .then((value) => setRuns(value))
            .catch(() => undefined)
            .finally(() => setLoading(false));
    };

    // 打开时轮询；关闭时只取一次（让浮标能显示数量与花费）
    useEffect(() => {
        load();
    }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps -- callback intentionally reads refs/stable helpers

    useEffect(() => {
        if (!open) return;
        const timer = setInterval(load, 2500);
        return () => clearInterval(timer);
    }, [open, projectId]); // eslint-disable-line react-hooks/exhaustive-deps -- callback intentionally reads refs/stable helpers

    useEffect(() => {
        if (!open || !detailId) return;
        getRun(detailId)
            .then((payload) => setDetail(payload.run))
            .catch(() => setDetail(null));
    }, [open, detailId]);

    const summary = useMemo(() => {
        const totalCost = runs.reduce((sum, run) => sum + (typeof run.costSpark === "number" ? run.costSpark : 0), 0);
        const failed = runs.filter((run) => run.status === "failed" || run.status === "uncertain").length;
        const active = runs.filter((run) => ACTIVE.has(run.status)).length;
        return { totalCost: Math.round(totalCost * 100) / 100, failed, active };
    }, [runs]);

    return (
        <>
            <button
                type="button"
                data-canvas-no-zoom
                className="absolute bottom-4 right-4 z-30 flex items-center gap-2 rounded-full border border-black/10 bg-surface/80 px-3 py-1.5 text-xs text-fg-secondary shadow-sm backdrop-blur transition hover:bg-surface dark:border-white/10 dark:bg-stone-900/80 dark:text-fg-secondary dark:hover:bg-stone-900"
                onClick={() => setOpen(true)}
                title={i18n.t("cleanup.139")}
            >
                <History className="size-3.5" />
                <span>{i18n.t("cleanup.140")} {runs.length || ""}</span>
                {summary.totalCost ? <span className="text-fg-subtle">· {summary.totalCost} Spark</span> : null}
                {summary.active ? <span className="text-info">· {summary.active} {i18n.t("cleanup.141")}</span> : null}
            </button>

            <Drawer open={open} onClose={() => setOpen(false)} width={640} title={i18n.t("cleanup.139")} styles={{ body: { padding: 12 } }}>
                <div className="mb-3 flex items-center gap-3 text-xs text-fg-muted">
                    <span>{i18n.t("cleanup.142", { count: runs.length })}</span>
                    <span>{i18n.t("cleanup.144", { cost: summary.totalCost })}</span>
                    <span>{i18n.t("cleanup.145", { count: summary.failed })}</span>
                    {summary.active ? <span className="text-info">{i18n.t("cleanup.141")} {summary.active}</span> : null}
                    <Button size="small" type="text" icon={<RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />} onClick={load} />
                </div>

                <div className="space-y-1.5">
                    {runs.length === 0 ? <div className="py-8 text-center text-sm text-fg-subtle">{i18n.t("cleanup.146")}</div> : null}
                    {runs.map((run) => {
                        const status = STATUS_LABEL[run.status] || { text: run.status, color: "default" };
                        return (
                            <div key={run.id} className="rounded-lg border border-border px-3 py-2 text-xs dark:border-border">
                                <div className="flex items-center gap-2">
                                    <Tag color={status.color} className="!m-0">
                                        {status.text}
                                        {run.status === "queued" && run.queuePosition ? ` #${run.queuePosition}` : ""}
                                    </Tag>
                                    <span className="min-w-0 flex-1 truncate font-mono">
                                        {run.provider} · {run.endpoint}
                                    </span>
                                    <span className="shrink-0 text-fg-muted">{formatTime(run.createdAt)}</span>
                                    <span className="shrink-0 text-fg-muted">{formatCost(run.costSpark)}</span>
                                    <span className="w-14 shrink-0 text-right text-fg-muted">{formatDuration(run)}</span>
                                </div>
                                {run.error ? <div className="mt-1 truncate text-danger" title={run.error}>{run.error}</div> : null}
                                <div className="mt-1 flex items-center gap-1">
                                    <Button size="small" type="text" onClick={() => setDetailId(run.id)}>
                                        {i18n.t("cleanup.147")}
                                    </Button>
                                    {ACTIVE.has(run.status) ? (
                                        <Tooltip title={i18n.t("cleanup.5")}>
                                            <Button size="small" type="text" icon={<X className="size-3.5" />} onClick={() => void cancelRun(run.id).then(load)} />
                                        </Tooltip>
                                    ) : onRetryRun ? (
                                        <Tooltip title={i18n.t("cleanup.148")}>
                                            <Button size="small" type="text" icon={<RotateCcw className="size-3.5" />} onClick={() => void Promise.resolve(onRetryRun(run)).then(load)} />
                                        </Tooltip>
                                    ) : null}
                                    <Popconfirm title={i18n.t("cleanup.149")} okText={i18n.t("cleanup.4")} cancelText={i18n.t("cleanup.5")} onConfirm={() => void deleteRun(run.id).then(load)}>
                                        <Button size="small" type="text" icon={<Trash2 className="size-3.5" />} />
                                    </Popconfirm>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </Drawer>

            <Drawer open={Boolean(detailId)} onClose={() => setDetailId(null)} width={680} title={i18n.t("cleanup.150")} styles={{ body: { padding: 12 } }}>
                {detail ? (
                    <div className="space-y-3 text-xs">
                        <div className="grid grid-cols-2 gap-2">
                        <div>{i18n.t("cleanup.151")}{STATUS_LABEL[detail.status]?.text || detail.status}{detail.status === "queued" && detail.queuePosition ? i18n.t("cleanup.152", { position: detail.queuePosition }) : ""}</div>
                            <div>{i18n.t("cleanup.153")}{formatCost(detail.costSpark)}</div>
                            <div className="col-span-2 font-mono break-all">{i18n.t("cleanup.154")}{detail.provider} · {detail.endpoint}</div>
                            {detail.remoteRunId ? <div className="col-span-2 break-all">{i18n.t("cleanup.155")}{detail.remoteRunId}</div> : null}
                            {detail.error ? <div className="col-span-2 text-danger whitespace-pre-wrap">{i18n.t("cleanup.156")}{detail.error}</div> : null}
                            {detail.error && runErrorHint(detail.error) ? <div className="col-span-2 rounded-md bg-warning/10 px-2 py-1.5 text-warning bg-warning/10 dark:text-warning">{runErrorHint(detail.error)}</div> : null}
                        </div>
                        {detail.outputs?.length ? (
                            <div>
                                <div className="mb-1 font-semibold">{i18n.t("cleanup.157")}</div>
                                <div className="flex flex-wrap gap-2">
                                    {detail.outputs.map((output) =>
                                        output.mime?.startsWith("video/") ? (
                                            <video key={output.url} src={output.url} controls className="h-32 rounded-lg" />
                                        ) : (
                                            <img key={output.url} src={output.url} alt={i18n.t("cleanup.157")} className="h-32 rounded-lg object-cover" />
                                        ),
                                    )}
                                </div>
                            </div>
                        ) : null}
                        <div>
                            <div className="mb-1 font-semibold">{i18n.t("cleanup.158")}</div>
                            <pre className="max-h-56 overflow-auto rounded-lg bg-surface-muted p-2 text-[11px] dark:bg-stone-900">{JSON.stringify(detail.body ?? {}, null, 2)}</pre>
                        </div>
                        {detail.builtBody ? (
                            <div>
                                <div className="mb-1 font-semibold">{i18n.t("cleanup.159")}</div>
                                <pre className="max-h-56 overflow-auto rounded-lg bg-surface-muted p-2 text-[11px] dark:bg-stone-900">{JSON.stringify(detail.builtBody, null, 2)}</pre>
                            </div>
                        ) : null}
                    </div>
                ) : (
                    <div className="py-8 text-center text-sm text-fg-subtle">{i18n.t("cleanup.160")}</div>
                )}
            </Drawer>
        </>
    );
}

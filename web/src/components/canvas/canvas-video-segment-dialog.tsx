import i18n from "@/i18n";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App, Alert, Button, Input, Modal, Radio, Select, Slider, Space, Switch, Tag } from "antd";
import { Scissors } from "lucide-react";

import { estimateSpark, findToolPrice } from "@/lib/canvas/solgrid-cost";
import { listCatalog } from "@/services/api/solgrid";
import { cancelVideoEdit, createVideoEdit, getVideoEdit, type VideoEditJob } from "@/services/api/video-edit";
import type { CanvasNodeData } from "@/types/canvas";
import { supportsVideoEditFlf, supportsVideoEditReplace } from "@/lib/canvas/video-edit-support";

const STAGE_LABELS: Record<string, string> = {
    queued: i18n.t("cleanup.66"),
    probing: i18n.t("cleanup.67"),
    extracting: i18n.t("cleanup.68"),
    uploading: i18n.t("cleanup.69"),
    generating: i18n.t("cleanup.70"),
    assembling: i18n.t("cleanup.71"),
    done: i18n.t("cleanup.72"),
    failed: i18n.t("cleanup.73"),
    cancelled: i18n.t("cleanup.74"),
};

export function CanvasVideoSegmentDialog({ node, projectId, open, onClose }: { node: CanvasNodeData; projectId: string; open: boolean; onClose: () => void }) {
    const { message } = App.useApp();
    const videoRef = useRef<HTMLVideoElement>(null);
    const [duration, setDuration] = useState(0);
    const [videoHeight, setVideoHeight] = useState(0);
    const [range, setRange] = useState<[number, number]>([0, 5]);
    const [prompt, setPrompt] = useState("");
    const [mode, setMode] = useState<"flf" | "videoedit">("flf");
    const [resolution, setResolution] = useState<"720P" | "1080P">("720P");
    const [replace, setReplace] = useState(false);
    const [job, setJob] = useState<VideoEditJob | null>(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof listCatalog>> | null>(null);
    const [playingSelection, setPlayingSelection] = useState(false);

    const maxLength = mode === "flf" ? 15 : 10;
    const length = Math.max(0, range[1] - range[0]);
    const active = job && ["queued", "running"].includes(job.status);
    const sourceProvider = node.metadata?.provider;
    const sourceEndpoint = node.metadata?.endpoint;
    const canFlf = supportsVideoEditFlf(sourceProvider, sourceEndpoint);
    const canReplace = supportsVideoEditReplace(sourceProvider, sourceEndpoint);
    const sourceSupported = canFlf || canReplace;

    useEffect(() => {
        if (!open) return;
        setPrompt("");
        setError("");
        setJob(null);
        setBusy(false);
        setReplace(false);
        setMode(canFlf ? "flf" : canReplace ? "videoedit" : "flf");
        const source = node.metadata?.vquality;
        setResolution(String(source || "").toUpperCase().includes("1080") ? "1080P" : "720P");
    }, [open, node.id, node.metadata?.vquality, canFlf, canReplace]);

    useEffect(() => {
        if (!open) return;
        void listCatalog().then(setCatalog).catch(() => undefined);
    }, [open]);

    const clampRange = useCallback(
        (next: [number, number], total: number) => {
            const max = Math.max(2, Math.min(maxLength, Math.floor(total)));
            let [start, end] = next.map((value) => Math.round(value));
            start = Math.max(0, Math.min(start, max - 2));
            end = Math.max(start + 2, Math.min(end, start + max));
            if (total > 0) end = Math.min(end, Math.floor(total));
            if (end - start < 2) start = Math.max(0, end - 2);
            return [start, end] as [number, number];
        },
        [maxLength],
    );

    const onLoadedMetadata = () => {
        const video = videoRef.current;
        const total = video?.duration || 0;
        if (!total) return;
        setVideoHeight(video?.videoHeight || 0);
        setDuration(total);
        setRange((current) => clampRange(current[1] > total ? [0, Math.min(5, total)] : current, total));
    };

    const declaredHeight = Number((/(\d{3,4})/.exec(String(node.metadata?.vquality || "")) || [])[1] || 0);
    const sourceHeight = videoHeight || declaredHeight;
    const sourceTier = sourceHeight >= 1080 ? 1080 : sourceHeight >= 720 ? 720 : sourceHeight > 0 ? 480 : 0;

    const estimate = useMemo(() => {
        if (!catalog || !duration) return null;
        if (!sourceProvider || !sourceEndpoint) return null;
        const price = findToolPrice(catalog, sourceProvider, sourceEndpoint);
        return estimateSpark(price, { seconds: length, resolution });
    }, [catalog, length, resolution, duration, sourceProvider, sourceEndpoint]);

    const seekTo = (time: number) => {
        const video = videoRef.current;
        if (video) video.currentTime = Math.max(0, Math.min(time, video.duration || time));
    };

    const playSelection = () => {
        const video = videoRef.current;
        if (!video) return;
        video.currentTime = range[0];
        void video.play();
        setPlayingSelection(true);
    };

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        const onTime = () => {
            if (playingSelection && video.currentTime >= range[1]) {
                video.pause();
                setPlayingSelection(false);
            }
        };
        video.addEventListener("timeupdate", onTime);
        return () => video.removeEventListener("timeupdate", onTime);
    }, [playingSelection, range]);

    const poll = useCallback(async (id: string) => {
        for (let i = 0; i < 60 * 30; i++) {
            await new Promise((resolve) => setTimeout(resolve, 1200));
            try {
                const next = await getVideoEdit(id);
                setJob(next);
                if (next.status === "completed") {
                    message.success(i18n.t("cleanup.75"));
                    setBusy(false);
                    onClose();
                    return;
                }
                if (next.status === "failed" || next.status === "cancelled") {
                    setBusy(false);
                    setError(next.error || (next.status === "cancelled" ? i18n.t("cleanup.74") : i18n.t("cleanup.76")));
                    return;
                }
            } catch (cause) {
                setBusy(false);
                setError(cause instanceof Error ? cause.message : String(cause));
                return;
            }
        }
        setBusy(false);
        setError(i18n.t("cleanup.77"));
    }, [message, onClose]);

    const submit = async () => {
        if (!duration) return setError(i18n.t("cleanup.78"));
        if (!prompt.trim()) return setError(i18n.t("cleanup.79"));
        if (length < 2) return setError(i18n.t("cleanup.80"));
        if (!sourceSupported || (mode === "flf" ? !canFlf : !canReplace)) {
            return setError(i18n.t("cleanup.81"));
        }
        setError("");
        setBusy(true);
        try {
            const created = await createVideoEdit({ projectId, sourceNodeId: node.id, start: range[0], end: range[1], prompt: prompt.trim(), mode, resolution, replace });
            setJob(created);
            void poll(created.id);
        } catch (cause) {
            setBusy(false);
            setError(cause instanceof Error ? cause.message : String(cause));
        }
    };

    const cancel = async () => {
        if (!job) return;
        await cancelVideoEdit(job.id).catch(() => undefined);
        setBusy(false);
        setError(i18n.t("cleanup.74"));
    };

    return (
        <Modal
            open={open}
            onCancel={() => {
                if (active) return message.warning(i18n.t("cleanup.82"));
                onClose();
            }}
            footer={null}
            width={900}
            title={
                <span className="inline-flex items-center gap-2">
                    <Scissors className="size-4" /> {i18n.t("cleanup.60")}
                </span>
            }
            destroyOnHidden
        >
            <div className="space-y-3 text-sm">
                {!sourceSupported ? (
                    <Alert type="error" showIcon message={i18n.t("cleanup.83")} description={i18n.t("cleanup.84")} />
                ) : null}
                <div className="overflow-hidden rounded-xl border border-black/10 bg-black/90 dark:border-white/10">
                    <video ref={videoRef} src={node.metadata?.content} controls className="mx-auto max-h-[46vh] w-full object-contain" onLoadedMetadata={onLoadedMetadata} />
                </div>

                <div>
                    <div className="mb-1 flex items-center justify-between text-xs opacity-70">
                        <span>{i18n.t("cleanup.85")}{maxLength} {i18n.t("cleanup.86")}</span>
                        <span className="font-mono">
                            {formatTime(range[0])} → {formatTime(range[1])}（{length}s）
                        </span>
                    </div>
                    <Slider
                        range
                        min={0}
                        max={Math.max(2, Math.floor(duration))}
                        step={1}
                        value={range}
                        disabled={busy || duration < 2}
                        onChange={(value) => setRange(clampRange(value as [number, number], duration))}
                        onChangeComplete={(value) => seekTo((value as [number, number])[0])}
                        tooltip={{ formatter: (value) => formatTime(Number(value)) }}
                    />
                    <Space size={8} className="mt-1">
                        <Button size="small" onClick={playSelection} disabled={busy}>
                            {i18n.t("cleanup.87")}
                        </Button>
                        <Button size="small" onClick={() => seekTo(range[0])} disabled={busy}>
                            {i18n.t("cleanup.88")}
                        </Button>
                    </Space>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <div className="mb-1 text-xs opacity-70">{i18n.t("cleanup.89")}</div>
                        <Radio.Group value={mode} onChange={(event) => setMode(event.target.value)} disabled={busy || !sourceSupported}>
                            <Radio value="flf" disabled={!canFlf}>{i18n.t("cleanup.90")}</Radio>
                            <Radio value="videoedit" disabled={!canReplace}>{i18n.t("cleanup.91")}</Radio>
                        </Radio.Group>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex-1">
                            <div className="mb-1 text-xs opacity-70">{i18n.t("cleanup.92")}</div>
                            <Select
                                className="w-full"
                                value={resolution}
                                disabled={busy}
                                onChange={(value) => setResolution(value)}
                                options={[
                                    { value: "720P", label: i18n.t("cleanup.93") },
                                    { value: "1080P", label: i18n.t("cleanup.94") },
                                ]}
                            />
                        </div>
                        <div>
                            <div className="mb-1 text-xs opacity-70">{i18n.t("cleanup.95")}</div>
                            <Switch checked={replace} onChange={setReplace} disabled={busy} />
                        </div>
                    </div>
                </div>

                {sourceTier > 0 && sourceTier < 720 ? (
                    <Alert
                        type="warning"
                        showIcon
                    message={i18n.t("cleanup.96", { height: sourceHeight })}
                    />
                ) : null}

                <div>
                    <div className="mb-1 text-xs opacity-70">{i18n.t("cleanup.97")}</div>
                    <Input.TextArea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={3} placeholder={i18n.t("cleanup.98")} disabled={busy} />
                </div>

                <div className="flex items-center justify-between rounded-lg bg-surface-muted px-3 py-2 text-xs dark:bg-stone-900">
                    <span>
                        {i18n.t("cleanup.99")}{typeof estimate === "number" ? <strong>{estimate} Spark</strong> : i18n.t("cleanup.100")}
                    {length ? i18n.t("cleanup.101", { seconds: length, resolution }) : ""}
                    </span>
                    {job ? <Tag color={job.status === "failed" ? "red" : job.status === "completed" ? "green" : "blue"}>{STAGE_LABELS[job.stage] || job.stage}</Tag> : null}
                </div>

                {error ? <Alert type="error" showIcon message={error} /> : null}

                <div className="flex justify-end gap-2">
                    {active ? (
                        <Button danger onClick={() => void cancel()}>
                            {i18n.t("cleanup.102")}
                        </Button>
                    ) : null}
                    <Button onClick={onClose} disabled={busy}>
                        {i18n.t("cleanup.14")}
                    </Button>
                    <Button type="primary" onClick={() => void submit()} loading={busy} disabled={active || duration < 2}>
                        {i18n.t("cleanup.103")}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}

function formatTime(value: number) {
    const total = Math.max(0, Math.round(value));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

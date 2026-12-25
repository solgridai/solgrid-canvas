import i18n from "@/i18n";
import { useEffect, useState } from "react";
import { Alert, Button, Tag, Typography } from "antd";
import { RefreshCw } from "lucide-react";

import { SETUP_GUIDE_URL } from "@/constant/links";
import type { DaemonApiError } from "@/services/api/http";
import { listCatalog, type SolgridCatalog } from "@/services/api/solgrid";

// 没装 CLI 和没登录是新用户最常遇到的两种情况，直接给出可复制的命令
function CatalogError({ error }: { error: DaemonApiError }) {
    const missing = error.code === "solgrid_cli_missing";
    const commands = missing ? ["npm i -g @solgridai/cli", "solgrid login"] : ["solgrid login"];
    return (
        <Alert
            className="mt-3"
            type="warning"
            showIcon
            title={i18n.t(missing ? "config.catalog.cliMissingTitle" : "config.catalog.unavailableTitle")}
            description={
                <div className="space-y-2 text-xs">
                    <div>{i18n.t(missing ? "config.catalog.cliMissingBody" : "config.catalog.unavailableBody")}</div>
                    {commands.map((command) => (
                        <div key={command}>
                            <Typography.Text code copyable>
                                {command}
                            </Typography.Text>
                        </div>
                    ))}
                    {missing ? null : <div className="text-fg-muted">{error.message}</div>}
                    <a href={SETUP_GUIDE_URL} target="_blank" rel="noreferrer">
                        {i18n.t("config.catalog.help")}
                    </a>
                </div>
            }
        />
    );
}

const capabilityLabel: Record<keyof SolgridCatalog, string> = {
    image: "cleanup.175",
    video: "cleanup.176",
    audio: "cleanup.46",
};

// 渠道列表：目前只有内置的 Solgrid 一个渠道，只读展示与模型清单。
// 默认模型在「偏好设置」里配置。
export function SolgridChannelPanel() {
    const [catalog, setCatalog] = useState<SolgridCatalog>({ image: [], video: [], audio: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<DaemonApiError | null>(null);
    const [expanded, setExpanded] = useState<keyof SolgridCatalog | null>(null);

    const load = (refresh = false) => {
        setLoading(true);
        setError(null);
        listCatalog(refresh)
            .then((value) => setCatalog(value))
            .catch((cause) => setError(cause as DaemonApiError))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        load(false);
    }, []);

    const total = catalog.image.length + catalog.video.length + catalog.audio.length;

    return (
        <div className="space-y-4">
            <div className="rounded-lg border border-border px-4 py-3 dark:border-border">
                <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">{i18n.t("cleanup.178")}</span>
                            <Tag color="blue">{i18n.t("cleanup.179")}</Tag>
                        </div>
                        <div className="mt-1 text-xs text-fg-muted">
                            {i18n.t("config.catalog.summary", { total, image: catalog.image.length, video: catalog.video.length, audio: catalog.audio.length })}
                        </div>
                    </div>
                    <Button size="small" icon={<RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />} onClick={() => load(true)} loading={loading}>
                        {i18n.t("cleanup.17")}
                    </Button>
                </div>
                {error ? <CatalogError error={error} /> : null}
            </div>

            {(["image", "video", "audio"] as const).map((capability) => (
                <div key={capability} className="rounded-lg border border-border dark:border-border">
                    <button
                        type="button"
                        className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm"
                        onClick={() => setExpanded((current) => (current === capability ? null : capability))}
                    >
                        <span className="font-medium">
                            {i18n.t("config.catalog.group", { label: i18n.t(capabilityLabel[capability]), count: catalog[capability].length })}
                        </span>
                        <span className="text-xs text-fg-muted">{expanded === capability ? i18n.t("cleanup.185") : i18n.t("cleanup.186")}</span>
                    </button>
                    {expanded === capability ? (
                        <div className="max-h-80 space-y-1 overflow-y-auto border-t border-border px-4 py-2 text-xs dark:border-border">
                            {catalog[capability].length === 0 ? <div className="py-2 text-fg-muted">{i18n.t("cleanup.187")}</div> : null}
                            {catalog[capability].map((tool) => (
                                <div key={`${tool.provider}|${tool.endpoint}`} className="flex items-center justify-between gap-3 py-1">
                                    <span className="truncate font-mono">
                                        {tool.provider} · {tool.endpoint}
                                    </span>
                                    <span className="shrink-0 truncate text-fg-muted">{tool.description || ""}</span>
                                </div>
                            ))}
                        </div>
                    ) : null}
                </div>
            ))}
        </div>
    );
}

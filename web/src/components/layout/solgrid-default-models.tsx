import i18n from "@/i18n";
import { useEffect, useState } from "react";
import { Select } from "antd";

import { ModelOption } from "@/components/canvas/model-option";
import { modelOptions, modelText, toolValue } from "@/lib/canvas/model-text";
import { getCatalog } from "@/services/api/solgrid";
import { useConfigStore, type ToolRef } from "@/stores/use-config-store";

type Loaded = Awaited<ReturnType<typeof getCatalog>>;
const cache = { value: null as Loaded | null, promise: null as Promise<Loaded> | null };

function loadCatalog() {
    if (cache.value) return Promise.resolve(cache.value);
    if (!cache.promise) {
        cache.promise = getCatalog()
            .then((value) => {
                cache.value = value;
                return value;
            })
            .finally(() => {
                cache.promise = null;
            });
    }
    return cache.promise;
}

function fromValue(value: string): ToolRef {
    const [provider, endpoint] = value.split("|");
    return { provider, endpoint, title: modelText({ provider, endpoint }) };
}

// 偏好设置里的默认模型：图片 / 视频 / 音频
export function SolgridDefaultModels() {
    const config = useConfigStore((state) => state.config);
    const setDefaultTool = useConfigStore((state) => state.setDefaultTool);
    const [{ catalog, starter }, setLoaded] = useState<Loaded>({ catalog: { image: [], video: [], audio: [] }, starter: {} });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let canceled = false;
        setLoading(true);
        loadCatalog()
            .then((value) => {
                if (!canceled) setLoaded(value);
            })
            .catch((cause) => {
                if (!canceled) setError(cause instanceof Error ? cause.message : i18n.t("cleanup.177"));
            })
            .finally(() => {
                if (!canceled) setLoading(false);
            });
        return () => {
            canceled = true;
        };
    }, []);

    const groups = [
        { key: "image" as const, label: i18n.t("cleanup.188"), value: config.defaultImageTool },
        { key: "video" as const, label: i18n.t("cleanup.189"), value: config.defaultVideoTool },
        { key: "audio" as const, label: i18n.t("cleanup.190"), value: config.defaultAudioTool },
    ];

    return (
        <div className="mb-4 grid gap-4 md:grid-cols-3">
            {groups.map((group) => {
                const recommended = starter[group.key];
                return (
                    <div key={group.key}>
                        <div className="mb-2 text-sm font-semibold">{group.label}</div>
                        <Select
                            className="w-full"
                            placeholder={recommended ? modelText(recommended) : i18n.t("cleanup.191")}
                            loading={loading}
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            value={group.value ? toolValue(group.value) : undefined}
                            options={modelOptions(catalog[group.key], recommended)}
                            optionRender={({ data }) => <ModelOption data={data} />}
                            onChange={(value?: string) => setDefaultTool(group.key, value ? fromValue(value) : null)}
                        />
                    </div>
                );
            })}
            {error ? <div className="text-xs text-danger md:col-span-3">{error}</div> : null}
        </div>
    );
}

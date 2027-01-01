import i18n from "@/i18n";
import { useEffect, useState } from "react";
import { Select } from "antd";

import { ModelOption } from "@/components/canvas/model-option";
import { modelOptions, modelText, toolValue } from "@/lib/canvas/model-text";
import { getCatalog, type GenerationKind, type SolgridTool } from "@/services/api/solgrid";
import { useConfigStore } from "@/stores/use-config-store";
import { canvasThemes } from "@/lib/canvas-theme";
import { useThemeStore } from "@/stores/use-theme-store";
import type { CanvasNodeData, CanvasNodeMetadata } from "@/types/canvas";

// catalog 结果缓存到模块级：节点面板频繁挂载时不重复拉起 CLI
type ToolList = { tools: SolgridTool[]; starter: { provider: string; endpoint: string } | null };
const cache = new Map<GenerationKind, Promise<ToolList>>();

function loadTools(mode: GenerationKind) {
    const cached = cache.get(mode);
    if (cached) return cached;
    const promise = getCatalog()
        .then(({ catalog, starter }) => ({ tools: catalog[mode] || [], starter: starter[mode] || null }))
        .catch((error) => {
            cache.delete(mode);
            throw error;
        });
    cache.set(mode, promise);
    return promise;
}

export function SolgridToolPicker({ node, mode, onChange }: { node: CanvasNodeData; mode: GenerationKind; onChange: (patch: Partial<CanvasNodeMetadata>) => void }) {
    const theme = canvasThemes[useThemeStore((state) => state.theme)];
    const [{ tools, starter }, setTools] = useState<ToolList>({ tools: [], starter: null });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let canceled = false;
        setLoading(true);
        loadTools(mode)
            .then((items) => {
                if (!canceled) setTools(items);
            })
            .catch(() => {
                if (!canceled) setTools({ tools: [], starter: null });
            })
            .finally(() => {
                if (!canceled) setLoading(false);
            });
        return () => {
            canceled = true;
        };
    }, [mode]);

    const config = useConfigStore((state) => state.config);
    const fallback = mode === "video" ? config.defaultVideoTool : mode === "audio" ? config.defaultAudioTool : config.defaultImageTool;
    const own = node.metadata?.provider && node.metadata?.endpoint ? { provider: node.metadata.provider, endpoint: node.metadata.endpoint } : null;
    // 没选过也没设默认时，直接显示新手默认模型：生成时用的就是它
    const current = own ?? fallback ?? starter;
    const listed = current && tools.some((tool) => toolValue(tool) === toolValue(current));

    return (
        <Select
            size="small"
            loading={loading}
            value={current ? toolValue(current) : undefined}
            placeholder={i18n.t("cleanup.173")}
            className="!max-w-[210px]"
            popupMatchSelectWidth={460}
            variant="borderless"
            style={{ color: theme.node.text }}
            // 目录还没读到时先显示当前模型的名字，不露出接口路径
            options={current && !listed ? [{ value: toolValue(current), label: modelText(current) }, ...modelOptions(tools, starter)] : modelOptions(tools, starter)}
            optionRender={({ data }) => <ModelOption data={data} />}
            onChange={(raw: string) => {
                const [provider, endpoint] = raw.split("|");
                const tool = tools.find((item) => toolValue(item) === raw) || { provider, endpoint };
                onChange({ provider, endpoint, toolTitle: modelText(tool), model: `${provider}/${endpoint}` });
            }}
        />
    );
}

import i18n from "@/i18n";
import { describeModel } from "@/lib/canvas/model-label";
import type { SolgridCatalog, SolgridTool } from "@/services/api/solgrid";

type ToolLike = Pick<SolgridTool, "provider" | "endpoint" | "displayName">;

/** 界面上显示的模型名，例如「Kling 3.0 · 图生视频」 */
export function modelText(tool: ToolLike) {
    const { name, task } = describeModel(tool);
    return task ? `${name} · ${i18n.t(`canvas.modelTask.${task}`)}` : name;
}

export function findModel(catalog: SolgridCatalog | null, target: ToolLike): ToolLike {
    const same = (tool: SolgridTool) => tool.provider === target.provider && tool.endpoint === target.endpoint;
    return (catalog && (catalog.image.find(same) || catalog.video.find(same) || catalog.audio.find(same))) || target;
}

export const toolValue = (tool: { provider: string; endpoint: string }) => `${tool.provider}|${tool.endpoint}`;

/** 下拉选项：能直接用的在前，推荐的排第一；要自己填 JSON 的单独一组 */
export function modelOptions(tools: SolgridTool[], starter?: { provider: string; endpoint: string } | null) {
    const recommended = starter ? toolValue(starter) : "";
    const option = (tool: SolgridTool) => ({ value: toolValue(tool), label: modelText(tool), maker: tool.providerName || tool.provider, recommended: toolValue(tool) === recommended });
    const ready = tools.filter((tool) => tool.ready !== false).map(option).sort((a, b) => Number(b.recommended) - Number(a.recommended));
    const manual = tools.filter((tool) => tool.ready === false).map(option);
    return [
        ...(ready.length ? [{ label: i18n.t("canvas.modelGroup.ready"), options: ready }] : []),
        ...(manual.length ? [{ label: i18n.t("canvas.modelGroup.manual"), options: manual }] : []),
    ];
}

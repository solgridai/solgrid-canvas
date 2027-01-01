import { getStarterTool, type GenerationKind } from "@/services/api/solgrid";
import { useConfigStore, type ToolRef } from "@/stores/use-config-store";

export function chosenDefaultTool(kind: GenerationKind): ToolRef | undefined {
    const { defaultImageTool, defaultVideoTool, defaultAudioTool } = useConfigStore.getState().config;
    return kind === "video" ? defaultVideoTool : kind === "audio" ? defaultAudioTool : defaultImageTool;
}

/** 设置里选过就用选的；没选过就用目录给的新手默认模型。读不到目录（没装 CLI 或没登录）时返回 null */
export async function resolveDefaultTool(kind: GenerationKind): Promise<ToolRef | null> {
    return chosenDefaultTool(kind) ?? (await getStarterTool(kind));
}

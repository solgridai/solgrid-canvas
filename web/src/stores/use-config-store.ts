import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ReasoningEffort = "auto" | "low" | "medium" | "high" | "xhigh";

// Solgrid 调用坐标（内置渠道不存 key/baseUrl，只有 provider + endpoint）
export type ToolRef = { provider: string; endpoint: string; title?: string };

export type AiConfig = {
    defaultImageTool?: ToolRef;
    defaultVideoTool?: ToolRef;
    defaultAudioTool?: ToolRef;
    audioVoice: string;
    audioFormat: string;
    audioSpeed: string;
    audioInstructions: string;
    videoSeconds: string;
    vquality: string;
    videoGenerateAudio: string;
    videoWatermark: string;
    videoMode: string;
    systemPrompt: string;
    reasoningEffort: ReasoningEffort;
    quality: string;
    size: string;
    background: string;
    count: string;
    canvasImageCount: string;
    nodeRegenerateBehavior: "new-node" | "overwrite";
    autoFocusOnSelect: boolean;
};

export type ConfigTabKey = "channels" | "preferences";

export const CONFIG_STORE_KEY = "solgrid-canvas:settings";

// 没有初始值的设置项，恢复时要单独点名，否则刷新后就丢了
const OPTIONAL_KEYS = ["defaultImageTool", "defaultVideoTool", "defaultAudioTool"] as const;

export const defaultConfig: AiConfig = {
    audioVoice: "alloy",
    audioFormat: "mp3",
    audioSpeed: "1",
    audioInstructions: "",
    videoSeconds: "5",
    vquality: "480",
    videoGenerateAudio: "true",
    videoWatermark: "false",
    videoMode: "frames",
    systemPrompt: "",
    reasoningEffort: "auto",
    quality: "auto",
    size: "1:1",
    background: "",
    count: "1",
    canvasImageCount: "3",
    nodeRegenerateBehavior: "new-node",
    autoFocusOnSelect: false,
};

/** 读回保存的设置：只认已知项，缺的用初始值补 */
export function restoreConfig(saved: Partial<AiConfig> = {}): AiConfig {
    const config = { ...defaultConfig };
    for (const key of [...(Object.keys(defaultConfig) as Array<keyof AiConfig>), ...OPTIONAL_KEYS]) {
        if (key in saved) (config as Record<string, unknown>)[key] = saved[key];
    }
    return config;
}

type ConfigStore = {
    config: AiConfig;
    isConfigOpen: boolean;
    configTab: ConfigTabKey;
    shouldPromptContinue: boolean;
    updateConfig: <K extends keyof AiConfig>(key: K, value: AiConfig[K]) => void;
    setDefaultTool: (capability: "image" | "video" | "audio", tool: ToolRef | null) => void;
    openConfigDialog: (shouldPromptContinue?: boolean, tab?: ConfigTabKey) => void;
    setConfigDialogOpen: (isOpen: boolean) => void;
    clearPromptContinue: () => void;
};

export const useConfigStore = create<ConfigStore>()(
    persist(
        (set) => ({
            config: defaultConfig,
            isConfigOpen: false,
            configTab: "channels",
            shouldPromptContinue: false,
            setDefaultTool: (capability, tool) =>
                set((state) => ({
                    config: {
                        ...state.config,
                        ...(capability === "image"
                            ? { defaultImageTool: tool || undefined }
                            : capability === "video"
                              ? { defaultVideoTool: tool || undefined }
                              : { defaultAudioTool: tool || undefined }),
                    },
                })),
            updateConfig: (key, value) =>
                set((state) => ({
                    config: {
                        ...state.config,
                        [key]: value,
                    },
                })),
            openConfigDialog: (shouldPromptContinue = false, configTab = "channels") => set({ isConfigOpen: true, shouldPromptContinue, configTab }),
            setConfigDialogOpen: (isConfigOpen) => set({ isConfigOpen }),
            clearPromptContinue: () => set({ shouldPromptContinue: false }),
        }),
        {
            name: CONFIG_STORE_KEY,
            partialize: (state) => ({ config: state.config }),
            merge: (persisted, current) => {
                const saved = (persisted || {}) as Partial<ConfigStore>;
                return { ...current, config: restoreConfig(saved.config) };
            },
        },
    ),
);

export function useEffectiveConfig() {
    return useConfigStore((state) => state.config);
}

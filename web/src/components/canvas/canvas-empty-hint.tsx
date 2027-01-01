import { Copy, MessageSquare } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useCopyText } from "@/hooks/use-copy-text";
import { canvasThemes } from "@/lib/canvas-theme";
import { useAgentStore } from "@/stores/use-agent-store";
import { useThemeStore } from "@/stores/use-theme-store";

/** 空画布上的第一步：一句可以直接说给 Agent 的话。放上任何内容后就消失 */
export function CanvasEmptyHint({ title }: { title: string }) {
    const theme = canvasThemes[useThemeStore((state) => state.theme)];
    const { t } = useTranslation();
    const copyText = useCopyText();
    const connected = useAgentStore((state) => state.connected);
    const external = useAgentStore((state) => state.externalAgents);
    const openPanel = useAgentStore((state) => state.openPanel);

    const sentence = t("canvas.firstStep.sentence", { title });
    // 已经从外面连进来的 Agent 优先：回到它那边说；只有画布里的 Agent 时，直接填进右侧对话框
    const inside = connected && !external.length;
    const run = () => {
        if (!inside) {
            copyText(sentence, external.length ? t("canvas.firstStep.copiedFor", { name: external[0] }) : t("canvas.firstStep.copied"));
            return;
        }
        openPanel();
        window.dispatchEvent(new CustomEvent("canvas:agent-draft", { detail: { text: sentence } }));
    };

    return (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-6 pb-16">
            <div className="pointer-events-auto w-full max-w-md text-center" style={{ color: theme.node.text }}>
                <h2 className="text-lg font-medium">{external.length ? t("canvas.firstStep.titleFor", { name: external[0] }) : t("canvas.firstStep.title")}</h2>
                <div className="mt-4 rounded-2xl border p-4 text-left" style={{ background: theme.toolbar.panel, borderColor: theme.toolbar.border }}>
                    <p className="select-text text-sm leading-6">{sentence}</p>
                    <div className="mt-3 flex justify-end">
                        <button type="button" className="flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition hover:opacity-80" style={{ background: theme.toolbar.activeBg, color: theme.toolbar.activeText }} onClick={run}>
                            {inside ? <MessageSquare className="size-3.5" /> : <Copy className="size-3.5" />}
                            {inside ? t("canvas.firstStep.send") : t("canvas.firstStep.copy")}
                        </button>
                    </div>
                </div>
                {!connected && !external.length ? (
                    <button type="button" className="mx-auto mt-4 block text-xs underline-offset-4 opacity-60 transition hover:underline hover:opacity-100" onClick={openPanel}>
                        {t("canvas.firstStep.connect")}
                    </button>
                ) : null}
            </div>
        </div>
    );
}

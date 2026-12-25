export type CanvasColorTheme = "light" | "dark";
export type CanvasBackgroundMode = "dots" | "lines" | "blank";

export const canvasThemes = {
    light: {
        canvas: {
            background: "#f4f2ed",
            dot: "rgba(68,64,60,.28)",
            line: "rgba(68,64,60,.12)",
            selectionStroke: "#1c1917",
            selectionFill: "rgba(28,25,23,.06)",
        },
        node: {
            label: "#57534e",
            fill: "#e7e5df",
            panel: "#fbfaf7",
            stroke: "#d6d3ca",
            activeStroke: "#1c1917",
            placeholder: "#8a8479",
            text: "#292524",
            muted: "#78716c",
            faint: "#a8a29e",
        },
        toolbar: {
            panel: "rgba(251,250,247,.96)",
            border: "#d6d3ca",
            item: "#57534e",
            itemHover: "#e7e5df",
            activeBg: "#e7e5df",
            activeText: "#292524",
        },
    },
    dark: {
        canvas: {
            background: "#181715",
            dot: "rgba(245,245,244,.24)",
            line: "rgba(245,245,244,.10)",
            selectionStroke: "#fafaf9",
            selectionFill: "rgba(250,250,249,.10)",
        },
        node: {
            label: "#d6d3d1",
            fill: "#292524",
            panel: "#1f1d1a",
            stroke: "#44403c",
            activeStroke: "#fafaf9",
            placeholder: "#a8a29e",
            text: "#f5f5f4",
            muted: "#d6d3d1",
            faint: "#78716c",
        },
        toolbar: {
            panel: "rgba(31,29,26,.96)",
            border: "#44403c",
            item: "#d6d3d1",
            itemHover: "#292524",
            activeBg: "#3a3631",
            activeText: "#f5f5f4",
        },
    },
} as const;

export type CanvasTheme = (typeof canvasThemes)[CanvasColorTheme];

// 画布内容自身的调色板（节点缩略色、便利贴/白板/分组预设颜色）。
// 这些值属于内容数据，不随 UI 明暗主题切换；统一收口在这里，避免散落在组件的硬编码颜色。
export const canvasContentColors = {
    minimap: {
        image: "#10b981",
        video: "#f97316",
        audio: "#a855f7",
        config: "#60a5fa",
        group: "#94a3b8",
        whiteboard: "#f472b6",
        html: "#ec4899",
        markdown: "#6366f1",
        panorama: "#0ea5e9",
    },
    groupPresets: ["#64748b", "#f59e0b", "#ef4444", "#10b981", "#3b82f6", "#a855f7"],
    stickyPresets: ["#fde68a", "#fca5a5", "#fdba74", "#a7f3d0", "#bfdbfe", "#ddd6fe", "#f9a8d4", "#e7e5e4"],
    stickyInk: "#1c1917",
    stickyInkMuted: "rgba(28,25,23,.45)",
    stickyInkInverse: "rgba(28,25,23,.72)",
    whiteboardPresets: ["#ef4444", "#22c55e", "#3b82f6", "#eab308", "#ffffff", "#111827"],
    drawingInk: "#000000",
    drawingPaper: "#ffffff",
} as const;

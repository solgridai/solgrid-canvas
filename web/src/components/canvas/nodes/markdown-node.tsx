import i18n from "@/i18n";
// Markdown 原生节点:编辑与渲染 Markdown。marked/DOMPurify 打包进 bundle，不依赖运行时 CDN。
// 移动/交互:走宿主统一的「交互 ⇄ 移动」开关(interactionToggle)——默认「移动」态整块可拖,
//   切「交互」态可滚动/选择;编辑态强制可交互。
// 防闪烁:解析结果按源码模块级缓存,且只在 HTML 真正变化时写入 DOM——
//   画布任何重渲染都不会重新解析或重载 Markdown 里的图片。
import { useEffect, useRef, useState } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";

import "./markdown-node.css";
import type { CanvasNodeContext, CanvasNodeDefinition } from "@/types/canvas-node-definition";
import { canvasContentColors } from "@/lib/canvas-theme";

type CanvasNodeContentProps = { ctx: CanvasNodeContext };

const PLACEHOLDER = i18n.t("cleanup.110");

// 解析结果按源码缓存(模块级):同一段 Markdown 只解析一次,重复渲染/重挂载都命中缓存,
// 返回的是同一个字符串引用,配合下方「值不变不写 DOM」彻底避免图片被重新请求。
const htmlCache = new Map<string, string>();
function renderMarkdown(source: string): string {
    const key = source || PLACEHOLDER;
    let out = htmlCache.get(key);
    if (out === undefined) {
        const raw = marked.parse(key, { async: false, gfm: true }) as string;
        // Markdown 可能携带原始 HTML；只保留安全的排版标签，脚本/表单/事件属性全部去掉。
        out = DOMPurify.sanitize(raw, {
            USE_PROFILES: { html: true },
            FORBID_TAGS: ["style", "script", "iframe", "object", "embed", "form", "input", "button", "textarea", "select", "option", "link", "meta", "base"],
            FORBID_ATTR: ["style", "srcset", "formaction"],
        });
        htmlCache.set(key, out);
    }
    return out;
}

// 预览态:用 ref 手动写 innerHTML,且仅在 html 真正变化时写入。
// 这样宿主的任何重渲染(点击、移动视角、选中态变化等)都不会触碰已渲染的 DOM,图片不会重新加载。
function MarkdownPreview({ ctx }: CanvasNodeContentProps) {
    const ref = useRef<HTMLDivElement>(null);
    const lastHtml = useRef<string | null>(null);

    const source = (ctx.node.metadata?.content as string | undefined) || "";
    const html = renderMarkdown(source);

    useEffect(() => {
        const el = ref.current;
        if (!el || lastHtml.current === html) return; // 内容没变:不动 DOM,已加载的图片保持原样
        el.innerHTML = html;
        lastHtml.current = html;
    }, [html]);

    return <div ref={ref} className="cnv-md" data-canvas-no-zoom onWheel={(e) => e.stopPropagation()} style={{ height: "100%", width: "100%", color: ctx.theme.node.text }} />;
}

function MarkdownEditor({ ctx }: CanvasNodeContentProps) {
    const value = (ctx.node.metadata?.content as string | undefined) || "";
    // 编辑期本地草稿：组字/按键过程中不回写宿主，避免父级重渲染覆盖输入框（输入法丢字、光标回跳）
    const [draft, setDraft] = useState(value);
    const focusedRef = useRef(false);
    const composingRef = useRef(false);
    useEffect(() => {
        if (!focusedRef.current) setDraft(value);
    }, [value]);
    return (
        <textarea
            autoFocus
            value={draft}
            placeholder={i18n.t("cleanup.111")}
            onChange={(e) => {
                const next = e.target.value;
                setDraft(next);
                if (!composingRef.current) ctx.updateMetadata({ content: next });
            }}
            onCompositionStart={() => {
                composingRef.current = true;
            }}
            onCompositionEnd={(e) => {
                composingRef.current = false;
                const next = e.currentTarget.value;
                setDraft(next);
                ctx.updateMetadata({ content: next });
            }}
            onFocus={() => {
                focusedRef.current = true;
            }}
            onBlur={() => {
                focusedRef.current = false;
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            style={{ height: "100%", width: "100%", resize: "none", background: ctx.theme.node.fill, borderRadius: 16, boxSizing: "border-box", padding: 16, fontFamily: "monospace", fontSize: 14, outline: "none", border: "none", color: ctx.theme.node.text }}
        />
    );
}

function MarkdownContent({ ctx }: CanvasNodeContentProps) {
    return ctx.node.metadata?.editing ? <MarkdownEditor ctx={ctx} /> : <MarkdownPreview ctx={ctx} />;
}

export const markdownNodeDefinition: CanvasNodeDefinition = {
            type: "markdown:doc",
            title: "Markdown",
            icon: "📝",
            description: i18n.t("cleanup.112"),
            defaultSize: { width: 360, height: 300 },
            defaultMetadata: { content: "" },
            minimapColor: canvasContentColors.minimap.markdown,
            hidePanel: true, // 纯展示/编辑节点:不弹出下方生图面板
            // 宿主统一提供「交互 ⇄ 移动」开关;编辑态强制可交互并隐藏该开关
            interactionToggle: true,
            forceInteractive: (node) => Boolean(node.metadata?.editing),
            resource: (node) => ({ kind: "text", text: node.metadata?.content }),
            Content: MarkdownContent,
            // 仅保留「编辑/预览」开关(状态存 metadata.editing);交互/移动 由宿主自动注入
            toolbar: (ctx) => {
                const editing = Boolean(ctx.node.metadata?.editing);
                return [
                    {
                        id: "md-toggle-edit",
                        title: editing ? i18n.t("cleanup.106") : i18n.t("cleanup.113"),
                        label: editing ? i18n.t("cleanup.108") : i18n.t("cleanup.109"),
                        icon: editing ? "👁" : "✎",
                        active: editing,
                        onClick: () => ctx.updateMetadata({ editing: !editing }),
                    },
                ];
            },
};
